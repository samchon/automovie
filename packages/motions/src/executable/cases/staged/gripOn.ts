import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";

/**
 * A hand round a grip of a thing, as a join whose frames agree.
 *
 * A grip looks out to the hand along its `+Y`, and the fingers go over it toward its `+X`. So its
 * `+Z` is the line about which the hand closes. The frame of the hand lies on that line.
 */
export function gripOn(side: AutoMovieHumanSide, on: IAutoMovieFrameReference, { person = "a", radius = 0.015, wraps = 1, round = false, tilt = 15 }: gripOn.IGrip = {}): IAutoMovieMotionJoin {
  const small = { type: "bounded", least: -tilt, most: tilt } as const;
  const hold: IAutoMovieDirections = { turnX: small, turnY: small, turnZ: round ? { type: "open" } : small };
  return {
    a: on, hold,
    b: { type: "offset", from: onPart(person, `${side}Palm`), by: { position: { x: 0, y: radius, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: wraps * Math.SQRT1_2, w: 0 } } },
  };
}
export namespace gripOn {
  /** How a hand is on a grip. */
  export interface IGrip {
    /** Who grips, `a` when absent. */
    readonly person?: string;

    /** Metres from the palm to the line about which it closes. */
    readonly radius?: number;

    /** -1 where the fingers go over it the other way, toward `-X`. */
    readonly wraps?: 1 | -1;

    /** Whether the hand may lie anywhere round it, as on a bar. */
    readonly round?: boolean;

    /** Degrees by which the hand may be turned in it. */
    readonly tilt?: number;
  }
}
