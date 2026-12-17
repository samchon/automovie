import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstancePrototypeDesign,
  IAutoMovieInstanceSetDesign,
  IAutoMovieModel,
  IAutoMoviePlanarPoint,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createRandom } from "../../counter-random/createRandom";
import { deriveSeed } from "../../counter-random/deriveSeed";
import { pointInPolygon } from "../../planar-outline/pointInPolygon";
import { samplePoissonDisk } from "../../poisson-disk/samplePoissonDisk";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainGround } from "./ITerrainGround";
import type { ITerrainPlanting, ITerrainSpecies } from "./ITerrainPlan";
import { TERRAIN_CELL_LIMIT } from "./TERRAIN_CELL_LIMIT";
import { TERRAIN_PLANT_LIMIT } from "./TERRAIN_PLANT_LIMIT";
import type { TerrainClearance } from "./prepareTerrainClearance";

/**
 * Scatter a planting over the finished ground.
 *
 * The points come from `samplePoissonDisk`. Every draw reads the planting's own
 * streams, so one planting never moves another. A species is drawn for each
 * point by weight, and then the points whose stem would reach a kept area or
 * leave the parcel are left out, as `terrainWoods` did at `aae68a6b2c`. A stated
 * count takes the first of them in a seeded order.
 *
 * @param scope The terrain's entry.
 * @param planting The planting.
 * @param origin The terrain's origin.
 * @param ground The finished ground.
 * @param clear Whether a stem is clear of the kept areas.
 * @returns Its instance set and its models, or `null` after a finding.
 */
export function plantTerrain(
  scope: IEnvironmentScope,
  planting: ITerrainPlanting,
  origin: IAutoMovieVector3,
  ground: ITerrainGround,
  clear: TerrainClearance,
): Required<Pick<IEnvironmentForm, "instanceSets" | "models">> | null {
  const { source, species } = planting;
  const path: string = `plantings.${source.id}`;
  const refuse = (
    finding: Pick<IEnvironmentFinding, "axis" | "value" | "reason" | "fix"> &
      Partial<IEnvironmentFinding>,
  ): null => {
    scope.report({ kind: "parameter", ...finding });
    return null;
  };
  const box: IBox = boundArea(planting);
  const cells: number =
    (box.width * box.depth * 2) / (source.spacing * source.spacing);
  if (cells > TERRAIN_CELL_LIMIT)
    return refuse({
      axis: `${path}.spacing`,
      value: source.spacing,
      reason: `${path} is searched in ${Math.ceil(cells)} cells, more than ${TERRAIN_CELL_LIMIT}`,
      fix: "widen the spacing or divide the area",
    });
  const random: IAutoMovieRandom = createRandom(
    deriveSeed(scope.seed, "plantings", source.id),
  );
  const choice: IAutoMovieRandom = random.stream("species");
  const order: IAutoMovieRandom = random.stream("order");
  const total: number = species.reduce(
    (sum: number, { source: { weight } }: ITerrainSpecies): number =>
      sum + (weight ?? 1),
    0,
  );
  const { x, z, width, depth } = ground.rule.extent;
  const plants: IPlant[] = samplePoissonDisk(
    box.width,
    box.depth,
    source.spacing,
    random.stream("places"),
  ).flatMap((point: IAutoMoviePlanarPoint, at: number): IPlant[] => {
    const local: IAutoMoviePlanarPoint = {
      x: box.x + point.x,
      y: box.z + point.y,
    };
    const place: IAutoMoviePlanarPoint = {
      x: origin.x + local.x,
      y: origin.z + local.y,
    };
    const kind: ITerrainSpecies = choose(choice.float(at));
    const { stem } = kind.source;
    return contains(planting, local) &&
      place.x - stem >= x &&
      place.x + stem <= x + width &&
      place.y - stem >= z &&
      place.y + stem <= z + depth &&
      clear(place, stem)
      ? [{ at, key: order.uint32(at), local, place, kind }]
      : [];
  });
  if (plants.length === 0)
    return refuse({
      axis: `${path}.area`,
      value: source.area,
      reason: `${path} has no place where a stem is clear`,
      fix: "widen its area or narrow the spacing",
    });
  if ((source.count ?? plants.length) > plants.length)
    return refuse({
      axis: `${path}.count`,
      value: source.count,
      reason: `${path} has room for ${plants.length} plants and states ${source.count}`,
      fix: "lower the count, widen the area or narrow the spacing",
      feasible: {
        kind: "range",
        minimum: 1,
        maximum: plants.length,
        unit: "",
        whole: true,
      },
    });
  const standing: IPlant[] = plants
    .sort((a: IPlant, b: IPlant): number => a.key - b.key || a.at - b.at)
    .slice(0, source.count);
  if (standing.length > TERRAIN_PLANT_LIMIT)
    return refuse({
      axis: `${path}.count`,
      value: standing.length,
      reason: `${path} would stand ${standing.length} plants, more than ${TERRAIN_PLANT_LIMIT}`,
      fix: "state a count or widen the spacing",
    });

  const id: string = `${scope.name}/plantings/${source.id}`;
  const nameModel = (one: ITerrainSpecies): string => `${id}/${one.source.id}`;
  const set: IAutoMovieInstanceSetDesign = {
    id,
    model: nameModel(species[0]!),
    prototypes: species.map(
      (one: ITerrainSpecies): IAutoMovieInstancePrototypeDesign => ({
        id: one.source.id,
        model: nameModel(one),
        weight: one.source.weight ?? 1,
      }),
    ),
    count: standing.length,
    layout: {
      kind: "explicit",
      transforms: standing.map(
        ({ at, local, place, kind }): IAutoMovieExplicitInstanceTransform => {
          const size: number = kind.source.scale ?? 1;
          return {
            id: `${at}`,
            translation: {
              x: local.x,
              y: ground.ground.at(place.x, place.y).value,
              z: local.y,
            },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: size, y: size, z: size },
            prototype: kind.source.id,
          };
        },
      ),
    },
    anchor: { x: origin.x, y: 0, z: origin.z },
    facingDeg: 0,
    seed: random.stream("slots").uint32(0),
    variation: {
      scale: { min: 1, max: 1 },
      palette: ["#ffffff"],
      traits: [],
    },
  };
  return {
    instanceSets: [set],
    models: species.map(
      (one: ITerrainSpecies): IAutoMovieModel => ({
        ...one.model,
        id: nameModel(one),
      }),
    ),
  };

  /** The species at a share of the summed weights. */
  function choose(share: number): ITerrainSpecies {
    let rest: number = share * total;
    for (const one of species) {
      rest -= one.source.weight ?? 1;
      if (rest < 0) return one;
    }
    return species[species.length - 1]!;
  }
}

