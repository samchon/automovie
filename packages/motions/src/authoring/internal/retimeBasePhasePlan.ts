import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { requireHumanKeyCurve } from "../../internal/prepared-tracks/requireHumanKeyCurve";
import type { IBasePhaseKey } from "./IBasePhaseKey";

/** Map a source plan to the authored clock before applying film-time support. */
export function retimeBasePhasePlan(
  plan: IHumanPlan,
  keys: readonly IBasePhaseKey[],
  end: number,
  events: readonly IAutoMovieMotionEvent[],
): IHumanPlan {
  const clock: AutoMovieEngineMotionKeyCurve.IPrepared = requireHumanKeyCurve(
    AutoMovieEngineMotionKeyCurve.prepare(
      keys.map(
        ({ time, source }): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: "pass",
          time,
          value: source,
        }),
      ),
    ),
  );
  const opening: IBasePhaseKey = keys[0]!;
  const closing: IBasePhaseKey = keys[keys.length - 1]!;
  const contacts: IAutoMovieMotionHumanContactWindow[] = plan.contacts.map(
    (contact): IAutoMovieMotionHumanContactWindow => ({
      ...contact,
      start: contact.start === 0 ? 0 : toTime(contact.start * plan.end) / end,
      end: contact.end === 1 ? 1 : toTime(contact.end * plan.end) / end,
    }),
  );
  const { posture, preparePosture, still, legsStill, ...fixed }: IHumanPlan =
    plan;
  return {
    ...fixed,
    end,
    events,
    contacts,
    posture: retime(posture),
    ...(preparePosture === undefined
      ? {}
      : {
          preparePosture: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanActionPlan.Read =>
            retime(preparePosture(channels)),
        }),
    ...(still === undefined
      ? {}
      : { still: { start: toTime(still.start), end: toTime(still.end) } }),
    ...(legsStill === undefined
      ? {}
      : {
          legsStill: {
            start: toTime(legsStill.start),
            end: toTime(legsStill.end),
          },
        }),
  };

  function retime(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      read(clock.at(t), projection, evaluation);
  }

  function toTime(source: number): number {
    if (source <= opening.source) return opening.time;
    if (source >= closing.source) return closing.time;
    const next: number = keys.findIndex((key): boolean => source <= key.source);
    const upper: IBasePhaseKey = keys[next]!;
    if (source === upper.source) return upper.time;
    return AutoMovieEngineMath.bracketedRoot(
      (t: number): number => clock.at(t) - source,
      keys[next - 1]!.time,
      upper.time,
      1e-9,
    );
  }
}
