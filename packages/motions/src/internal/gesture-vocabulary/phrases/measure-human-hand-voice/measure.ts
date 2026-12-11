import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "../../../human-refusal-diagnostics/HumanMotionRefusals";
import { SIDES as MEASURE_HUMAN_HAND_VOICE_SIDES } from "../../../reference-frames/SIDES";
import type { IHumanVoiceTiming as IPrepareHumanHandVoiceTimingHumanVoiceTiming } from "../prepare-human-hand-voice-timing/IHumanVoiceTiming";
import { prepare as prepareHumanHandVoiceTimingPrepare } from "../prepare-human-hand-voice-timing/prepare";
import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";
import type { IHumanHandVoice as IMeasureHumanHandVoiceHumanHandVoice } from "./IHumanHandVoice";
import type { IState as IMeasureHumanHandVoiceState } from "./IState";
import type { Note as MeasureHumanHandVoiceNote } from "./Note";
import type { Surface as MeasureHumanHandVoiceSurface } from "./Surface";
import type { Voiced as MeasureHumanHandVoiceVoiced } from "./Voiced";
import { assignments as measureHumanHandVoiceAssignments } from "./assignments";
import { cheaper as measureHumanHandVoiceCheaper } from "./cheaper";
import { compatible as measureHumanHandVoiceCompatible } from "./compatible";
import { fretSpan as measureHumanHandVoiceFretSpan } from "./fretSpan";
import { instrumentDigits } from "./instrumentDigits";
import { instrumentProp as measureHumanHandVoiceInstrumentProp } from "./instrumentProp";
import { isUprightPiano as measureHumanHandVoiceIsUprightPiano } from "./isUprightPiano";
import { joins as measureHumanHandVoiceJoins } from "./joins";
import { midi as measureHumanHandVoiceMidi } from "./midi";
import { missing as measureHumanHandVoiceMissing } from "./missing";
import { prepareApproach } from "./prepareApproach";
import { refuse as measureHumanHandVoiceRefuse } from "./refuse";
import { transition as measureHumanHandVoiceTransition } from "./transition";

/**
 * Choose a path through simultaneous string/fret/finger states as in
 * Radisavljevic and Driessen, ICMC 2004, section 2. Keys reuse the practical
 * finger spans from Parncutt et al. 1997, Appendix. Sustained notes keep their
 * assignments across boundaries. Among feasible paths prefer smaller fretted
 * spans, then smaller pitch changes. The final tie cost prefers the playing
 * hand nearer its sites at entry.
 */
