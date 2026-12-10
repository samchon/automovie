import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IRefusedGroup } from "./IRefusedGroup";
import type { ISource } from "./ISource";
import type { ISpan } from "./ISpan";
import { REPLANS } from "./REPLANS";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./prepare-pace-human-motion/IHandover";
import type { IPaced as IPreparePaceHumanMotionPaced } from "./prepare-pace-human-motion/IPaced";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import { handover as preparePaceHumanMotionHandover } from "./prepare-pace-human-motion/handover";
import { results as preparePaceHumanMotionResults } from "./prepare-pace-human-motion/results";
import { span } from "./span";

/**
 * A motion prepared at the time it needs: a motion that moves a hand faster
 * than its speed bound is prepared again slower, by the factor its refusal
 * names, the span it needs over the span it had.
 *
 * Scaling time by a factor keeps a path and divides every speed on it by the
 * factor (Hollerbach 1984, "Dynamic scaling of manipulator trajectories", J Dyn
 * Syst Meas Control 106:102), so one preparation more meets the bound where the
 * path stays. A span that grew by less than that proportion when its action
 * slowed is held by another clock, such as speech or a partner, at one end or
 * both: the slower time cannot give it the span it needs, so the action is
 * refused with the time the secant through the two refusals puts it at, or
 * with no feasible time when the span did not grow at all. A preparation stops
 * at the first arm group that refuses, so one that meets a group's need can
 * reveal another's, stepped to in turn: each refusing source has its own
 * replans, a group of the preparation by its place among them, any other
 * refusal under none. A source that still refuses has the action refused with
 * the whole time it needs. The slower time reaches the template through the
 * action's time scale (`IAutoMovieMotionHumanActionContext.tempo`).
 */
export function preparePaceHumanMotion<Motion>(
  prepare: (context: IAutoMovieMotionHumanActionContext) => Motion,
): (
  context: IAutoMovieMotionHumanActionContext,
  previous?: IPreparePaceHumanMotionResults,
) => IPreparePaceHumanMotionPaced<Motion> {
  return (
    context: IAutoMovieMotionHumanActionContext,
    previous?: IPreparePaceHumanMotionResults,
  ): IPreparePaceHumanMotionPaced<Motion> => {
    const first: number = context.tempo ?? 1;
    function attempt(
      tempo: number,
      sources: readonly ISource[],
      earlier: IPreparePaceHumanMotionResults | undefined,
    ): IPreparePaceHumanMotionPaced<Motion> {
      const paced: IAutoMovieMotionHumanActionContext =
        tempo === first ? context : { ...context, tempo };
      let refused: IRefusedGroup | undefined;
      const handover: IPreparePaceHumanMotionHandover =
        preparePaceHumanMotionHandover(
          earlier,
          (group: string, error: unknown): void => {
            refused = { group, error };
          },
        );
      try {
        return {
          context: paced,
          motion: prepare({ ...paced, handover }),
          results: preparePaceHumanMotionResults(handover),
        };
      } catch (error: unknown) {
        const read: ISpan | undefined = span(error);
        const factor: number = read === undefined ? 1 : read.needs / read.had;
        if (read === undefined || factor <= 1) throw error;
        const group: ISource["group"] =
          refused !== undefined && refused.error === error
            ? refused.group
            : read.group;
        const last: ISource | undefined = sources.find(
          (source: ISource): boolean => source.group === group,
        );
        const replans: number = last?.replans ?? 0;
        if (replans >= REPLANS) {
          const total: number = (tempo / first) * factor;
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "duration",
            value: total,
            feasible: null,
            reason: `the action needs at least ${total.toFixed(3)} times its time for its hands to move within the speed bound: replanned at ${(tempo / first).toFixed(3)} times its time, it still needs ${factor.toFixed(3)} times that`,
            fix: "give the action more time",
          });
        }
        if (last !== undefined && tempo > last.tempo) {
          // The span's growth per unit of time scale, against the growth of a
          // span the scale stretches whole.
          const slope: number = (read.had - last.had) / (tempo - last.tempo);
          if (slope * tempo < read.had) {
            const needed: number | null =
              slope > 0
                ? (tempo + (read.needs - read.had) / slope) / first
                : null;
            throw new AutoMovieMotionHumanRefusal({
              kind: "reach",
              axis: "duration",
              value: tempo / first,
              feasible: null,
              reason:
                needed === null
                  ? `the hands' span of ${read.had.toFixed(3)} s did not grow when the action slowed from ${(last.tempo / first).toFixed(3)} to ${(tempo / first).toFixed(3)} times its time, so no slower time gives it the ${read.needs.toFixed(3)} s it needs within the speed bound`
                  : `the hands' span of ${read.had.toFixed(3)} s grew by less than the action's time when it slowed from ${(last.tempo / first).toFixed(3)} to ${(tempo / first).toFixed(3)} times its time: another clock holds it, and the ${read.needs.toFixed(3)} s it needs within the speed bound comes only at ${needed.toFixed(3)} times its time`,
              fix: "give the held span more time where its clock is set, or a shorter movement",
            });
          }
        }
        return attempt(
          tempo * factor,
          [
            ...sources.filter((source: ISource): boolean => source !== last),
            { group, replans: replans + 1, tempo, had: read.had },
          ],
          preparePaceHumanMotionResults(handover),
        );
      }
    }
    return attempt(first, [], previous);
  };
}
