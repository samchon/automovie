import {
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreSwivelArcs,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanSwivelBound,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An elbow hint kept inside half-plane bounds: the hint itself when its
 * swivel meets them all, else the place on its circle at the nearest swivel
 * that does, stood the swivel's resolution (`AutoMovieCoreHingedArmSwivel.RESOLUTION`)
 * inside that end. The hint is kept when no swivel meets them all, or the
 * wrist leaves no circle.
 * Parameter of: The arm.
 * Parameter bounds: The half-planes.
 * Returns: The reader of the hint, world metres, from the wrist's place and the
 * elbow's hint, world metres.
 */
export function prepareHumanSwivelBoundBounded(
  of: IAutoMovieMotionHumanSwivelBound.IArm,
  bounds: readonly IAutoMovieMotionHumanSwivelBound.IHalfPlane[],
): (point: IAutoMovieVector3, hint: IAutoMovieVector3) => IAutoMovieVector3 {
  const { shoulder, upper, lower } = of;
  const pasts: readonly ((at: IAutoMovieVector3) => number)[] = bounds.map(
    (bound: IAutoMovieMotionHumanSwivelBound.IHalfPlane) =>
      preparePast(bound, shoulder),
  );
  return (
    point: IAutoMovieVector3,
    hint: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const reach: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      shoulder,
    );
    const distance: number = AutoMovieCoreVector3.length(reach);
    if (
      distance <= 1e-9 ||
      distance >= upper + lower ||
      distance <= Math.abs(upper - lower)
    )
      return hint;
    const line: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      reach,
      1 / distance,
    );
    const foot: number =
      (upper * upper - lower * lower + distance * distance) / (2 * distance);
    const radius: number = Math.sqrt(Math.max(0, upper * upper - foot * foot));
    const radial: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.subtract(hint, shoulder),
      AutoMovieCoreVector3.scale(
        line,
        AutoMovieCoreVector3.dot(
          AutoMovieCoreVector3.subtract(hint, shoulder),
          line,
        ),
      ),
    );
    if (AutoMovieCoreVector3.length(radial) <= 1e-9) return hint;
    const u: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(radial);
    const v: IAutoMovieVector3 = AutoMovieCoreVector3.cross(line, u);
    const along: IAutoMovieVector3 = AutoMovieCoreVector3.scale(line, foot);
    // The elbow from the shoulder at a swivel from the hint's, degrees.
    function offset(swivel: number): IAutoMovieVector3 {
      const r: number = (swivel * Math.PI) / 180;
      return AutoMovieCoreVector3.add(
        along,
        AutoMovieCoreVector3.scale(
          AutoMovieCoreVector3.add(
            AutoMovieCoreVector3.scale(u, Math.cos(r)),
            AutoMovieCoreVector3.scale(v, Math.sin(r)),
          ),
          radius,
        ),
      );
    }
    const zero: IAutoMovieVector3 = offset(0);
    const quarter: IAutoMovieVector3 = offset(90);
    const half: IAutoMovieVector3 = offset(180);
    const refused: IAutoMovieSwivelArcs.IArc[] = [];
    for (const past of pasts) {
      const arc: IAutoMovieSwivelArcs.IArc | "all" | null = AutoMovieCoreSwivelArcs.above(
        AutoMovieCoreSwivelArcs.fitted(past(zero), past(quarter), past(half)),
        0,
      );
      if (arc === "all") return hint;
      if (arc !== null) refused.push(arc);
    }
    const merged: IAutoMovieSwivelArcs.IArc[] | "all" = AutoMovieCoreSwivelArcs.union(
      refused,
    );
    const end: number | null = AutoMovieCoreSwivelArcs.prepareNearest(merged)(
      0,
    );
    if (end === null || end === 0) return hint;

    // The nearest end lies on a bound, where a fit that keeps the hint's
    // swivel to its own resolution (`AutoMovieCoreHingedArmSwivel.RESOLUTION`) lands on
    // either side of it; the hint stands that resolution inside, away from
    // the refused arc, unless that enters another.
    const inside: number =
      end + Math.sign(end) * AutoMovieCoreHingedArmSwivel.RESOLUTION;
    const swivel: number = AutoMovieCoreSwivelArcs.prepareCovers(merged)(
      inside,
      inside,
    )
      ? end
      : inside;
    return AutoMovieCoreVector3.add(shoulder, offset(swivel));
  };
}

/**
 * How far past a bound an elbow lies, from its offset from the shoulder,
 * refused where positive.
 */
function preparePast(
  bound: IAutoMovieMotionHumanSwivelBound.IHalfPlane,
  shoulder: IAutoMovieVector3,
): (at: IAutoMovieVector3) => number {
  const place: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    bound.point,
    shoulder,
  );
  return (at: IAutoMovieVector3): number =>
    -(
      AutoMovieCoreVector3.dot(
        bound.normal,
        AutoMovieCoreVector3.subtract(at, place),
      ) - bound.margin
    );
}
