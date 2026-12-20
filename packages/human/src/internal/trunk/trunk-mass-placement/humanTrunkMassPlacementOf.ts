import {
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryLoftViewSource,
} from "@automovie/geometry";
import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanTrunkMassPlacement,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultContext } from "../../result/humanResultContext";
import { humanResultFailure } from "../../result/humanResultFailure";
import { humanTrunkSectionCrossing } from "./humanTrunkSectionCrossing";

/**
 * Place an AP extreme without moving its height or transverse coordinate. The
 * selected front/back branch follows the source owner's convex-section
 * contract. Its existing sampled fault check rejects detected defects but is
 * not a continuous convexity certificate. The Illinois result's residual is
 * checked after its iteration limit; unsupported premises remain failures.
 */
export function humanTrunkMassPlacementOf(
  part: IAutoMovieViewPart,
  target: AutoMovieVector3Tuple,
  facing: 1 | -1,
): IAutoMovieResult<IAutoMovieHumanTrunkMassPlacement.IPlacement, IAutoMovieGeometryError, null> {
  const y: number = target[1];
  const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> = part.axis.at(y);
  if (
    Math.abs(frame.origin[1] - y) > 1e-9 ||
    frame.origin[2] !== 0 ||
    frame.u.some(
      (value: number, axis: number): boolean => value !== [1, 0, 0][axis],
    ) ||
    frame.v.some(
      (value: number, axis: number): boolean => value !== [0, 0, 1][axis],
    )
  )
    return humanResultFailure(
      "mass placement needs the actual level world-X/Z trunk source",
      "$input.part.axis",
      frame,
      "a level trunk frame on the world X and Z axes",
      "construction",
    );
  const prepared: ReturnType<typeof AutoMovieGeometryLoftViewSource.create> =
    AutoMovieGeometryLoftViewSource.create(part);
  if (prepared === null)
    return humanResultFailure(
      'mass wall source failed: "girth source unavailable"',
      "$input.part",
      part.name,
      "an admitted original trunk source",
      "construction",
    );
  if (!prepared.success)
    return humanResultContext(prepared, "mass wall source failed");
  const warnings: IAutoMovieGeometryError[] = [...(prepared.warnings ?? [])];
  const valuesResult: ReturnType<typeof AutoMovieGeometryLoftViewRead.values> =
    AutoMovieGeometryLoftViewRead.values(prepared.value, y);
  if (valuesResult.warnings !== undefined)
    warnings.push(...valuesResult.warnings);
  if (!valuesResult.success) return { ...valuesResult, warnings };
  const values: typeof valuesResult.value = valuesResult.value;
  const across: number = target[2] - frame.origin[2];
  if (across < -values.extents[3]! || across > values.extents[1]!)
    return { ...humanResultFailure(
      `mass apex across ${across} mm is outside its actual source wall`,
      "$input.target",
      { across, target },
      "an apex within its actual source wall",
      "construction",
    ), warnings };
  const point: ReturnType<typeof AutoMovieCoreLoftSectionNative.point> =
    AutoMovieCoreLoftSectionNative.point(values);
  if (point.warnings !== undefined) warnings.push(...point.warnings);
  if (!point.success) return { ...point, warnings };
  const crossing: ReturnType<typeof humanTrunkSectionCrossing> = humanTrunkSectionCrossing(
    point.value,
    across,
    facing === 1 ? -Math.PI / 2 : Math.PI / 2,
    facing === 1 ? Math.PI / 2 : (3 * Math.PI) / 2,
    1e-9,
  );
  if (crossing.warnings !== undefined) warnings.push(...crossing.warnings);
  if (!crossing.success) return { ...crossing, warnings };
  if (crossing.value === null)
    return { ...humanResultFailure(
      "mass wall across query has no admitted source root",
      "$input.target",
      across,
      "an admitted source root at the target's across position",
      "construction",
    ), warnings };
  const { phase, point: local }: typeof crossing.value = crossing.value;
  const origin: AutoMovieVector3Tuple = [
    frame.origin[0] + local[0],
    y,
    target[2],
  ];
  const amplitude: number = facing * (target[0] - origin[0]);
  if (amplitude <= 0)
    return { ...humanResultFailure(
      `mass apex leaves no positive AP projection above its source wall: ${amplitude} mm`,
      "$input.target",
      { target, amplitude },
      "positive projection above the source wall",
      "construction",
    ), warnings };
  return {
    success: true,
    warnings,
    value: {
      centre: [y, phase < 0 ? phase + 2 * Math.PI : phase],
      origin,
      normal: [facing, 0, 0],
      amplitude,
    },
  };
}
