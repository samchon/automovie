import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/* ------------------------------------------------------------------------
 * Tilts and pivots of the body above the feet
 * ---------------------------------------------------------------------- */

/*
 * The body tilted about its root without a balance shift: the small leans a
 * standing body makes inside its base of support (a recoil, a sway, a lean
 * toward a listener).
 * Parameter props: The window and the tilt.
 * Returns: The primitive, on the trunk.
 */
export function humanTrunkPoseTilt(
  props: IAutoMovieMotionHumanLean.ITilt,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["trunk"],
    reads: ["trunk"],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const more: IAutoMovieMotionHumanLean.IAngles = props.angles(seconds);
      return {
        ...posture,
        pitch: posture.pitch + more.pitch,
        roll: posture.roll + more.roll,
      };
    },
  };
}
