import type {
  IAutoMovieEnvironmentGrade,
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGradedGround } from "../../graded-ground/IGradedGround";
import type { IBedConflict } from "../../graded-ground/IBedConflict";
import { measureBedConflict } from "../../graded-ground/measureBedConflict";
import { prepareGradedGround } from "../../graded-ground/prepareGradedGround";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainGround } from "./ITerrainGround";
import type { ITerrainPad } from "./ITerrainPad";
import type { ITerrainPathPiece } from "./ITerrainPathPiece";
import type { ITerrainPlaced } from "./ITerrainPlaced";
import type { ITerrainPlan } from "./ITerrainPlan";
import type { ITerrainPlanned } from "./ITerrainPlanned";
import type { ITerrainRoute } from "./ITerrainRoute";
import { admitTerrainAreas } from "./admitTerrainAreas";
import { placeTerrainArea } from "./placeTerrainArea";
import { readTerrainCorners } from "./readTerrainCorners";
import { readTerrainMargin } from "./readTerrainMargin";

/**
 * Grade the relief around every pad, path and water of a terrain.
 *
 * Two of them that ask for heights further apart than the drawing tolerance are
 * refused with both names, the difference and the place.
 *
 * @param plan The admitted terrain.
 * @param origin The terrain's world frame, which is not turned.
 * @param relief The ground before any grading.
 * @param pads Its pads in the world.
 * @param routes Its paths in the world.
 * @param report Takes the findings.
 * @returns The ground, or `null` after a finding.
 */
export function gradeTerrain(
  plan: ITerrainPlan,
  origin: IAutoMovieTransform,
  relief: IAutoMovieHeightRule.IGraded["relief"],
  pads: readonly ITerrainPad[],
  routes: readonly ITerrainRoute[],
  report: (finding: IEnvironmentFinding) => void,
): ITerrainGround | null {
  const { content } = plan;
  const { x, y, z }: IAutoMovieVector3 = origin.translation;
  const extent: IAutoMovieHeightRule.IExtent = {
    x,
    z,
    width: content.width,
    depth: content.depth,
  };
  const beds: IAutoMovieHeightRule.IBed[] = [];
  const owners: string[] = [];
  const lay = (
    owner: string,
    polygon: readonly IAutoMoviePlanarPoint[],
    height: IAutoMovieHeightRule.IPlane,
    margin: number,
    { cut, fill }: IAutoMovieEnvironmentGrade,
  ): void => {
    owners.push(owner);
    beds.push({ polygon: readTerrainCorners(polygon), height, margin, cut, fill });
  };
  const level = (height: number): IAutoMovieHeightRule.IPlane => ({
    kind: "plane",
    originHeight: height,
    slopeX: 0,
    slopeZ: 0,
  });
  const place = (
    section: "holes" | "regions" | "water",
    {
      source,
      area,
    }: ITerrainPlanned<{ readonly id: string }>,
  ): ITerrainPlaced => ({
    path: `${section}.${source.id}`,
    area: placeTerrainArea(area, origin),
  });

  for (const { source, areas, frame } of pads)
    for (const { pieces } of areas)
      for (const piece of pieces)
        lay(
          `pads.${source.id}`,
          piece,
          level(frame.translation.y),
          readTerrainMargin(source.grade),
          source.grade,
        );
  for (const { source, beds: pieces } of routes)
    for (const { polygon, height } of pieces)
      lay(`paths.${source.id}`, polygon, height, 0, source.grade);
  const waters: ITerrainPlaced[] = plan.waters.map(
    (water): ITerrainPlaced => place("water", water),
  );
  waters.forEach(({ path, area }: ITerrainPlaced, i: number): void => {
    const { height, grade } = plan.waters[i]!.source;
    for (const piece of area.pieces)
      lay(path, piece, level(y + height), readTerrainMargin(grade), grade);
  });
  const rule: IAutoMovieHeightRule.IGraded = {
    kind: "graded",
    extent,
    relief,
    beds,
    tolerance: content.tolerance,
  };
  const ground: IGradedGround = prepareGradedGround(rule);
  const cuts: ITerrainPlaced[] = [
    ...plan.holes.map((hole): ITerrainPlaced => place("holes", hole)),
    ...pads.flatMap(({ source, areas }: ITerrainPad): ITerrainPlaced[] =>
      source.open === true
        ? areas.map(
            (area: ITerrainArea): ITerrainPlaced => ({
              path: `pads.${source.id}`,
              area,
            }),
          )
        : [],
    ),
    ...waters,
  ];
  const regions: ITerrainPlaced[] = plan.regions.map(
    (region): ITerrainPlaced => place("regions", region),
  );
  const apart: boolean = admitTerrainAreas(extent, cuts, regions, routes, report);
  const agreed: boolean = compareBeds();
  if (!apart || !agreed) return null;
  return {
    rule,
    ground,
    cuts,
    regions,
    kept: [
      ...cuts.map(({ area }: ITerrainPlaced): ITerrainArea["pieces"] =>
        area.pieces,
      ),
      ...pads.flatMap(({ areas }: ITerrainPad): ITerrainArea["pieces"][] =>
        areas.map(({ pieces }: ITerrainArea): ITerrainArea["pieces"] => pieces),
      ),
      ...routes.map(({ faces }: ITerrainRoute): ITerrainArea["pieces"] =>
        faces.map(
          ({ polygon }: ITerrainPathPiece): readonly IAutoMoviePlanarPoint[] =>
            polygon,
        ),
      ),
    ],
  };

  /** Reports the greatest difference of every two that disagree. */
  function compareBeds(): boolean {
    const worst: Map<string, IBedConflict & { readonly pair: string[] }> =
      new Map();
    ground.beds.forEach((bed, i: number): void =>
      ground.beds.forEach((other, k: number): void => {
        if (i === k) return;
        const conflict: IBedConflict = measureBedConflict(bed, other);
        if (!(conflict.excess > content.tolerance)) return;
        const left: string = owners[i]!;
        const right: string = owners[k]!;
        const pair: string[] = left < right ? [left, right] : [right, left];
        const key: string = pair.join(" ");
        if (!(conflict.excess <= (worst.get(key)?.excess ?? 0)))
          worst.set(key, { ...conflict, pair });
      }),
    );
    for (const { pair, excess, at } of worst.values()) {
      const [one, other]: string[] = pair;
      report({
        kind: "site",
        axis: one!,
        value: excess,
        reason: `${one === other ? `two parts of ${one}` : `${one} and ${other}`} ask for heights ${excess} m apart at x ${at.x - x}, z ${at.z - z}`,
        fix: "move them apart, give both one height where they meet, such as by a path point at the edge of the margin, or steepen the grade",
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: content.tolerance,
          unit: "m",
        },
      });
    }
    return worst.size === 0;
  }
}
