import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingHeld,
} from "@automovie/interface";

import { bodiesOfStep } from "../frame-owners/bodiesOfStep";
import type { IMassAsked } from "../mass-leading/IMassAsked";
import { moveMasses } from "../mass-leading/moveMasses";
import { measureOutside } from "../outside-influence/measureOutside";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { holdFindings } from "./holdFindings";
import { valueOrBefore } from "./valueOrBefore";

/**
 * Move the masses of one step over the joints of a movement, with which a round of the step begins.
 *
 * @param start The movement through the targets of the step, on which the masses are laid.
 * @param read The movement from which contacts, joints and turning are read.
 * @param part What the names of its answers end with. Each round of one step has its own.
 * @param asked Bodies on a known way that their contacts do not bear.
 * @param corrections Corrections already present in `read`.
 */
export function moveRound(
  declared: ITimed,
  start: IMovement,
  read: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  part: string,
  asked: readonly IMassAsked[] = [],
  corrections?: readonly IAutoMovieResolvedPieces[],
): IMovedRound {
  const { timed, release } = holdFindings(declared);
  const bodies: ReturnType<typeof bodiesOfStep> = bodiesOfStep(timed, step);
  // An influence is measured along the way that the bodies have now, so each round measures it again.
  const outside: IMovement["outside"] = measureOutside(
    timed,
    read,
    bodies,
    start.outside,
  );
  const begin: IMovement = outside === start.outside
    ? start
    : { ...start, outside };
  // Without masses their roots stay on the first way.
  const { movement, held } = valueOrBefore(
    timed.passes,
    ["bodies", bodies[0]!],
    moveMasses(
      timed,
      begin,
      read.pieces,
      step,
      targets,
      asked,
      part,
      corrections,
    ),
    { movement: begin, held: [] },
  );
  return {
    timed,
    movement,
    held,
    outside,
    isMoved: movement !== begin,
    release,
  };
}

/** The masses of a step as one round has moved them. */
interface IMovedRound {
  /** The staging whose findings wait for `release`. */
  readonly timed: ITimed;

  readonly movement: IMovement;

  /** What stood against the places that were wanted of the masses. */
  readonly held: readonly IAutoMovieStagingHeld[];

  /** What acts on the bodies along the way that was read. */
  readonly outside: IMovement["outside"];

  /** Whether anything was moved. */
  readonly isMoved: boolean;

  /** Tell what was found on the way to it. */
  readonly release: () => void;
}
