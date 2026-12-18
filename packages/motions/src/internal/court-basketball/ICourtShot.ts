import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanCustodyAimAngle,
  IAutoMovieMotionHumanCustodyAimAt,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICourtJump } from "./ICourtJump";
import type { IShotKeys } from "./IShotKeys";

/** One shot released in the air. */
export interface ICourtShot {
  /** The held ball. */
  ball: string;

  /** Where its centre is aimed, world metres. */
  at: IAutoMovieVector3;

  /** The shooting hand; the one that holds the ball, or the dominant of two. */
  hand: AutoMovieHumanSide | undefined;

  /** How the ball flies to `at`. */
  aim:
    | Pick<IAutoMovieMotionHumanCustodyAimAt, "type" | "duration">
    | Pick<IAutoMovieMotionHumanCustodyAimAngle, "type" | "elevation">;

  /** The jump it is released in. */
  jump: Omit<ICourtJump, "landed">;

  /** Seconds of the push. */
  push: number;

  /** The shares of the push before and after the ball is gathered. */
  ground: readonly [number, number];

  /** The shares of the flight to the release, the follow-through and its end. */
  air: readonly [number, number, number];

  /** Seconds of the landing; the action ends in the air at 0. */
  recover: number;

  /** The keys of the shooting hand and the other one. */
  keys: Readonly<Record<"shoot" | "guide", IShotKeys>>;

  /** The action's family. */
  family: NonNullable<IAutoMovieMotionHumanBinding["family"]>;

  /** The pace of the push and the landing. */
  manner: IAutoMovieMotionManner | undefined;
}
