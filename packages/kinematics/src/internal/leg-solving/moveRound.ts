import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingHeld,
} from "@automovie/interface";

import type { IMassAsked } from "../mass-leading/IMassAsked";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { holdFindings } from "./holdFindings";

/**
 * Pure animation step round: preserves the kinematically laid movement with zero
 * gravity, mass-leading, or outside-force dynamics solving.
 */
export function moveRound(
  declared: ITimed,
  start: IMovement,
  _read: IMovement,
  _step: number,
  _targets: readonly IPosedTarget[],
  _part: string,
  _asked: readonly IMassAsked[] = [],
  _corrections?: readonly IAutoMovieResolvedPieces[],
): IMovedRound {
  const { timed, release } = holdFindings(declared);
  return {
    timed,
    movement: start,
    held: [],
    outside: start.outside,
    isMoved: false,
    release,
  };
}

/** The result of one pure kinematic step round. */
interface IMovedRound {
  readonly timed: ITimed;
  readonly movement: IMovement;
  readonly held: readonly IAutoMovieStagingHeld[];
  readonly outside: IMovement["outside"];
  readonly isMoved: boolean;
  readonly release: () => void;
}
