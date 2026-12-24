import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IScoreClock } from "./IScoreClock";

const tips = [
  "indexTip",
  "middleTip",
  "ringTip",
  "littleTip",
  "thumbTip",
] as const;
// AutoMovie c86e551ac2^ preparePressSitesSchedule and trace.velocity,
// Sarlegna, Przybyla and Sainburg (2009), table 1. Scale the descent by
// actual key dip and the peak derivative of the minimum-jerk stroke.
const secondsPerMetre = Sampling.prepareMinimumJerk().rate(0.5) / 1.5;

export function prepareVoiceClock(
  props: Extract<IHumanAction.Part, { type: "voice" }>["props"],
  window?: { readonly start: number; readonly time: number; readonly end?: number; readonly duration: number },
): IAutoMovieResult<IScoreClock, Registry.IRelative<string>, null> {
  const { instrument, notes, sides } = props;
  const contacts: IScoreClock.IContact[] = [];
  const events: { name: string; filmSecond: number }[] = [];
  const anchors: Record<string, number> = {};
  const busy = new Map<string, number>();
  const strings = new Map<string, number>();
  const strums = new Map<number, NonNullable<typeof props.strums>[number]>();
  if (props.strums) {
    for (let i = 0; i < props.strums.length; ++i) {
      const row = props.strums[i]!;
      strums.set(row.time, row);
    }
  }
  if (!instrument.prop || !notes.length || (window === undefined &&
    props.start !== "start") || sides?.length === 0 ||
      (props.strums && (strums.size !== props.strums.length || instrument.type !== "fretted" ||
        instrument.sound !== "strum")))
    return motionFailure("motion.voice", "parameter", instrument.prop, "a passage on a named instrument",
      "Check the playing hands, start and strum declarations.");
  const windowStart = window?.start ?? 0;
  const origin = window?.time ?? 0;
  const windowEnd = window ? (window.end ?? window.duration) : Infinity;
  if (windowStart < 0 || origin < windowStart || windowEnd < windowStart ||
      (window !== undefined && windowEnd > window.duration))
    return motionFailure("motion.voice", "timing", origin, "ordered start, time and end instants",
      "The voice passage instants are outside the action or out of order.");
  let seconds = windowStart, previous = -Infinity;
  for (const [index, note] of notes.entries()) {
    const { pitch, time, duration, keyTiming, fretTiming } = note;
    const fail = (reason: string) => motionFailure(
      "motion.voice",
      "parameter",
      pitch,
      "a playable note in score order",
      reason,
      ["notes", index],
    );
    const onset = origin + time;
    const lift = onset + duration;
    // Reject arithmetic overflow in summed onset + duration.
    if (!Number.isInteger(pitch) || pitch < 0 || pitch > 127 || time < 0 || time < previous ||
        Math3.overflowsBinary64(lift) || (lift <= onset &&
          !(keyTiming &&
          duration === 0)) ||
        (keyTiming &&
          instrument.type !== "keys") || (fretTiming &&
          instrument.type !== "fretted"))
      return fail("The pitch, timing or instrument assignment is invalid.");
    previous = time;
    const side: AutoMovieHumanSide | undefined = note.side ??
      (instrument.type === "fretted" ? (instrument.stop ?? "left") : undefined);
    if (side && sides && !sides.includes(side))
      return fail("The selected hand cannot play this passage.");
    let sound = onset;
    function append(site: string, touch: number, down: number, up: number, rest: number,
      travel: number, fret?: number): boolean {
      // Reject arithmetic overflow in computed release rest time.
      if (touch < windowStart || touch > down || down > up || up > rest ||
          rest > windowEnd || Math3.overflowsBinary64(rest)) return false;
      const hands: readonly AutoMovieHumanSide[] = side
        ? [side]
        : (sides ?? ["right", "left"]);
      for (let h = 0; h < hands.length; ++h) {
        const hand = hands[h]!;
        let digit = note.digit;
        if (digit) {
          if ((busy.get(hand + digit) ?? -Infinity) >= touch) continue;
        } else {
          for (let d = 0; d < tips.length; ++d) {
            const candidate = tips[d]!;
            if ((busy.get(hand + candidate) ??
              -Infinity) < touch) {
              digit =
              candidate;
              break;
            }
          }
          if (!digit) continue;
        }
        busy.set(hand + digit, rest);
        contacts.push({
          index,
          side: hand,
          digit,
          site,
          touch,
          down,
          lift: up,
          rest,
          travel,
          fret,
          fretSite: fret && instrument.type === "fretted"
            ? instrument.fretPrefix + fret
            : undefined,
          drive: instrument.type === "keys",
        });
        seconds = Math.max(seconds, rest);
        return true;
      }
      return false;
    }
    if (instrument.type === "keys") {
      const key = pitch - (instrument.zero ?? 0);
      const site = instrument.prefix + key;
      const dip = instrument.travel;
      const touch = keyTiming
        ? origin + keyTiming.attack
        : onset - dip * secondsPerMetre;
      const rest = keyTiming
        ? origin + keyTiming.released
        : lift + dip * secondsPerMetre;
      if (!Number.isInteger(key) || key < 0 || dip <= 0 || touch >= onset || rest <= lift ||
          (strings.get(site) ??
            -Infinity) >= touch || !append(site, touch, onset, lift, rest, dip))
        return fail("The key must descend, sound and return before reuse.");
      strings.set(site, rest);
      anchors["attack" + (index + 1)] = touch;
      anchors["lift" + (index + 1)] = lift;
      anchors["rest" + (index + 1)] = rest;
    } else if (instrument.type === "strings") {
      if (!append(instrument.prefix + pitch, onset, onset, lift, lift, 0))
        return fail("No finger can sound this string.");
    } else {
      const stop = fretTiming ? origin + fretTiming.stop : onset;
      sound =
        fretTiming?.sound !== undefined ? origin + fretTiming.sound : onset;
      let string: (typeof instrument.strings)[number] | undefined;
      for (let s = 0; s < instrument.strings.length; ++s) {
        const item = instrument.strings[s]!;
        if ((!fretTiming?.site || fretTiming.site === item.site) &&
            item.pitch <= pitch && pitch <= item.pitch + instrument.frets && (strings.get(item.site) ??
              -Infinity) <= stop) {
          string = item;
          break;
        }
      }
      if (!string || stop < windowStart || stop > onset || onset > sound || sound >= lift || lift > windowEnd ||
          side !== (instrument.stop ??
            "left")) return fail("No available string matches the requested fret and hand.");
      strings.set(string.site, lift);
      if (
        pitch !== string.pitch &&
        !append(string.site, stop, stop, lift, lift, 0, pitch - string.pitch)
      )
        return fail("No stopping finger is available.");
      if (instrument.sound !== "none") {
        const other = side === "left" ? "right" : "left";
        const stroke = strums.get(time);
        const strumStart = stroke ? origin + stroke.start : undefined;
        const strumEnd = stroke ? origin + stroke.end : undefined;
        if ((sides &&
          !sides.includes(other)) || (stroke && (strumStart! < windowStart ||
            strumStart! >= sound || strumEnd! <= sound || strumEnd! > windowEnd)))
          return fail("The sounding hand needs a valid crossing inside the strum.");
        contacts.push({
          index,
          site: string.site,
          side: other,
          digit: "indexTip",
          touch: sound,
          down: sound,
          lift: sound,
          rest: sound,
          travel: 0,
          ...(stroke ? { strum: { start: strumStart!, end: strumEnd! } } : {}),
        });
        seconds = Math.max(seconds, strumEnd ?? sound);
      }
      seconds = Math.max(seconds, lift);
    }
    events.push({ name: "", filmSecond: sound });
  }
  events.sort((a, b) => a.filmSecond - b.filmSecond);
  for (const [index, event] of events.entries()) {
    event.name = "press" + (index + 1);
    anchors[event.name] = event.filmSecond;
  }
  return {
    success: true,
    value: {
      start: windowStart,
      returnEnd: window?.end,
      prop: instrument.prop,
      contacts,
      events,
      anchors,
      seconds,
    },
  };
}
