import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";

/**
 * The pads of the thumb, the index and the middle finger that hold something thin, or a palm that
 * lies on a face of it. The hand is `a`. A bar and a handle are `barGrip`.
 */
export function gripOf({
  person = "a", side = "right", on, out = Y, fingers = Z, at = { x: 0, y: 0, z: 0 }, before = gripOf.PINCH, hold = gripOf.FIRM,
}: gripOf.IHand): IAutoMovieMotionJoin {
  // The palm looks against the normal of the place that it holds.
  const palm: IAutoMovieVector3 = { x: -out.x, y: -out.y, z: -out.z };
  return {
    a: shifted(onPart(person, `${side}Palm`), before), hold,
    b: { type: "offset", from: on, by: { position: at, rotation: AutoMovieGeometryRotationOperations.aimPlane(Z, Y, fingers, palm, 0) } },
  };
}
export namespace gripOf {
  /** Which hand holds what, and how. */
  export interface IHand {
    /** The person `a` when absent. */
    readonly person?: string;

    /** The right hand when absent. */
    readonly side?: AutoMovieHumanSide;

    /** Frame of the thing in whose axes the rest is stated. */
    readonly on: IAutoMovieFrameReference;

    /** Where in that frame the thing is held. Its origin when absent. */
    readonly at?: IAutoMovieVector3;

    /** Unit direction out of the thing toward the palm. `+Y`, as at a site, when absent. */
    readonly out?: IAutoMovieVector3;

    /** Unit direction of the fingers, square to it. `+Z` when absent. */
    readonly fingers?: IAutoMovieVector3;

    /** Metres from the palm to that place: `y` out of the palm, `z` toward the fingers. Between the pads when absent. */
    readonly before?: IAutoMovieFrameOffset.IShift;

    /** What the hand holds. All directions when absent. */
    readonly hold?: IAutoMovieDirections;
  }

  /** Nothing gives way. */
  export const FIRM: IAutoMovieDirections = {};

  /** Between the pads. It is chosen for the hand of an average man with the digits bent as `FINGERS.pinched` says. */
  export const PINCH: IAutoMovieFrameOffset.IShift = { y: 0.045, z: 0.08 };
}

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