export function measure(
  context: IAutoMovieMotionHumanActionContext,
  { instrument, notes, sides = MEASURE_HUMAN_HAND_VOICE_SIDES }: IAutoMovieMotionHumanHand.IMeasureVoice,
): IMeasureHumanHandVoiceHumanHandVoice {
  const findings: HumanMotionRefusals.IFinding[] = [];
  function inspect<T>(read: () => T, time?: number): T | undefined {
    try {
      return read();
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || error.structural) throw error;
      if (error instanceof HumanMotionRefusals) findings.push(...error.findings);
      else findings.push({ refusal: error, time });
      return undefined;
    }
  }
  if (notes.length === 0) inspect(() => measureHumanHandVoiceRefuse({
    kind: "parameter", axis: "notes", value: 0,
    reason: "a score needs at least one note", fix: "add a note",
  }));
  if (sides.length === 0) inspect(() => measureHumanHandVoiceRefuse({
    kind: "parameter", axis: "sides", value: sides,
    reason: "the score has no playing hand", fix: "name one or both hands",
  }));
  const prop = inspect(() => measureHumanHandVoiceInstrumentProp(context, instrument.prop));
  const timing = inspect(() =>
    prepareHumanHandVoiceTimingPrepare(instrument, notes, context.offset),
  );
  if (instrument.type === "keys")
    inspect(() => AutoMovieMotionHumanRefusal.Bound.above("instrument.travel", instrument.travel, 0, "m"));
  if (instrument.type === "fretted") {
    inspect(() => AutoMovieMotionHumanRefusal.Bound.integer(
      "instrument.frets",
      instrument.frets,
    ));
    const sounding: AutoMovieHumanSide = (instrument.stop ?? "left") === "left"
      ? "right"
      : "left";
    if (sides.length !== 0 && instrument.sound !== "none" && !sides.includes(sounding))
      inspect(() => measureHumanHandVoiceRefuse({
        kind: "parameter", axis: "sides", value: sides,
        reason: "the instrument needs a separate sounding hand",
        fix: "enable the sounding hand or ask for fretting only",
      }));
    instrument.strings.forEach(({ site, pitch }, index): void => {
      inspect(() => measureHumanHandVoiceMidi(`instrument.strings[${index}].pitch`, pitch));
      if (prop === undefined) return;
      const string: IAutoMovieAffordance | undefined = prop.prop.affordances?.find(
        (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
      );
      if (string?.length === undefined || string.length <= 0)
        inspect(() => measureHumanHandVoiceMissing(instrument.prop, site, "a string needs an affordance with its open length"));
    });
  }
  for (const [index, note] of notes.entries())
    inspect(
      () => measureHumanHandVoiceMidi(`notes[${index}].pitch`, note.pitch),
      context.offset + Math.max(0, note.time),
    );
  if (findings.length !== 0) throw new HumanMotionRefusals(findings);
  const reader: IAutoMovieMotionHumanPropReader = prop!;
  const clock: readonly IPrepareHumanHandVoiceTimingHumanVoiceTiming[] = timing!;
  const piano: boolean = instrument.type === "keys" && measureHumanHandVoiceIsUprightPiano(reader);
  const hands: readonly AutoMovieHumanSide[] = MEASURE_HUMAN_HAND_VOICE_SIDES.filter(
    (side: AutoMovieHumanSide): boolean => sides.includes(side),
  );
  const fingers: Record<AutoMovieHumanSide, readonly MeasureHumanHandVoiceSurface[]> = {
    left: instrumentDigits(context, "left"),
    right: instrumentDigits(context, "right"),
  };
  const approach = prepareApproach(context, reader);
  const order: number[] = [...clock.keys()];
  if (clock.some(({ at, contact }): boolean => at !== contact))
    order.sort((a: number, b: number): number => clock[a]!.contact - clock[b]!.contact);
  let frontier: readonly IMeasureHumanHandVoiceState[] = [
    { active: [], span: 0, motion: 0, approach: 0 },
  ];
  let release: number = 0;
  for (const [position, index] of order.entries()) {
    const note: MeasureHumanHandVoiceNote = notes[index]!;
    const cue: IPrepareHumanHandVoiceTimingHumanVoiceTiming = clock[index]!;
    const path: string = `notes[${index}]`;
    release = Math.max(release, cue.clear);
    const choices: readonly IMeasureHumanHandVoiceAssignment[] = measureHumanHandVoiceAssignments(
      instrument,
      reader,
      note,
      index,
      cue,
      hands,
      fingers,
      piano,
    );
    const onsetComplete: boolean = clock[order[position + 1]!]?.contact !== cue.contact;
    const approaches: number[] = choices.map(
      (choice: IMeasureHumanHandVoiceAssignment): number =>
        choice.finger === 0 ? 0 : approach(choice.site, choice.side),
    );
    const next = new Map<string, IMeasureHumanHandVoiceState>();
    for (const state of frontier) {
      const active: readonly IMeasureHumanHandVoiceAssignment[] = state.active.filter(
        (item: IMeasureHumanHandVoiceAssignment): boolean => item.release > cue.contact,
      );
      for (const [candidateIndex, choice] of choices.entries()) {
        if (!state.active.every((item: IMeasureHumanHandVoiceAssignment): boolean =>
          item.release < cue.contact ||
          (item.release === cue.contact
            ? measureHumanHandVoiceJoins(instrument, item, choice)
            : measureHumanHandVoiceCompatible(instrument, item, choice)),
        )) continue;
        const held: readonly IMeasureHumanHandVoiceAssignment[] = [
          ...active,
          choice,
        ];
        const candidate: IMeasureHumanHandVoiceState = {
          active: held,
          previous: state,
          choice,
          span: state.span + (onsetComplete ? measureHumanHandVoiceFretSpan(held) : 0),
          motion: state.motion + measureHumanHandVoiceTransition(instrument, state.choice, choice),
          approach: state.approach + approaches[candidateIndex]!,
        };
        const key: string = held.map(
          (item: IMeasureHumanHandVoiceAssignment): string => `${item.index}:${item.side}:${item.digit}:${item.site}`,
        ).join("|");
        const existing: IMeasureHumanHandVoiceState | undefined = next.get(key);
        if (existing === undefined || measureHumanHandVoiceCheaper(candidate, existing)) next.set(key, candidate);
      }
    }
    if (next.size === 0) measureHumanHandVoiceRefuse({
      kind: "reach", axis: path, value: note.pitch,
      reason: "the note has no available site and digit within the simultaneous fingering",
      fix: "change the assignment, shorten overlapping notes or divide the chord between hands",
    });
    frontier = [...next.values()];
  }
  const voiced: MeasureHumanHandVoiceVoiced[] = [];
  let best: IMeasureHumanHandVoiceState = frontier.reduce(
    (a: IMeasureHumanHandVoiceState, b: IMeasureHumanHandVoiceState): IMeasureHumanHandVoiceState =>
      measureHumanHandVoiceCheaper(b, a) ? b : a,
  );
  while (best.choice !== undefined) {
    const { index, side, digit, site, fret }: IMeasureHumanHandVoiceAssignment = best.choice;
    voiced[index] = { side, site, ...(digit === undefined ? {} : { digit }), ...(fret === undefined ? {} : { fret }) };
    best = best.previous!;
  }
  return {
    prop: reader,
    first: clock[order[0]!]!.contact,
    release,
    timing: clock,
    result: {
      notes: voiced,
      duration: release - notes[0]!.time,
      end: release,
    },
  };
}
