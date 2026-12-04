import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanHandVoicedNote,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFingering } from "../../posture/internal/HumanFingering";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { readHumanDigitBones } from "../../internal/hand-kinematics/readHumanDigitBones";
import { prepareHumanHandVoiceTiming } from "./prepareHumanHandVoiceTiming";

export namespace measureHumanHandVoice {
  export interface IHumanHandVoice {
    result: IAutoMovieMotionHumanHandVoiced;
    prop: IAutoMovieMotionHumanPropReader;
    first: number;
    release: number;
    timing: readonly prepareHumanHandVoiceTiming.IHumanVoiceTiming[];
  }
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
    { instrument, notes, sides = SIDES }: IAutoMovieMotionHumanHand.IMeasureVoice,
  ): IHumanHandVoice {
    if (notes.length === 0) refuse({
      kind: "parameter", axis: "notes", value: 0,
      reason: "a score needs at least one note", fix: "add a note",
    });
    if (sides.length === 0) refuse({
      kind: "parameter", axis: "sides", value: sides,
      reason: "the score has no playing hand", fix: "name one or both hands",
    });
    const prop: IAutoMovieMotionHumanPropReader = instrumentProp(
      context,
      instrument.prop,
    );
    const piano: boolean = instrument.type === "keys" && isUprightPiano(prop);
    if (instrument.type === "keys")
      AutoMovieMotionHumanRefusal.Bound.above("instrument.travel", instrument.travel, 0, "m");
    if (instrument.type === "fretted") {
      AutoMovieMotionHumanRefusal.Bound.integer(
        "instrument.frets",
        instrument.frets,
      );
      const sounding: AutoMovieHumanSide = (instrument.stop ?? "left") === "left"
        ? "right"
        : "left";
      if (instrument.sound !== "none" && !sides.includes(sounding))
        refuse({
          kind: "parameter", axis: "sides", value: sides,
          reason: "the instrument needs a separate sounding hand",
          fix: "enable the sounding hand or ask for fretting only",
        });
      instrument.strings.forEach(({ site, pitch }, index): void => {
        midi(`instrument.strings[${index}].pitch`, pitch);
        const string: IAutoMovieAffordance | undefined = prop.prop.affordances?.find(
          (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
        );
        if (string?.length === undefined || !(string.length > 0))
          missing(instrument.prop, site, "a string needs an affordance with its open length");
      });
    }
    const hands: readonly AutoMovieHumanSide[] = SIDES.filter(
      (side: AutoMovieHumanSide): boolean => sides.includes(side),
    );
    const fingers: Record<AutoMovieHumanSide, readonly Surface[]> = {
      left: instrumentDigits(context, "left"),
      right: instrumentDigits(context, "right"),
    };
    const approach = prepareApproach(context, prop);
    const timing: readonly prepareHumanHandVoiceTiming.IHumanVoiceTiming[] = prepareHumanHandVoiceTiming.prepare(
      instrument,
      notes,
    );
    const order: number[] = [...timing.keys()];
    if (timing.some(({ at, contact }): boolean => at !== contact))
      order.sort((a: number, b: number): number => timing[a]!.contact - timing[b]!.contact);
    let frontier: readonly IState[] = [
      { active: [], span: 0, motion: 0, approach: 0 },
    ];
    let release: number = 0;
    for (const [position, index] of order.entries()) {
      const note: Note = notes[index]!;
      const clock: prepareHumanHandVoiceTiming.IHumanVoiceTiming = timing[index]!;
      const path: string = `notes[${index}]`;
      midi(`${path}.pitch`, note.pitch);
      release = Math.max(release, clock.clear);
      const choices: readonly IAssignment[] = assignments(
        instrument,
        prop,
        note,
        index,
        clock,
        hands,
        fingers,
        piano,
      );
      const onsetComplete: boolean = timing[order[position + 1]!]?.contact !== clock.contact;
      const approaches: number[] = choices.map((choice: IAssignment): number =>
        choice.finger === 0 ? 0 : approach(choice.site, choice.side),
      );
      const next = new Map<string, IState>();
      for (const state of frontier) {
        const active: readonly IAssignment[] = state.active.filter(
          (item: IAssignment): boolean => item.release > clock.contact,
        );
        for (const [candidateIndex, choice] of choices.entries()) {
          if (!state.active.every((item: IAssignment): boolean =>
            item.release < clock.contact ||
            (item.release === clock.contact
              ? joins(instrument, item, choice)
              : compatible(instrument, item, choice)),
          )) continue;
          const held: readonly IAssignment[] = [...active, choice];
          const candidate: IState = {
            active: held,
            previous: state,
            choice,
            span: state.span + (onsetComplete ? fretSpan(held) : 0),
            motion: state.motion + transition(instrument, state.choice, choice),
            approach: state.approach + approaches[candidateIndex]!,
          };
          const key: string = held.map(
            (item: IAssignment): string => `${item.index}:${item.side}:${item.digit}:${item.site}`,
          ).join("|");
          const existing: IState | undefined = next.get(key);
          if (existing === undefined || cheaper(candidate, existing)) next.set(key, candidate);
        }
      }
      if (next.size === 0) refuse({
        kind: "reach", axis: path, value: note.pitch,
        reason: "the note has no available site and digit within the simultaneous fingering",
        fix: "change the assignment, shorten overlapping notes or divide the chord between hands",
      });
      frontier = [...next.values()];
    }
    const voiced: Voiced[] = [];
    let best: IState = frontier.reduce((a: IState, b: IState): IState =>
      cheaper(b, a) ? b : a,
    );
    while (best.choice !== undefined) {
      const { index, side, digit, site, fret }: IAssignment = best.choice;
      voiced[index] = { side, site, ...(digit === undefined ? {} : { digit }), ...(fret === undefined ? {} : { fret }) };
      best = best.previous!;
    }
    return {
      prop,
      first: timing[order[0]!]!.contact,
      release,
      timing,
      result: {
        success: true,
        notes: voiced,
        duration: release - notes[0]!.time,
        end: release,
      },
    };
  }
  export function instrumentDigits(context: IAutoMovieMotionHumanActionContext, side: AutoMovieHumanSide): Surface[] {
    return TIPS.filter((tip: Surface): boolean =>
      readHumanDigitBones(side, digitName(tip)).every(
        (bone: AutoMovieHumanoidBone): boolean =>
          context.body.topology.reachableBones.includes(bone),
      ),
    );
  }
  export function digitName(surface: Surface): string {
    return surface[0]!.toUpperCase() + surface.slice(1, -3);
  }

  type Note = IAutoMovieMotionHumanHand.IVoiceNote;

  type Instrument = IAutoMovieMotionHumanHand.IVoiceInstrument;

  type Surface = IAutoMovieMotionHumanHand.DigitSurface;

  type Voiced = IAutoMovieMotionHumanHandVoicedNote;

  interface IState {
    active: readonly IAssignment[];
    previous?: IState;
    choice?: IAssignment;
    span: number;
    motion: number;
    approach: number;
  }

  interface IAssignment extends Voiced {
    index: number;
    pitch: number;
    finger: number;
    at: number;
    release: number;
  }

  function instrumentProp(context: IAutoMovieMotionHumanActionContext, subject: string): IAutoMovieMotionHumanPropReader {
    try {
      return context.prop(subject);
    } catch {
      return missing(
        subject,
        subject,
        "the score cannot find its instrument prop",
      );
    }
  }

  /** Recognize the stock upright's keybed and independent damper articulation. */
  function isUprightPiano({ prop }: IAutoMovieMotionHumanPropReader): boolean {
    const affordances: readonly IAutoMovieAffordance[] | undefined = prop.affordances;
    return affordances?.some(({ id, kind }): boolean => id === "keybed" && kind === "surface") === true &&
      affordances.some(({ id, rides }): boolean => id === "damperPedal" && rides === "damperPedalHinge");
  }

  function assignments(
    instrument: Instrument,
    { prop }: IAutoMovieMotionHumanPropReader,
    note: Note,
    index: number,
    timing: prepareHumanHandVoiceTiming.IHumanVoiceTiming,
    sides: readonly AutoMovieHumanSide[],
    fingers: Readonly<Record<AutoMovieHumanSide, readonly Surface[]>>,
    piano: boolean,
  ): IAssignment[] {
    const stop: AutoMovieHumanSide = instrument.type === "fretted"
      ? (instrument.stop ?? "left")
      : "left";
    const eligible: readonly AutoMovieHumanSide[] = instrument.type === "fretted"
      ? sides.filter((side: AutoMovieHumanSide): boolean => side === stop)
      : sides;
    if (note.side !== undefined && !eligible.includes(note.side)) refuse({
      kind: "parameter", axis: `notes[${index}].side`, value: note.side,
      reason: "the score does not assign this hand to the note's instrument surface",
      fix: "enable the playing hand or choose an assigned hand",
    });
    const hand: readonly AutoMovieHumanSide[] = note.side === undefined
      ? eligible
      : [note.side];
    // The stock upright labels its buttons key1..key88 from A0
    // (AutoMovie 326d7b44d1f28a1a4a0b26b2ca7b78c78217692c, AutoMovieArchetypeUprightPiano).
    if (piano) AutoMovieMotionHumanRefusal.Bound.within(`notes[${index}].pitch`, note.pitch, 21, 108);
    if (instrument.type === "fretted" && timing.site !== undefined &&
        !instrument.strings.some(({ site }): boolean => site === timing.site))
      refuse({
        kind: "parameter", axis: `notes[${index}].fretTiming.site`, value: timing.site,
        reason: "the selected string is outside the declared tuning",
        fix: "name one of the instrument's declared strings",
      });
    const spots: readonly ISpot[] = instrument.type === "fretted"
      ? instrument.strings.map(({ site, pitch }): ISpot => ({ site, fret: note.pitch - pitch }))
        .filter(({ site, fret }: ISpot): boolean =>
          (timing.site === undefined || site === timing.site) && fret! >= 0 && fret! <= instrument.frets)
      : [{ site: `${instrument.type === "keys" ? "key" : "string"}${piano ? note.pitch - 20 : note.pitch}` }];
    if (spots.length === 0) refuse({
      kind: "parameter", axis: `notes[${index}].pitch`, value: note.pitch,
      reason: "the pitch lies outside every string's fretted range",
      fix: "choose a pitch within the declared tuning and fret count",
    });
    for (const { site } of spots)
      if (prop.points[site] === undefined && !prop.affordances?.some((item: IAutoMovieAffordance): boolean => item.id === site))
        missing(instrument.prop, site, "the instrument lacks a named playing site");
    return spots.flatMap(({ site, fret }: ISpot): IAssignment[] =>
      hand.flatMap((side: AutoMovieHumanSide): IAssignment[] => {
        const base: Omit<IAssignment, "finger"> = {
          index, side, site, pitch: note.pitch, at: timing.contact, release: timing.clear,
          ...(fret === undefined ? {} : { fret }),
        };
        if (fret === 0) return note.digit === undefined ? [{ ...base, finger: 0 }] : [];
        const digits: readonly Surface[] = note.digit === undefined
          ? fingers[side].filter((digit: Surface): boolean =>
              instrument.type !== "fretted" || digit !== "thumbTip",
            )
          : fingers[side].includes(tipOf(note.digit)) ? [note.digit] : [];
        return digits.map((digit: Surface): IAssignment => ({
          ...base, digit, finger: TIPS.indexOf(tipOf(digit)) + 1,
        }));
      }),
    );
  }

  function compatible(instrument: Instrument, a: IAssignment, b: IAssignment): boolean {
    if (a.site === b.site) return false;
    if (a.side !== b.side || a.finger === 0 || b.finger === 0) return true;
    if (instrument.type === "strings") return a.at !== b.at || a.finger !== b.finger;
    if (a.finger === b.finger) return false;
    if (instrument.type === "keys") {
      const interval: number = (a.side === "left" ? -1 : 1) * (b.pitch - a.pitch);
      return Math.sign(interval) === Math.sign(b.finger - a.finger) &&
        HumanFingering.spans(a.finger, b.finger, interval) < Infinity;
    }
    return instrument.type !== "fretted" ||
      Math.sign(b.fret! - a.fret!) * Math.sign(b.finger - a.finger) >= 0;
  }

  /** A reassigned held digit needs time to move and a key needs time to rise. */
  function joins(instrument: Instrument, a: IAssignment, b: IAssignment): boolean {
    if (instrument.type === "strings") return true;
    if (a.site === b.site) return a.finger === 0 && b.finger === 0;
    return a.side !== b.side || a.finger !== b.finger || a.finger === 0;
  }

  function fretSpan(assigned: readonly IAssignment[]): number {
    const frets: number[] = assigned.flatMap(
      ({ fret }: IAssignment): number[] =>
        fret === undefined || fret === 0 ? [] : [fret],
    );
    return frets.length < 2 ? 0 : Math.max(...frets) - Math.min(...frets);
  }

  function transition(instrument: Instrument, previous: IAssignment | undefined, next: IAssignment): number {
    if (previous === undefined) return next.fret ?? 0;
    if (instrument.type === "fretted")
      return previous.fret === 0 || next.fret === 0 ? 0 : Math.abs(previous.fret! - next.fret!);
    if (instrument.type === "keys" && previous.side === next.side && previous.finger !== next.finger) {
      const interval: number = (next.side === "left" ? -1 : 1) * (next.pitch - previous.pitch);
      const score: number = HumanFingering.spans(
        previous.finger,
        next.finger,
        interval,
      );
      if (score < Infinity) return score;
    }
    return Math.abs(previous.pitch - next.pitch);
  }

  function cheaper(a: IState, b: IState): boolean {
    return a.span < b.span || (a.span === b.span &&
      (a.motion < b.motion || (a.motion === b.motion && a.approach < b.approach)));
  }

  /** Read the entry approach only as a final tie cost for otherwise equal voicings. */
  function prepareApproach(
    context: IAutoMovieMotionHumanActionContext,
    reader: IAutoMovieMotionHumanPropReader,
  ): (site: string, side: AutoMovieHumanSide) => number {
    const pose: IAutoMovieResolvedBones = preparePoseBones(context.body, ["leftHand", "rightHand"])(
      context.entry.pose,
    );
    const toWorld = AutoMovieEngineRigidTransform.preparePoint(
      reader.frame(context.offset),
    );
    const affordances = new Map(
      reader.prop.affordances?.map(
        (item: IAutoMovieAffordance): [string, IAutoMovieVector3] => [
          item.id,
          item.frame.translation,
        ],
      ),
    );
    const placed = new Map<string, IEntryApproach>();
    return (site: string, side: AutoMovieHumanSide): number => {
      let target: IEntryApproach | undefined = placed.get(site);
      if (target === undefined) {
        target = {
          point: toWorld(affordances.get(site) ?? reader.prop.points[site]!.point),
          hands: {},
        };
        placed.set(site, target);
      }
      const cached: number | undefined = target.hands[side];
      if (cached !== undefined) return cached;
      const wrist: IAutoMovieVector3 | undefined = pose[AutoMovieEngineBoneIndex[`${side}Hand`]]?.worldPosition;
      const distance: number = wrist === undefined
        ? Infinity
        : AutoMovieEngineVector3.distance(wrist, target.point);
      target.hands[side] = distance;
      return distance;
    };
  }

  interface IEntryApproach {
    point: IAutoMovieVector3;
    hands: Partial<Record<AutoMovieHumanSide, number>>;
  }

  function tipOf(surface: Surface): Surface {
    return `${surface.slice(0, -3)}Tip` as Surface;
  }

  function midi(axis: string, value: number): void {
    AutoMovieMotionHumanRefusal.Bound.integer(axis, value, 0);
    AutoMovieMotionHumanRefusal.Bound.within(axis, value, 0, 127);
  }

  function missing(prop: string, site: string, reason: string): never {
    return refuse({
      kind: "affordance",
      axis: "instrument.prop",
      value: site,
      reason: `${prop}: ${reason}`,
      fix: `supply the instrument site "${site}"`,
    });
  }

  function refuse(props: IAutoMovieMotionHumanRefusal.IProps): never {
    throw new AutoMovieMotionHumanRefusal(props);
  }

  interface ISpot {
    site: string;
    fret?: number;
  }

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
  const TIPS: readonly Surface[] = [
    "thumbTip",
    "indexTip",
    "middleTip",
    "ringTip",
    "littleTip",
  ];
}
