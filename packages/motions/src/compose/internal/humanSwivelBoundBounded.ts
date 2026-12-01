import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineSwivelArcs,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSwivelBound,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * An elbow hint kept inside half-plane bounds: the hint itself when its
 * swivel meets them all, else the place on its circle at the nearest swivel
 * that does, stood the swivel's resolution (`AutoMovieEngineHingedArmSwivel.RESOLUTION`)
 * inside that end. The hint is kept when no swivel meets them all, or the
 * wrist leaves no circle.
 * Parameter of: The arm.
 * Parameter point: The wrist's place, world metres.
 * Parameter hint: The elbow's hint, world metres.
 * Parameter bounds: The half-planes.
 * Returns: The hint, world metres.
 */
export function humanSwivelBoundBounded(
  of: IAutoMovieMotionHumanSwivelBound.IArm,
  point: IAutoMovieVector3,
  hint: IAutoMovieVector3,
  bounds: readonly IAutoMovieMotionHumanSwivelBound.IHalfPlane[],
): IAutoMovieVector3 {
  const { shoulder, upper, lower } = of;
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    shoulder,
  );
  const distance: number = AutoMovieEngineVector3.length(reach);
  if (
    distance <= 1e-9 ||
    distance >= upper + lower ||
    distance <= Math.abs(upper - lower)
  )
    return hint;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    reach,
    1 / distance,
  );
  const foot: number =
    (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const radius: number = Math.sqrt(Math.max(0, upper * upper - foot * foot));
  const radial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.subtract(hint, shoulder),
    AutoMovieEngineVector3.scale(
      line,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(hint, shoulder),
        line,
      ),
    ),
  );
  if (AutoMovieEngineVector3.length(radial) <= 1e-9) return hint;
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(radial);
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(line, u);
  // The elbow from the shoulder at a swivel from the hint's, degrees.
  function offset(swivel: number): IAutoMovieVector3 {
    const r: number = (swivel * Math.PI) / 180;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(line, foot),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(u, Math.cos(r)),
          AutoMovieEngineVector3.scale(v, Math.sin(r)),
        ),
        radius,
      ),
    );
  }
  const [zero, quarter, half] = [0, 90, 180].map(offset) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  // How far past a bound an elbow lies, from its offset from the
  // shoulder, refused where positive.
  function past(
    bound: IAutoMovieMotionHumanSwivelBound.IHalfPlane,
    at: IAutoMovieVector3,
  ): number {
    return -(
      AutoMovieEngineVector3.dot(
        bound.normal,
        AutoMovieEngineVector3.subtract(
          at,
          AutoMovieEngineVector3.subtract(bound.point, shoulder),
        ),
      ) - bound.margin
    );
  }
  const refused: IAutoMovieSwivelArcs.IArc[] = [];
  for (const bound of bounds) {
    const arc: IAutoMovieSwivelArcs.IArc | "all" | null = AutoMovieEngineSwivelArcs.above(
      AutoMovieEngineSwivelArcs.fitted(
        past(bound, zero),
        past(bound, quarter),
        past(bound, half),
      ),
      0,
    );
    if (arc === "all") return hint;
    if (arc !== null) refused.push(arc);
  }
  const merged: IAutoMovieSwivelArcs.IArc[] | "all" = AutoMovieEngineSwivelArcs.union(refused);
  const end: number | null = AutoMovieEngineSwivelArcs.nearest(merged, 0);
  if (end === null || end === 0) return hint;

  // The nearest end lies on a bound, where a fit that keeps the hint's
  // swivel to its own resolution (`AutoMovieEngineHingedArmSwivel.RESOLUTION`) lands on
  // either side of it; the hint stands that resolution inside, away from
  // the refused arc, unless that enters another.
  const inside: number =
    end + Math.sign(end) * AutoMovieEngineHingedArmSwivel.RESOLUTION;
  const swivel: number = AutoMovieEngineSwivelArcs.covers(
    merged,
    inside,
    inside,
  )
    ? end
    : inside;
  return AutoMovieEngineVector3.add(shoulder, offset(swivel));
}
