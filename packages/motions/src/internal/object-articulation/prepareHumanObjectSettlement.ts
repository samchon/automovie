import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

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

/** Prepare the latest begun writer of each degree, in first-writer order. */
function prepareSettledHumanObjectTravel(
  ordered: readonly IHumanObjectWriter[],
): IAutoMovieMotionHumanPerformanceState.IPropState["travel"] {
  if (ordered.length === 0) return (): undefined => undefined;
  const histories: IHumanObjectWriter[][] = [];
  for (const writer of ordered) {
    const same: IHumanObjectWriter[] | undefined = histories.find(
      (history: readonly IHumanObjectWriter[]): boolean =>
        history[0]!.leader === writer.leader,
    );
    if (same === undefined) histories.push([writer]);
    else same.push(writer);
  }
  const read: readonly ((t: number) => IHumanObjectWriter | undefined)[] = histories.map(
    (history: readonly IHumanObjectWriter[]): ((t: number) => IHumanObjectWriter | undefined) => {
      const after: (t: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          history.length,
          (i: number): number => history[i]!.start,
        );
      return (t: number): IHumanObjectWriter | undefined => history[after(t) - 1];
    },
  );
  return (t: number): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const latest of read) {
      const writer: IHumanObjectWriter | undefined = latest(t);
      if (writer === undefined) break;
      out[writer.articulation] = writer.travel(Math.min(t, writer.end));
    }
    return out;
  };
}

/** An independently driven articulation writer on the film clock. */
type IHumanObjectWriter = IAutoMovieMotionHumanPerformanceState.IWriter;

/** The writer state admitted for one prop. */
interface IHumanObjectSettlement {
  state: IAutoMovieMotionHumanPerformanceState.IPropState;
  all: readonly IHumanObjectWriter[];
  travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"];
}
