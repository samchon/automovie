import type {
  IAutoMovieEnvironmentSpecies,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstancePrototypeDesign,
  IAutoMovieInstanceSetDesign,
  IAutoMovieModel,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createRandom } from "../../counter-random/createRandom";
import { deriveSeed } from "../../counter-random/deriveSeed";
import { pointInPolygon } from "../../planar-outline/pointInPolygon";
import { samplePoissonDisk } from "../../poisson-disk/samplePoissonDisk";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { multiply } from "../../rotation/quaternion/multiply";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainGround } from "./ITerrainGround";
import type { ITerrainPlanting } from "./ITerrainPlanting";
import type { ITerrainSpecies } from "./ITerrainSpecies";
import { TERRAIN_CELL_LIMIT } from "./TERRAIN_CELL_LIMIT";
import { TERRAIN_PLANT_LIMIT } from "./TERRAIN_PLANT_LIMIT";
import type { TerrainClearance } from "./TerrainClearance";

/**
 * Scatter a planting over the finished ground.
 *
 * The points come from `samplePoissonDisk`. Every draw reads the planting's own
 * streams, so one planting never moves another. A species is drawn for each
 * point by weight, and then the points whose stem would reach a kept area or
 * leave the parcel are left out, as `terrainWoods` did at `aae68a6b2c`. A stated
 * count takes the first of them in a seeded order.
 *
 * Each plant then takes its own turn, height, width, tint and lean from streams
 * of their own, read at its point, so stating them moves no place, species or
 * order. A wide or leaning stem keeps off by its widest reach on the ground. The
 * idea of turning, sizing, tinting and leaning each tree of a wood is that of
 * `populate` in ProcThreeTree `68fe2ed` (`src/forest/plan.js`); its hand-tuned
 * ranges are not taken, so every range is the author's.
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
  const { source, species, spacing } = planting;
  const path: string = `plantings.${source.id}`;
  const refuse = (
    finding: Pick<IEnvironmentFinding, "axis" | "value" | "reason" | "fix"> &
      Partial<IEnvironmentFinding>,
  ): null => {
    scope.report({ kind: "parameter", ...finding });
    return null;
  };
  const box: IBox = boundArea(planting);
  // Cells of side `spacing / Math.SQRT2`, the grid of `samplePoissonDisk`.
  const cells: number =
    (box.width * box.depth * 2) / (spacing * spacing);
  if (cells > TERRAIN_CELL_LIMIT)
    return refuse({
      axis: `${path}.spacing`,
      value: spacing,
      reason: `${path} is searched in ${Math.ceil(cells)} cells, more than ${TERRAIN_CELL_LIMIT}`,
      fix: "widen the spacing or divide the area",
    });
  const random: IAutoMovieRandom = createRandom(
    deriveSeed(scope.seed, "plantings", source.id),
  );
  const choice: IAutoMovieRandom = random.stream("species");
  const order: IAutoMovieRandom = random.stream("order");
  // Streams of their own, so that stating a variation moves no place.
  const streams = {
    turn: random.stream("turn"),
    height: random.stream("height"),
    width: random.stream("width"),
    tint: random.stream("tint"),
    lean: random.stream("lean"),
    heading: random.stream("heading"),
  } as const;
  const total: number = species.reduce(
    (sum: number, { source: { weight } }: ITerrainSpecies): number =>
      sum + (weight ?? 1),
    0,
  );
  const { x, z, width, depth } = ground.rule.extent;
  const plants: IPlant[] = samplePoissonDisk(
    box.width,
    box.depth,
    spacing,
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
    const form: IForm = shape(kind, at);
    const stem: number = form.stem;
    return contains(planting, local) &&
      place.x - stem >= x &&
      place.x + stem <= x + width &&
      place.y - stem >= z &&
      place.y + stem <= z + depth &&
      clear(place, stem)
      ? [{ at, key: order.uint32(at), local, place, kind, form }]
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

  const id: string = `${scope.name}/${source.id}`;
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
        ({ at, local, place, kind, form }): IAutoMovieExplicitInstanceTransform => ({
          id: `${at}`,
          translation: {
            x: local.x,
            y: ground.ground.at(place.x, place.y).value,
            z: local.y,
          },
          rotation: form.rotation,
          scale: form.scale,
          prototype: kind.source.id,
          ...(form.tint === null ? {} : { palette: form.tint }),
        }),
      ),
    },
    anchor: { x: origin.x, y: 0, z: origin.z },
    facingDeg: 0,
    seed: random.stream("slots").uint32(0),
    // A species' tints multiply its model's colours, and white keeps them.
    variation: {
      scale: { min: 1, max: 1 },
      palette: ["#ffffff"],
      tint: true,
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

  /**
   * A plant's own turn, size, tint and lean, each from a stream of its own read
   * at the plant's point, so that none moves a place, a species or the order.
   */
  function shape(kind: ITerrainSpecies, at: number): IForm {
    const { scale: size = 1, turn = true, tints, trunk } = kind.source;
    const { height, width } = kind;
    const tall: number = draw(streams.height, height);
    const wide: number = draw(streams.width, width);
    const yaw: IAutoMovieQuaternion = axisAngle(
      UP,
      turn ? 360 * streams.turn.float(at) : 0,
    );
    const { lean } = planting.source;
    const tilt: number =
      lean === undefined ? 0 : lean.most * streams.lean.float(at);
    const heading: number =
      lean === undefined
        ? 0
        : lean.toward +
          (lean.spread ?? 0) * (2 * streams.heading.float(at) - 1);
    const radians: number = (heading * Math.PI) / 180;
    return {
      rotation:
        tilt === 0
          ? yaw
          : multiply(
              // Tips +Y toward the heading about the level axis square to it.
              axisAngle(
                { x: Math.cos(radians), y: 0, z: -Math.sin(radians) },
                tilt,
              ),
              yaw,
            ),
      scale: { x: size * wide, y: size * tall, z: size * wide },
      tint:
        tints === undefined
          ? null
          : tints[Math.floor(tints.length * streams.tint.float(at))]!,
      // A leaning stem meets the ground in an ellipse whose long half is its
      // radius over the cosine of the lean.
      stem: (trunk * size * wide) / 2 / Math.cos((tilt * Math.PI) / 180),
    };

    function draw(
      stream: IAutoMovieRandom,
      range: IAutoMovieEnvironmentSpecies.IRange | undefined,
    ): number {
      return range === undefined
        ? 1
        : range.least + (range.most - range.least) * stream.float(at);
    }
  }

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

  /** Its own turn, size, tint and lean. */
  readonly form: IForm;
}

/** How one plant stands apart from the others of its species. */
interface IForm {
  /** Its turn and lean about its stem's foot. */
  readonly rotation: IAutoMovieQuaternion;

  /** Its size on each of the model's axes. */
  readonly scale: IAutoMovieVector3;

  /** Its tint, or `null` for the model's own colours. */
  readonly tint: string | null;

  /** The radius its stem keeps off what the planting avoids, metres. */
  readonly stem: number;
}

/** The vertical. */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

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
