import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanObjectSettlement } from "./prepare-human-object-settlement/IHumanObjectSettlement";
import type { IHumanObjectWriter } from "./prepare-human-object-settlement/IHumanObjectWriter";
import { prepareSettledHumanObjectTravel } from "./prepare-human-object-settlement/prepareSettledHumanObjectTravel";

/** Refuse overlapping drives and out-of-range travel before installing settled readers. */
export function prepareHumanObjectSettlement(
  self: IHumanPerformanceState,
): () => void {
  const settled: IHumanObjectSettlement[] = [];
  for (const state of self.props) {
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const all: readonly IHumanObjectWriter[] = state.writers();
    const driven: IAutoMovieMotionHumanPerformanceState.IWriter[] =
      all.filter(
        (w: IAutoMovieMotionHumanPerformanceState.IWriter): boolean =>
          w.source !== undefined,
      );
    for (let i: number = 0; i < driven.length; i++)
      for (let j: number = i + 1; j < driven.length; j++) {
        const a: IAutoMovieMotionHumanPerformanceState.IWriter = driven[i]!;
        const b: IAutoMovieMotionHumanPerformanceState.IWriter = driven[j]!;
        // The writers run by their start, so no later one meets this one
        // either.
        if (b.start >= a.end) break;
        if (a.leader !== b.leader) continue;
        throw new AutoMovieMotionHumanRefusal({
          kind: "cut",
          performer: b.source!.subject,
          act: b.source!.name,
          axis: "drives",
          value: `${prop.subject}.${a.leader}`,
          feasible: {
            kind: "range",
            minimum: Math.ceil(a.end * 1000) / 1000,
            maximum: null,
            unit: "s",
          },
          reason: `${a.source!.subject}'s ${a.source!.name} drives ${prop.subject}'s ${a.articulation} from ${a.start.toFixed(2)} s to ${a.end.toFixed(2)} s, and ${b.source!.subject}'s ${b.source!.name} drives it from ${b.start.toFixed(2)} s, while the first still does`,
          fix: `start ${b.source!.name} after ${a.source!.name} lets go of ${a.articulation}`,
        });
      }
    const travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
      prepareSettledHumanObjectTravel(all);
    settled.push({ state, all, travel });
    if (prop.articulate === undefined) continue;
    for (const w of driven)
      for (const t of [w.start, w.end])
        try {
          // The writers collected above are the state's own.
          prop.articulate(travel(t)!);
        } catch (error) {
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            performer: w.source!.subject,
            act: w.source!.name,
            axis: "drives",
            value: w.travel(t),
            reason: `${w.source!.name} drives ${prop.subject}'s ${w.articulation} to ${w.travel(t).toFixed(3)} at ${t.toFixed(2)} s, which the prop refuses: ${(error as Error).message}`,
            fix: `drive ${w.articulation} within its range`,
          });
        }
  }
  return (): void => {
    for (const { state, all, travel } of settled) {
      state.writers = (): readonly IHumanObjectWriter[] => all;
      state.travel = travel;
    }
  };
}
