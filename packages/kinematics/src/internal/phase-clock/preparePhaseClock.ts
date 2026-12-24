import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieResult,
  IAutoMovieMotionHumanPhases as Phases,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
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
  let shortage: { entity: string; event: string; available: number } | undefined;
  const beats = prepareBeatSource(inputs, (entity, event, available) => {
    shortage = { entity, event, available };
  });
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
  function add(
    name: string,
    second: number,
    emit: boolean,
    path: readonly (string | number)[],
  ): void {
    if (!name || names.has(name)) {
      errors.push(
        motionFinding(
          producer,
          "parameter",
          path,
          name,
          "a unique instant name",
          "An instant must identify one boundary.",
          "Give the instant an unused name.",
        ),
      );
      return;
    }
    names.add(name);
    const anchor: Reader.IAnchor = { name, filmSecond: second };
    instants.push(anchor);
    if (emit) events.push(anchor);
  }
  function mark(
    name: string,
    second: number,
    emit: boolean,
    index: number,
  ): void {
    add(name, second, emit, ["phases", index, "name"]);
    if (!sequence.names || !Object.hasOwn(sequence.names, name)) return;
    const aliases: string | readonly string[] | undefined = sequence.names[name];
    // A phase may keep its own name silent. A declared alias is always an event.
    if (typeof aliases === "string")
      add(aliases, second, true, ["names", name]);
    else aliases?.forEach((alias, i) => add(alias, second, true, ["names", name, i]));
  }
  mark("start", 0, true, 0);
  let seconds: number = 0;
  for (const [index, phase] of sequence.phases.entries()) {
    source.add(phase.name);
    mark(phase.name, seconds, phase.event !== false, index);
    const length: typeof phase.length = phase.length;
    if (typeof length === "number" && !(length >= 0 &&
      Number.isFinite(length))) {
      errors.push(
        motionFinding(
          producer,
          "parameter",
          ["phases", index, "length"],
          length,
          "finite nonnegative seconds",
          "A declared duration is invalid.",
          "Supply a nonnegative duration.",
        ),
      );
      break;
    }
    if (
      typeof length !== "number" &&
      length.type === "operation" &&
      length.operation.type === "of"
    ) {
      const { count } = length.operation.props;
      if (!Number.isSafeInteger(count) || count <= 0) {
        errors.push(
          motionFinding(
            producer,
            "parameter",
            ["phases", index, "length", "operation", "props", "count"],
            count,
            "a positive safe integer",
            "The stroke needs a whole number of cycles.",
            "Provide at least one cycle.",
          ),
        );
        break;
      }
    }
    const kind: string = typeof length === "number" ? "seconds" : length.type;
    const measured: ReturnType<typeof measurePhase> = measurePhase(
      length,
      seconds,
      inputs,
      false,
      beats,
    );
    if (shortage) {
      // Recover the authored path only on refusal, including nested alternatives.
      const { entity, event, available } = shortage;
      function locate(
        value: Context.IData<Phases.Length>,
        path: (number | string)[],
      ): boolean {
        if (typeof value === "number") return false;
        if (value.type === "longest")
          return value.of.some((v, i) => locate(v, [...path, "of", i]));
        if (value.type === "entered")
          return locate(value.otherwise, [...path, "otherwise"]);
        if (value.type !== "beat" || value.source.type === "tempo" || value.source.entity !== entity ||
            (value.source.event ??
              "beat") !== event || value.count <= available) return false;
        errors.push(
          motionFinding(
            producer,
            "parameter",
            [...path, "count"],
            value.count,
            "at most " + available + " available beats",
            "The cue track ends before the requested count.",
            "Provide the missing beats or lower the declared count.",
          ),
        );
        return true;
      }
      if (!locate(length, ["phases", index, "length"]))
        errors.push(motionFinding(producer, "timing", ["phases", index, "length"], kind,
          "a complete cue track", "The cue track ends before the requested count.", "Provide the missing beats."));
      break;
    }
    const pinned: boolean = kind === "at" || kind === "beat" || kind === "cycle" ||
      kind === "film" || kind === "until" || kind === "reaction" || kind === "action-tempo";
    if (measured === "service") {
      /** The free movement whose missing pace left this phase without a time. */
      function unpaced(
        value: Context.IData<Phases.Length>,
        path: (number | string)[],
      ): (number | string)[] | null {
        if (typeof value === "number") return null;
        if (value.type === "transport") return value.pace ? null : path;
        if (value.type === "part" || value.type === "split")
          return unpaced(value.of, [...path, "of"]);
        if (value.type !== "longest") return null;
        const i = value.of.findIndex(
          (option) => typeof measurePhase(option, seconds, inputs, false, beats) !== "number",
        );
        return i < 0 ? null : unpaced(value.of[i]!, [...path, "of", i]);
      }
      const free = unpaced(length, ["phases", index, "length"]);
      errors.push(free
        ? motionFinding(producer, "service", [...free, "pace"], null, "a pace of the free movement",
          `The free movement of "${phase.name}" states no pace, and the performer has no "style.transport".`,
          `State the pace or the seconds of "${phase.name}", or the "style.transport" of the performer's profile.`)
        : motionFinding(producer, "service", ["phases", index, "length"], kind,
          "a supported measurement for this occurrence", "The phase has no matching timing evidence.",
          "Bind its measured input or provide explicit seconds."));
      break;
    }
    const span: number = measured === "timing" || measured < 0 || !Number.isFinite(measured)
      ? NaN
      : pinned || phase.fixed
        ? measured
        : measured / pace;
    const next: number = typeof length !== "number" && length.type === "at"
      ? length.time
      : seconds + span;
    if (
      !(span >= 0 &&
      Number.isFinite(next) &&
      (measured === 0 ||
      next > seconds))
    ) {
      errors.push(
        motionFinding(
          producer,
          "timing",
          ["phases", index, "length"],
          Number.isFinite(span) ? span : null,
          "a representable nonnegative span",
          "The phase cannot end at the requested instant.",
          "Check the opening, rate, and requested end.",
        ),
      );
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
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: { seconds, spans, instants, events } };
}
