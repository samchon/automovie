import type { IAutoMovieResolvedPieces, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsMassMovement } from "@automovie/kinematics";

import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { findLed } from "./findLed";
import { massAlong } from "./massAlong";
import { massOver } from "./massOver";
import { rootSections } from "./rootSections";

/** How the movement of a mass ends. */
interface IEnd {
  /** The state that it has to reach, or `null` where nothing gives one. */
  readonly state: AutoMovieKinematicsMassMovement.IState | null;

  /** The place that is wanted of it instead, after a flight. */
  readonly wishes: readonly AutoMovieKinematicsMassMovement.IWish[];
}

const OPEN: IEnd = { state: null, wishes: [] };

/**
 * Tell how the common mass of a group has to move when its movement ends.
 *
 * Where a base, a way or a relation takes the root over, the mass arrives as that one begins,
 * so nothing jumps. Out of the air no force can bring it there, so the place is a wish then.
 * Where only the work of a step ends, nobody knows yet what comes, and the end is open.
 *
 * @param isHeld Whether another group holds this one just before the end.
 */
export function endMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, isLed, isAhead, phases }: IMassGroup,
  isHeld: boolean,
): IAutoMovieStagingResult<IEnd> {
  const { staging, schedule } = timed;
  const { bodies, interval, contacts, burdens } = phases.at(-1)!;
  const { end } = interval;
  const stateAt = (side: "left" | "right"): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IState> => {
    const state: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, bodies)(end, side);
    if (!state.success) return state;
    const { centre, velocity, turning } = state.value;
    return { success: true, value: { centre, velocity, turning, acceleration: null } };
  };
  if (isAhead) return { success: true, value: OPEN };
  if (!isLed) {
    const state: ReturnType<typeof stateAt> = stateAt("left");
    return state.success ? { success: true, value: { state: state.value, wishes: [] } } : state;
  }
  if (end === schedule.seconds[staging.bodies[body]!.to]!) return { success: true, value: OPEN };
  if (findLed(timed).some((one) => one.body === body && one.interval.start < end && end < one.interval.end))
    return { success: true, value: OPEN };
  const next: IRootSection | undefined = rootSections(timed, true).find((one) => one.body === body && one.interval.start === end);
  // A thing that comes to rest on something stays where its flight has left it.
  if (next === undefined || next.by === "rest") return { success: true, value: OPEN };

  const state: ReturnType<typeof stateAt> = stateAt("right");
  if (!state.success) return state;
  if (contacts.length > 0 || burdens.length > 0 || isHeld)
    return { success: true, value: { state: state.value, wishes: [] } };
  const statement: number = typeof next.by === "object" ? next.by.way.statement : next.by === "base" ? -1 : next.by;
  return {
    success: true,
    value: {
      state: null,
      wishes: [
        {
          second: end,
          along: massAlong(state.value.centre),
          statement,
          rank: statement === -1 ? null : staging.statements[statement]!.rank,
          weight: 1,
        },
      ],
    },
  };
}
