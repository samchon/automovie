import { AutoMovieEngineAffordanceArticulation } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
  IAutoMovieArchetypeError,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanObjectSettlement } from "./prepare-human-object-settlement/IHumanObjectSettlement";
import type { IHumanObjectWriter } from "./prepare-human-object-settlement/IHumanObjectWriter";
import { prepareSettledHumanObjectTravel } from "./prepare-human-object-settlement/prepareSettledHumanObjectTravel";
import { readHumanObjectArticulation } from "./readHumanObjectArticulation";
import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Admit each prop's writers, then publish their settled readers together. */
export function prepareHumanObjectSettlement(
  self: IHumanPerformanceState,
): () => void {
  const settled: IHumanObjectSettlement[] = self.props.map((state): IHumanObjectSettlement => {
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const all: readonly IHumanObjectWriter[] = state.writers(
      (error): void => {
        self.diagnostics?.push({
          ...error,
          location: { ...error.location, point: error.location?.point ?? prop.frame.position },
        });
      },
    );
    if (!all.some((writer): boolean => writer.source !== undefined))
      return { state, all, travel: prepareSettledHumanObjectTravel(all) };

    const accepted: IHumanObjectWriter[] = [];
    const latest: Map<string, IHumanObjectWriter> = new Map();
    const affordances: Map<string, IAutoMovieAffordance> = new Map();
    for (const site of prop.affordances ?? []) affordances.set(site.id, site);
    const check: ReturnType<typeof AutoMovieEngineAffordanceArticulation.prepareInputs> | undefined =
      prop.articulate === undefined ? undefined : AutoMovieEngineAffordanceArticulation.prepareInputs(affordances);
    for (const writer of all) {
      if (writer.source === undefined) {
        accepted.push(writer);
        continue;
      }
      const previous: IHumanObjectWriter | undefined = latest.get(writer.leader);
      if (previous !== undefined && writer.start < previous.end) {
        recordHumanRefusal(self, conflict(prop, previous, writer), writer.start, prop.frame.position);
        continue;
      }
      if (check !== undefined && affordances.has(writer.articulation)) {
        let valid: boolean = true;
        for (const time of [writer.start, writer.end]) {
          const value: number = writer.travel(time);
          const admitted: IAutoMovieAffordanceArticulation.IInput = check(writer.articulation, value);
          if (!admitted.success) {
            for (const error of admitted.errors)
              recordHumanRefusal(self, range(prop, writer, time, value, error.reason),
                time, prop.frame.position);
            valid = false;
            break;
          }
        }
        if (!valid) continue;
      }
      accepted.push(writer);
      latest.set(writer.leader, writer);
    }
    let writes: readonly IHumanObjectWriter[] = accepted.length === all.length ? all : accepted;
    let travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
      prepareSettledHumanObjectTravel(writes);
    if (prop.articulate !== undefined && latest.size !== 0 && rejectModel(prop, writes, travel) !== undefined) {
      // A model may further constrain combinations of its coordinates.
      // Recheck only the refusing prop, keeping each valid earlier writer.
      let recovered: readonly IHumanObjectWriter[] = writes.filter((writer): boolean => writer.source === undefined);
      travel = prepareSettledHumanObjectTravel(recovered);
      for (const writer of writes) {
        if (writer.source === undefined) continue;
        const candidate: readonly IHumanObjectWriter[] = [...recovered, writer]
          .sort((a, b): number => a.start - b.start);
        const trial: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
          prepareSettledHumanObjectTravel(candidate);
        const rejected: ReturnType<typeof rejectModel> = rejectModel(prop, candidate, trial);
        if (rejected !== undefined) {
          const { time, reason } = rejected;
          const value: number = writer.travel(Math.min(writer.end, Math.max(writer.start, time)));
          if (rejected.errors === undefined)
            recordHumanRefusal(self, range(prop, writer, time, value, reason), time, prop.frame.position);
          else for (const error of rejected.errors)
            recordHumanRefusal(self, range(prop, writer, time, value, error.reason, error),
              error.location?.filmTime ?? time, error.location?.point ?? prop.frame.position);
        } else {
          recovered = candidate;
          travel = trial;
        }
      }
      writes = recovered;
    }
    return { state, all: writes, travel };
  });
  return (): void => {
    for (const { state, all, travel } of settled) {
      state.writers = (): readonly IHumanObjectWriter[] => all;
      state.travel = travel;
    }
  };

  function rejectModel(
    prop: IAutoMovieMotionHumanProp,
    writers: readonly IHumanObjectWriter[],
    travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"],
  ): IHumanObjectModelFinding | undefined {
    const tested: Set<number> = new Set();
    for (const writer of writers) {
      if (writer.source === undefined) continue;
      for (const time of [writer.start, writer.end]) {
        if (tested.has(time)) continue;
        tested.add(time);
        try {
          const result = readHumanObjectArticulation(prop, travel(time)!);
          if (!result.success)
            return { time, reason: result.errors[0]!.reason, errors: result.errors };
        } catch (error) {
          return { time, reason: error instanceof Error ? error.message : String(error) };
        }
      }
    }
    return undefined;
  }

  function conflict(
    prop: IAutoMovieMotionHumanProp,
    previous: IHumanObjectWriter,
    writer: IHumanObjectWriter,
  ): HumanMotionAbort {
    return createHumanMotionAbort({
      kind: "cut",
      performer: writer.source!.subject,
      act: writer.source!.name,
      axis: "drives",
      value: `${prop.subject}.${writer.leader}`,
      feasible: {
        kind: "range",
        minimum: Math.ceil(previous.end * 1000) / 1000,
        maximum: null,
        unit: "s",
      },
      reason: `${previous.source!.subject}'s ${previous.source!.name} drives ${prop.subject}'s ${previous.articulation} from ${previous.start.toFixed(2)} s to ${previous.end.toFixed(2)} s, and ${writer.source!.subject}'s ${writer.source!.name} drives it from ${writer.start.toFixed(2)} s, while the first still does`,
      fix: `start ${writer.source!.name} after ${previous.source!.name} lets go of ${previous.articulation}`,
    });
  }

  function range(
    prop: IAutoMovieMotionHumanProp,
    writer: IHumanObjectWriter,
    time: number,
    value: number,
    reason: string,
    source?: IAutoMovieArchetypeError,
  ): HumanMotionAbort {
    return createHumanMotionAbort({
      kind: "parameter",
      performer: writer.source!.subject,
      act: writer.source!.name,
      axis: "drives",
      value,
      reason: `${writer.source!.name} drives ${prop.subject}'s ${writer.articulation} to ${value.toFixed(3)} at ${time.toFixed(2)} s, which the prop refuses: ${reason}`,
      fix: source?.fix ?? `drive ${writer.articulation} within its range`,
      ...(source === undefined ? {} : { source }),
    });
  }
}

/** The time and reason of a combined articulation rejection. */
interface IHumanObjectModelFinding {
  time: number;
  reason: string;
  errors?: readonly IAutoMovieArchetypeError[];
}