/** One plant where it may stand. */
interface IPlant {
  /** Its index among the sampled points. */
  readonly at: number;

  /** Its place in the seeded order. */
  readonly key: number;

  /** Its point on the terrain's plan. */
  readonly local: IAutoMoviePlanarPoint;

  /** Its point on the world's plan. */
  readonly place: IAutoMoviePlanarPoint;

  /** Its species. */
  readonly kind: ITerrainSpecies;
}

/** A box over the terrain's plan. */
interface IBox {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

function boundArea({ source, area }: ITerrainPlanting): IBox {
  if (source.area.type === "disk") {
    const { center, radius } = source.area;
    return {
      x: center.x - radius,
      z: center.z - radius,
      width: 2 * radius,
      depth: 2 * radius,
    };
  }
  const { outer }: ITerrainArea = area!;
  const x: number = Math.min(...outer.map((point): number => point.x));
  const z: number = Math.min(...outer.map((point): number => point.y));
  return {
    x,
    z,
    width: Math.max(...outer.map((point): number => point.x)) - x,
    depth: Math.max(...outer.map((point): number => point.y)) - z,
  };
}

function contains(
  { source, area }: ITerrainPlanting,
  point: IAutoMoviePlanarPoint,
): boolean {
  if (source.area.type === "disk") {
    const { center, radius } = source.area;
    return Math.hypot(point.x - center.x, point.y - center.z) <= radius;
  }
  return (
    pointInPolygon(point, area!.outer) &&
    !area!.holes.some((hole: readonly IAutoMoviePlanarPoint[]): boolean =>
      pointInPolygon(point, hole),
    )
  );
}
