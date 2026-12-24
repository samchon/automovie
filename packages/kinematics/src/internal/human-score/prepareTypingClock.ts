import {
  AutoMovieGeometryCounterRandomOperations as CounterRandom,
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieProficiency,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { proficiencyShare } from "../human-selection/proficiencyShare";
import { motionFailure } from "../motion/motionFailure";
import type { IScoreClock } from "./IScoreClock";

// Feit, Weir and Oulasvirta, CHI 2016. The columns and speed range
// follow AutoMovie c86e551ac2^, hand and device-touch/type-text-timing.
const columns = [
  ["left", "littleTip", "`1qaz"],
  ["left", "ringTip", "2wsx"],
  ["left", "middleTip", "3edc"],
  ["left", "indexTip", "4rfv5tgb"],
  ["right", "indexTip", "6yhn7ujm"],
  ["right", "middleTip", "8ik,"],
  ["right", "ringTip", "9ol."],
  ["right", "littleTip", "0p;/-['=]\\"],
  ["right", "thumbTip", " "],
] as const;

const keyColumns: ReadonlyMap<string, readonly [IScoreClock.IContact["side"], IScoreClock.IContact["digit"]]> =
  new Map(
    columns.flatMap(([side, digit, keys]) =>
      [...keys].map((key) => [key, [side, digit] as const]),
    ),
  );

// Sarlegna, Przybyla and Sainburg (2009), table 1: peak minimum-jerk stroke
// speed 1.5 m/s, matching AutoMovie c86e551ac2^ preparePressSitesSchedule.
const secondsPerMetre = Sampling.prepareMinimumJerk().rate(0.5) / 1.5;
export function prepareTypingClock(
  props: Extract<IHumanAction.Part, { type: "typing" | "pressSites" }>["props"],
  profile: Context.IData<IAutoMovieProficiency> | undefined,
  seed: string | undefined,
  windowStart?: number,
  reachMetres?: number,
): IAutoMovieResult<IScoreClock, Registry.IRelative<string>, null> {
  const text = "text" in props ? props.text : undefined;
  const pause = "text" in props ? props.pauseAfter : undefined;
  const first = "contacts" in props ? props.contacts[0]?.target : undefined;
  const keyboard = "text" in props
    ? props.keyboard
    : first && "type" in first && first.type === "site"
      ? first.entity
      : undefined;
  if (
    text === "" ||
    !keyboard ||
    (windowStart === undefined &&
    props.start !== "start")
  )
    return motionFailure("motion.typing", "parameter", text ?? null, "a row of sites on one instrument",
      "A typing passage requires a keyboard, a starting instant and at least one key.");
  if (
    pause &&
    (!Number.isSafeInteger(pause.key) ||
    pause.key <= 0 ||
    pause.key >= text!.length ||
    pause.duration < 0)
  )
    return motionFailure("motion.typing", "parameter", pause.key, "a nonnegative pause between characters",
      "The pause must follow a key other than the last one.", ["pauseAfter"]);
  if (!profile || seed === undefined)
    return motionFailure("motion.typing", "reference", keyboard, "a seeded typing proficiency",
      "The typing interval depends on the performer's skill and seed.");
  const start = windowStart ?? 0;
  if (start < 0)
    return motionFailure("motion.typing", "timing", start, "a nonnegative starting instant",
      "The typing start instant is outside the action.");
  const speed = proficiencyShare(profile, "speed"), timing = proficiencyShare(profile, "timing");
  const mean = 12 / 34 + (12 / 79 - 12 / 34) * speed;
  // The prior prepareJitter law uses a log-normal interval with the
  // sum of independent motor and proportional timing variances.
  const cv = 0.07 - 0.045 * timing, motor = (0.025 - 0.015 * timing) / mean;
  const variance = Math.log1p(motor * motor + cv * cv);
  const scale = Math.sqrt(variance), location = Math.log(mean) - variance / 2;
  const random = Random.createRandom(Random.deriveSeed(seed, "typing"));
  // McIntosh, Mon-Williams and Tresilian (2018), table 1 (same law as
  // measurePhase.ts aimed transport). The shortest fitted reach is 170 mm.
  const amplitude = Math.max(170, (reachMetres ?? 0) * 1000);
  const transport = (-306.07 + 297.27 * Math.log10(amplitude)) / 1000;
  const strokes: Pick<IScoreClock.IContact, "index" | "side" | "digit" | "site" | "down" | "travel">[] = [];
  let cursor = start + transport;
  const sequence = "text" in props ? props.text : props.contacts;
  let index = 0;
  for (const item of sequence) {
    let side: IScoreClock.IContact["side"];
    let digit: IScoreClock.IContact["digit"];
    let site: string;
    let travel: number;
    if (typeof item === "string") {
      site = item;
      const finger = keyColumns.get(site);
      if (!finger) return motionFailure("motion.typing", "parameter", site, "a lowercase QWERTY key",
        "The keyboard has no such key.", ["text", index]);
      const hands = "text" in props ? props.hands : undefined;
      side = hands && hands !== "both" ? hands : finger[0];
      digit = side === finger[0] ? finger[1] : "indexTip";
      travel = keyTravel;
    } else {
      const hand = item.side ?? ("contacts" in props ? props.side : undefined);
      const target = item.target;
      if (!hand || !item.digit || !("type" in
        target) || target.type !== "site" ||
          target.entity !== keyboard || target.along || item.time !== undefined || item.drive ||
          item.touch !== undefined || item.rest !== undefined || item.hold !== undefined)
        return motionFailure("motion.hand", "service", index, "paced sites with assigned fingers",
          "The row requires a different contact assignment or a timed stroke.", ["contacts", index]);
      side = hand;
      digit = item.digit;
      site = target.site;
      travel = item.travel ?? keyTravel;
      if (travel < 0 || (item.after ?? 0) < 0)
        return motionFailure("motion.hand", "parameter", index, "nonnegative travel and delay",
          "A site has invalid stroke parameters.", ["contacts", index]);
      cursor += item.after ?? 0;
    }
    if (!index) cursor += travel * secondsPerMetre;
    if (index > 0) {
      const [draw] = CounterRandom.drawNormal(
        random.float(2 * index),
        random.float(2 * index + 1),
      );
      const span = Math.exp(location + scale * draw);
      const extra = pause?.key === index ? pause.duration : 0;
      const next = cursor + span + extra;
      // Reject binary64 overflow from Math.exp(location + scale * draw) or cursor addition.
      if (next <= cursor || next === Infinity)
        return motionFailure("motion.typing", "timing", span, "a forward key stroke",
          "The typing interval is not representable.", ["text", index]);
      cursor = next;
    }
    strokes.push({ index, side, digit, site, down: cursor, travel });
    ++index;
  }
  const contacts: IScoreClock.IContact[] = [];
  const anchors: Record<string, number> = {};
  const events: { name: string; filmSecond: number }[] = [];
  let seconds = start;
  for (let i = 0; i < strokes.length; ++i) {
    const { index, side, digit, site, down, travel } = strokes[i]!;
    const descent = travel * secondsPerMetre;
    const touch = down - descent;
    let nextSameSide: typeof strokes[number] | undefined;
    for (let j = i + 1; j < strokes.length; ++j) {
      const candidate = strokes[j]!;
      if (candidate.side === side) {
        nextSameSide = candidate;
        break;
      }
    }
    const maxLift = nextSameSide
      ? Math.min(
          nextSameSide.down - 2.5 * descent,
          down + (nextSameSide.down - down) * 0.4,
        )
      : Infinity;
    const lift = Math.max(down, Math.min(down + pressHold, maxLift));
    const rest = lift + descent;
    // Reject non-increasing stroke instants or binary64 overflow in lift + descent.
    if (touch < start || (travel ? touch >= down || lift >= rest : touch !== down || lift !== rest) ||
        down > lift || rest === Infinity)
      return motionFailure("motion.typing", "timing", down, "ordered key depression and release",
        "The typing key stroke cannot fit its depression and return.", ["text", index]);
    contacts.push({
      index,
      side,
      digit,
      site,
      travel,
      touch,
      down,
      lift,
      rest,
    });
    const name = "press" + (index + 1);
    anchors[name] = down;
    events.push({ name, filmSecond: down });
    seconds = Math.max(seconds, rest);
  }
  const returnEnd = seconds + transport;
  return {
    success: true,
    value: {
      start,
      returnEnd,
      contacts,
      anchors,
      events,
      seconds: returnEnd,
      prop: keyboard,
    },
  };
}
// Dhakal, Feit, Kristensson and Oulasvirta (2018), CHI, table 3: mean keypress
// hold duration 116.25 ms.
const pressHold = 0.11625;

// Desktop keyboards publish fixed cap surfaces; typing measures the tip at
// depression, 4 mm below the cap.
const keyTravel = 0.004;
