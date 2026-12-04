import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSea } from "../../../core/AutoMovieArchetypeSea";

/**
 * How a support level on still water moves on the sea at a second: the
 * elevation under its root and the coupled pitch and roll matching the surface
 * normal.
 */
export function motionSeaArchetype(
  sea: AutoMovieArchetypeSea.ISea,
  placement: IAutoMovieTransform,
  t: number,
): AutoMovieArchetypeSea.IMotion {
  const at: IAutoMovieVector3 = placement.translation;
  const slope: IMotionSlope = sea.slope(at.x, at.z, t);
  const forward: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    placement,
    "z",
  );
  const left: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    placement,
    "x",
  );
  const fore: number = slope.x * forward.x + slope.z * forward.z;
  const across: number = slope.x * left.x + slope.z * left.z;
  return {
    heave: sea.elevation(at.x, at.z, t),
    pitch: Math.atan(fore),
    roll: Math.atan2(across, Math.hypot(1, fore)),
  };
}

/* The surface's slope under a floating body. */
interface IMotionSlope {
  /* The surface's rise per metre along `X`. */
  x: number;

  /* The surface's rise per metre along `Z`. */
  z: number;
}
