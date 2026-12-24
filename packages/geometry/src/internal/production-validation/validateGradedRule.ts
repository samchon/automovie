import type {
  IAutoMovieHeightRule,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import type { IGroundBed } from "../graded-ground/IGroundBed";
import type { IBedConflict } from "../graded-ground/IBedConflict";
import { groundClipDistance } from "../graded-ground/groundClipDistance";
import { measureBedConflict } from "../graded-ground/measureBedConflict";
import { prepareGroundBed } from "../graded-ground/prepareGroundBed";
import { planarCross } from "../planar-intersection/planarCross";

/**
 * Record what keeps a graded height rule from having one height everywhere.
 *
 * Sizes and rates must be positive, and each bed must be a convex polygon with a
 * slope below its own cut and fill, since a steeper one would run past its verge.
 * Two beds that would move each other by more than the drawing tolerance are
 * recorded with the difference.
 */
export function validateGradedRule(
  rule: IAutoMovieHeightRule.IGraded,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  function positive(value: number, name: string): void {
    if (value <= 0)
      collector.push("range", `${path}.${name}`, "must be positive", value);
  }
  positive(rule.extent.width, "extent.width");
  positive(rule.extent.depth, "extent.depth");
  positive(rule.tolerance, "tolerance");
  if (rule.relief.kind === "noise") {
    const { octaves, roughness, seed, wavelength }: IAutoMovieHeightRule.INoise =
      rule.relief;
    positive(wavelength, "relief.wavelength");
    if (!Number.isSafeInteger(octaves) || octaves < 1)
      collector.push(
        "range",
        `${path}.relief.octaves`,
        "must be a positive integer",
        octaves,
      );
    if (roughness <= 0 || roughness >= 1)
      collector.push(
        "range",
        `${path}.relief.roughness`,
        "must lie strictly between 0 and 1",
        roughness,
      );
    if (!/^[0-9a-f]{16}$/i.test(seed))
      collector.push(
        "range",
        `${path}.relief.seed`,
        "must be sixteen hexadecimal digits",
        seed,
      );
  }
  const clip: number = groundClipDistance(rule.extent);
  const beds: readonly (IGroundBed | null)[] = rule.beds.map(
    (bed: IAutoMovieHeightRule.IBed, i: number): IGroundBed | null => {
      const at: string = `beds[${i}]`;
      const slope: number = Math.hypot(bed.height.slopeX, bed.height.slopeZ);
      if (!isConvex(bed.polygon, clip)) {
        collector.push(
          "range",
          `${path}.${at}.polygon`,
          "must be a convex polygon of at least three corners",
          bed.polygon,
        );
        return null;
      }
      if (bed.margin < 0 || (bed.margin > 0 && slope > 0)) {
        collector.push(
          "range",
          `${path}.${at}.margin`,
          "must be 0, or positive about a level bed",
          bed.margin,
        );
        return null;
      }
      if (slope >= bed.cut || slope >= bed.fill) {
        collector.push(
          "range",
          `${path}.${at}.height`,
          `climbs by ${slope}, and must climb by less than its cut of ${bed.cut} and its fill of ${bed.fill}`,
          slope,
        );
        return null;
      }
      return prepareGroundBed(bed);
    },
  );
  beds.forEach((one: IGroundBed | null, i: number): void =>
    beds.forEach((other: IGroundBed | null, k: number): void => {
      if (one === null || other === null || i === k) return;
      const { excess, at }: IBedConflict = measureBedConflict(one, other);
      if (excess > rule.tolerance)
        collector.push(
          "range",
          `${path}.beds[${k}]`,
          `the verge of bed ${i} lies ${excess} m past it at x ${at.x}, z ${at.z}`,
          excess,
        );
    }),
  );
}

/**
 * Whether corners turn one way all round, once. A corner that lies within the
 * clip distance of the line between its neighbours is straight, as the drawing
 * takes it to be.
 */
function isConvex(
  polygon: readonly IAutoMovieHeightRule.IBedCorner[],
  clip: number,
): boolean {
  if (polygon.length < 3) return false;
  let turned: number = 0;
  let sign: number = 0;
  for (let i: number = 0; i < polygon.length; ++i) {
    const [a, b, c]: readonly IAutoMovieHeightRule.IBedCorner[] = [0, 1, 2].map(
      (k: number): IAutoMovieHeightRule.IBedCorner =>
        polygon[(i + k) % polygon.length]!,
    );
    if (a!.x === b!.x && a!.z === b!.z) return false;
    const turn: number = planarCross(
      { x: a!.x, y: a!.z },
      { x: b!.x, y: b!.z },
      { x: c!.x, y: c!.z },
    );
    const cross: number =
      Math.abs(turn) <= clip * Math.hypot(c!.x - a!.x, c!.z - a!.z)
        ? 0
        : turn;
    if (cross !== 0 && sign !== 0 && Math.sign(cross) !== sign) return false;
    if (cross !== 0) sign = Math.sign(cross);
    turned += Math.atan2(
      cross,
      (b!.x - a!.x) * (c!.x - b!.x) + (b!.z - a!.z) * (c!.z - b!.z),
    );
  }
  return sign !== 0 && Math.abs(turned) < 3 * Math.PI;
}
