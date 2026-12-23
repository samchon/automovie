import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** A hand that goes to one place and, a number of times, on to another and back. */
export function strokedTouch(
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  from: IAutoMovieMotionFrameTarget,
  to: IAutoMovieMotionFrameTarget,
  count: number,
): AutoMovieMotionHumanTouch.IHand {
  const effector = { type: "hand" as const, side, surface };
  return {
    side, surface, target: from,
    repeat: { count, stroke: { type: "between", from: { effector, target: from }, to: { effector, target: to } } },
  };
}

export namespace strokedTouch {
  /** A place moved by metres along the axes of the world. */
  export function off(of: IAutoMovieMotionFrameTarget, position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return { type: "offset", of, axes: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }

  /** The seconds at which a stroke repeated between two instants is farthest out. */
  export function outs(from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant, count: number): readonly IMotionFeatureCase.IShare[] {
    return Array.from({ length: count }, (_, i) => ({ type: "share", from, to, share: (i + 0.5) / count }));
  }

  /** The seconds at which it is back at its first place, the first and the last included. */
  export function backs(from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant, count: number): readonly IMotionFeatureCase.IShare[] {
    return Array.from({ length: count + 1 }, (_, i) => ({ type: "share", from, to, share: i / count }));
  }
}
