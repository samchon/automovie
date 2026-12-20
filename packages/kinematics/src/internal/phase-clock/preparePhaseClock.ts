import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanPhases as Phases,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IPhaseInputs } from "./IPhaseInputs";
import type { IPhasePlan } from "./IPhasePlan";
import { measurePhase } from "./measurePhase";
import { prepareBeatSource } from "./prepareBeatSource";

/** Sequence instants belong to the action, independent of any playback rate. */
export function preparePhaseClock(
  sequence: Context.IData<Phases.ISequence<string, string>>,
  inputs: IPhaseInputs,
): IAutoMovieResult<IPhasePlan, Registry.IRelative<string>, null> {
  const beats = prepareBeatSource(inputs);
  const spans: number[] = [];
  const instants: Reader.IAnchor[] = [];
  const events: Reader.IAnchor[] = [];
  const errors: Registry.IRelative<string>[] = [];
  const names: Set<string> = new Set(["end"]);
  const source: Set<string> = new Set(["start", "end"]);
  const pace: number = sequence.manner?.pace ?? 1;
  const producer: string = "motion.phase";
  if (!(pace > 0 && Number.isFinite(pace)))
    errors.push(motionFinding(producer, "timing", ["manner", "pace"], pace,
      "positive pace", "A playback rate cannot be zero or negative.", "Supply a positive rate."));
  if (sequence.manner?.effort || sequence.manner?.variation)
    errors.push(motionFinding(producer, "service", ["manner"], null,
      "a supported tempo law", "No measured timing law is available for the requested variation.",
      "Supply measured phase lengths or a supported pace."));
  function add(name: string, second: number, emit: boolean, path: readonly (string | number)[]): void {
    if (!name || names.has(name)) {
      errors.push(motionFinding(producer, "duplicate", path, name, "a unique instant name",
        "An instant must identify one boundary.", "Give the instant an unused name."));
      return;
    }
    names.add(name);
    const anchor: Reader.IAnchor = { name, filmSecond: second };
    instants.push(anchor);
    if (emit) events.push(anchor);
  }
  function mark(name: string, second: number, emit: boolean, index: number): void {
    add(name, second, emit, ["phases", index, "name"]);
    if (!sequence.names || !Object.hasOwn(sequence.names, name)) return;
    const aliases: string | readonly string[] | undefined = sequence.names[name];
    if (typeof aliases === "string") add(aliases, second, emit, ["names", name]);
    else aliases?.forEach((alias, i) => add(alias, second, emit, ["names", name, i]));
  }
  mark("start", 0, true, 0);
  let seconds: number = 0;
  for (const [index, phase] of sequence.phases.entries()) {
    source.add(phase.name);
    mark(phase.name, seconds, phase.event !== false, index);
    const length: typeof phase.length = phase.length;
    const kind: string = typeof length === "number" ? "seconds" : length.type;
    const measured: ReturnType<typeof measurePhase> = measurePhase(length, seconds, inputs, false, beats);
    const pinned: boolean = kind === "at" || kind === "beat" || kind === "cycle" ||
      kind === "film" || kind === "until" || kind === "reaction" || kind === "action-tempo";
    if (measured === "service") {
      errors.push(motionFinding(producer, "service", ["phases", index, "length"], kind,
        "a supported measurement for this occurrence", "The phase has no matching timing evidence.",
        "Bind its measured input or provide explicit seconds."));
      break;
    }
    const span: number = measured === "timing" || measured < 0 || !Number.isFinite(measured)
      ? NaN : pinned || phase.fixed ? measured : measured / pace;
    const next: number = typeof length !== "number" && length.type === "at" ? length.time : seconds + span;
    if (!(span >= 0 && Number.isFinite(next) && (measured === 0 || next > seconds))) {
      errors.push(motionFinding(producer, "timing", ["phases", index, "length"],
        Number.isFinite(span) ? span : null, "a representable nonnegative span",
        "The phase cannot end at the requested instant.", "Check the opening, rate, and requested end."));
      break;
    }
    spans.push(span);
    seconds = next;
  }
  if (!errors.length) {
    names.delete("end");
    mark("end", seconds, true, sequence.phases.length);
    for (const key of Object.keys(sequence.names ?? {}))
      if (!source.has(key))
        errors.push(motionFinding(producer, "reference", ["names", key], key,
          "a declared phase", "This alias has no boundary.", "Name an existing phase, start or end."));
  }
  return errors.length ? { success: false, value: null, errors }
    : { success: true, value: { seconds, spans, instants, events } };
}
