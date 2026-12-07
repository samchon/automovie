import {
  AutoMovieEngineSwivelArcs,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSwivelBound,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Half-plane bounds on an elbow's place, solved in closed form on the circle a
 * wrist's place leaves the elbow (the swivel of Tolani, Goswami and Badler
 * 2000). The elbow on the circle is `C + ρ(u cos ψ + v sin ψ)`, so its signed
 * distance past any plane is one sinusoid of the swivel, refused on the arc
 * between its roots (`AutoMovieEngineSwivelArcs`); a hint is kept when its swivel meets every
 * bound, else moved to the nearest swivel that does. The drinking range is four
 * such bounds (`AutoMovieMotionHumanDrinkingSwivel`).
 */

/**
 * Whether an arm can place its wrist with the elbow inside half-plane bounds:
 * the wrist within the arm's reach, and some swivel on the circle it leaves
 * the elbow outside every bound's refused arc. An exact necessary condition
 * of any fit that reaches the wrist with its elbow in the bounds, so a search
 * may drop a candidate it refuses before fitting.
 * Parameter of: The arm.
 * Parameter bounds: The half-planes.
 * Returns: The reader, from the wrist's place, world metres, of whether a
 * reaching elbow in the bounds exists.
 */
export function prepareHumanSwivelBoundAdmits(
  of: IAutoMovieMotionHumanSwivelBound.IArm,
  bounds: readonly IAutoMovieMotionHumanSwivelBound.IHalfPlane[],
): (point: IAutoMovieVector3) => boolean {
  const { shoulder, upper, lower } = of;
  const pasts: readonly ((elbow: IAutoMovieVector3) => number)[] = bounds.map(
    (bound: IAutoMovieMotionHumanSwivelBound.IHalfPlane) =>
      preparePast(bound, shoulder),
  );
  return (point: IAutoMovieVector3): boolean => {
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
      return false;
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      reach,
      1 / distance,
    );
    const foot: number =
      (upper * upper - lower * lower + distance * distance) / (2 * distance);
    const radius: number = Math.sqrt(Math.max(0, upper * upper - foot * foot));

    // Any direction across the line serves as the swivel's zero: the union
    // covering every swivel does not depend on where the turn starts.
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      line,
      Math.abs(line.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 },
    );
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(across);
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(line, u);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(line, foot);
    function at(swivel: number): IAutoMovieVector3 {
      const r: number = (swivel * Math.PI) / 180;
      return AutoMovieEngineVector3.add(
        along,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(u, Math.cos(r)),
            AutoMovieEngineVector3.scale(v, Math.sin(r)),
          ),
          radius,
        ),
      );
    }
    const zero: IAutoMovieVector3 = at(0);
    const quarter: IAutoMovieVector3 = at(90);
    const half: IAutoMovieVector3 = at(180);
    const refused: IAutoMovieSwivelArcs.IArc[] = [];
    for (const past of pasts) {
      const arc: IAutoMovieSwivelArcs.IArc | "all" | null = AutoMovieEngineSwivelArcs.above(
        AutoMovieEngineSwivelArcs.fitted(past(zero), past(quarter), past(half)),
        0,
      );
      if (arc === "all") return false;
      if (arc !== null) refused.push(arc);
    }
    return AutoMovieEngineSwivelArcs.union(refused) !== "all";
  };
}

/**
 * How far past a bound an elbow lies, from its offset from the shoulder,
 * refused where positive.
 */
function preparePast(
  bound: IAutoMovieMotionHumanSwivelBound.IHalfPlane,
  shoulder: IAutoMovieVector3,
): (elbow: IAutoMovieVector3) => number {
  const place: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    bound.point,
    shoulder,
  );
  return (elbow: IAutoMovieVector3): number =>
    -(
      AutoMovieEngineVector3.dot(
        bound.normal,
        AutoMovieEngineVector3.subtract(elbow, place),
      ) - bound.margin
    );
}
