import type {
  IAutoMovieEnvironmentGround,
  IAutoMovieHeightRule,
} from "@automovie/interface";

import { canonicalize } from "../canonical-json/canonicalize";
import type { IGroundSlope } from "../graded-ground/IGroundSlope";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * Prepare the ground under a point of the given layers.
 *
 * A point that states its height is answered by the topmost patch at or below it, so what
 * stands under a deck is not lifted onto it.
 *
 * Select the supporting patch before reporting its finish. A lattice seam has a
 * derivative on each side. Where several patches at one height state different
 * finishes, the first declared one is answered and `tell` hears of it, or it throws
 * where nobody listens.
 *
 * @reference [O3DE](https://github.com/o3de/o3de): terrain height lookup and blending
 */
export function environmentGround(
  patches: readonly IEnvironmentState.IPatch[], spaces: ReadonlySet<string>,
): (
  point: IAutoMovieEnvironmentGround.IPoint,
  tell?: (fault: EnvironmentFault) => void,
) => IAutoMovieEnvironmentGround | null {
  const grades = new Map<IAutoMovieHeightRule.IGraded, ReturnType<typeof prepareGradedGround>>();
  const readers = patches.filter((patch) => spaces.has(patch.support.spaceId)).map((
    patch,
  ) => {
    if (patch.rule.kind === "graded" && !grades.has(patch.rule))
      grades.set(patch.rule, prepareGradedGround(patch.rule));
    return {
      ...patch, contains: prepareSurfaceContainsPoint(patch.support.boundary),
      holes: patch.support.holes.map((ring) => prepareSurfaceContainsPoint(ring, false)),
      ground: patch.rule.kind === "graded" ? undefined : prepareGroundRule(patch.rule),
    };
  });
  return (
    point,
    tell = (fault) => {
    throw fault;
  },
  ): IAutoMovieEnvironmentGround | null => {
    const { spaceId, surfaceId, x, z, below } = point;
    if (!spaces.has(spaceId))
      throw new RangeError("Select a prepared space and a finite world point");
    let known: boolean = surfaceId === undefined;
    let highest: number = -Infinity;
    const under: { row: (typeof readers)[number]; height: number }[] = [];
    // Grading yields height and slope together. Ground and finish patches
    // over the same parcel use one sample, local to this read.
    let samples: Map<IAutoMovieHeightRule.IGraded, IGroundSlope> | undefined;
    for (const row of readers) {
      const support = row.support;
      if (
        support.spaceId !== spaceId ||
        (surfaceId !== undefined &&
        surfaceId !== support.surfaceId)
      )
        continue;
      known = true;
      if (!row.contains(point) || row.holes.some((hole) => hole(point)))
        continue;
      let height: number;
      if (row.rule.kind === "graded") {
        samples ??= new Map();
        let sample = samples.get(row.rule);
        if (!sample)
          samples.set(row.rule, sample = grades.get(row.rule)!.at(x, z));
        height = sample.value;
      } else height = row.ground!.height(x, z);
      // Ground height rule evaluation can overflow to Infinity.
      if (Math.abs(height) === Infinity)
        throw new RangeError("Ground height is not representable");
      // What stands on a patch may state its height with another rounding.
      if (
        below !== undefined &&
        height > below + placeWeldDistance([{ x, y: height, z }])
      )
        continue;
      highest = Math.max(highest, height);
      under.push({ row, height });
    }
    if (!known) throw new RangeError(`Unknown surface ${surfaceId}`);
    if (!under.length) return null;
    // Two frames give one height with different rounding, so the surfaces that share it are level.
    const level: number = placeWeldDistance([{ x, y: highest, z }]);
    const hits = under.filter(({ height }) => highest - height <= level).map(
      ({ row }) => row,
    );
    const finished = hits.filter((r) => r.finish);
    const owners = finished.length ? finished : hits;
    const differs = (key: "material" | "acoustic"): boolean => owners.some((
      { support },
    ) =>
      support[key] !== owners[0]!.support[key] && canonicalize(support[key]) !== canonicalize(owners[0]!.support[key]));
    if (differs("material") || differs("acoustic"))
      tell(new EnvironmentFault([], `Ambiguous ground finish of ${owners.map(({ support }) => support.surfaceId).join(", ")}, so the first one is taken`));
    const { support } = owners[0]!;
    const facets: IAutoMovieEnvironmentGround.IFacet[] = [];
    for (const hit of owners) {
      const id: string = hit.support.surfaceId;
      const rule: IAutoMovieHeightRule = hit.rule;
      if (rule.kind === "heightfield") {
        const u: number = (x - rule.originX) / rule.spacingX;
        const v: number = (z - rule.originZ) / rule.spacingZ;
        for (
          let i: number = Math.ceil(u - 1);
          i <= Math.floor(u) && i < rule.columns - 1;
          ++i
        )
          for (
            let j: number = Math.ceil(v - 1);
            j <= Math.floor(v) && j < rule.rows - 1;
            ++j
          ) {
            if (i < 0 || j < 0) continue;
            const a: number = i + j * rule.columns;
            const b: number = a + rule.columns;
            const h = rule.samples;
            facets.push({
              surfaceId: id,
              risePerX: ((1 - (v - j)) * (h[a + 1]! - h[a]!) + (v - j) * (h[b + 1]! - h[b]!)) / rule.spacingX,
              risePerZ: ((1 - (u - i)) * (h[b]! - h[a]!) + (u - i) * (h[b + 1]! - h[a + 1]!)) / rule.spacingZ,
            });
          }
      } else if (rule.kind === "plane" || rule.kind === "constant")
        facets.push({ surfaceId: id, risePerX: rule.kind === "plane" ? rule.slopeX : 0,
          risePerZ: rule.kind === "plane" ? rule.slopeZ : 0 });
      else {
        const slope = samples!.get(rule)!;
        // Graded ground surface slope can overflow to Infinity on vertical faces.
        if (Math.abs(slope.x) === Infinity || Math.abs(slope.z) === Infinity)
          throw new RangeError("Ground has no upward normal");
        facets.push({ surfaceId: id, risePerX: slope.x, risePerZ: slope.z });
      }
    }
    const first = facets[0];
    if (!first) throw new RangeError("Point outside the heightfield samples");
    const shared = (key: "risePerX" | "risePerZ"): number | null =>
      facets.every(
        (f) => Math.abs(f[key] - first[key]) <= weldDistance(Math.max(Math.abs(f[key]), Math.abs(first[key]))),
      )
        ? first[key]
        : null;
    return {
      spaceId,
      surfaceId: support.surfaceId,
      height: highest,
      material: support.material,
      acoustic: support.acoustic,
      availableStart: support.availableStart,
      facets,
      risePerX: shared("risePerX"),
      risePerZ: shared("risePerZ"),
    };
  };
}
