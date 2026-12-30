import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { carryHumanForm } from "./carryHumanForm";
import { coupleHumanTrunkTapes } from "./coupleHumanTrunkTapes";
import { findHumanNeckSide } from "./findHumanNeckSide";
import type { layHumanNeckBase } from "./layHumanNeckBase";
import { measureHumanTapeChange } from "./measureHumanTapeChange";
import { placeHumanHeight } from "./placeHumanHeight";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Take the bust of a trunk's form towards the level at which the tape from the side neck point over
 * the skin to the bust point has the person's length.
 *
 * The bust point stands half the person's bust point width beside the median: on a woman at the
 * level of her breasts and on a man at that of his chest. On its way the chest keeps its depth from the back, whose
 * curve stays, and the skin between it and the notch of the breastbone stretches or shortens with the way. The skin
 * that is fitted there differs a little, so the caller lays the next form and reads its tape in turn.
 *
 * @param form Trunk before `layHumanNeckBase` has laid its neck.
 * @param way Points between which the places of the trunk are counted, in millimetres.
 * @param laid The same trunk with its neck laid, and its skin.
 * @param before The bust as it was read at other places, in order. The skin that is fitted anew changes the tape by up to twice as much
 *   as the moved one, so from the second reading on they tell how far to go.
 * @returns `undefined` for a trunk or a person without such a tape.
 */
export function layHumanBust(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], laid: { readonly form: IHumanLimbForm; readonly tube: IHumanLimbTube },
  body: Pick<IAutoMovieHumanBodyMeasures, "sex" | "sideNeckPointHeight">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sideNeckToBustPoint" | "bustPointWidth">>,
  before: readonly Pick<IBust, "place" | "drawn">[] = [], missing?: HumanGirthMiss["missing"],
  coupling?: {
    readonly block: layHumanNeckBase.IBlock;
    readonly previous: coupleHumanTrunkTapes.IReading | undefined;
    readonly radius: number;
  },
): IBust | undefined {
  const asked = body.sideNeckToBustPoint;
  if (asked === undefined) return undefined;
  const { sex, bustPointWidth, sideNeckPointHeight } = body;
  const { stations, breast } = form;
  const [waist, chest, notch]: (number | undefined)[] = [
    stations.find(({ section }) => section === "waist"), stations.find((
      { section },
    ) => section === "chest"), stations.find((
      { level },
    ) => level === "suprasternale"),
  ].map((station) => station?.place);
  const low: number | undefined = laid.form.stations.find(
    ({ level }) => level === "suprasternale",
  )?.place;
  const { reach, at, frame }: IHumanLimbTube = laid.tube;
  const absent = (reason: string): undefined => {
    missing?.(
      "sideNeckToBustPoint",
      breast?.place ?? chest ?? reach.root,
      asked,
      reason,
    );
    return undefined;
  };
  if (bustPointWidth === undefined || !breast || waist === undefined || chest === undefined || notch === undefined
    || low === undefined || reach.tip === undefined) return absent("The width or a required trunk station is missing.");
  const from: number = sex === "female" ? breast.place : chest;
  // Illinois reads both ends before accepting even the first one.
  // Otherwise the accepted sample is the most recent interior probe.
  let first: AutoMovieVector3Tuple | undefined;
  let latest: AutoMovieVector3Tuple | undefined;
  let angle: number = -1;
  const turn: number | null = AutoMovieGeometryIllinois.root(
    (one) => {
      angle = one;
      latest = at(from, one);
      if (one === 0) first = latest;
      return latest[0] - bustPointWidth / 2;
    },
    0,
    90,
    LEVEL,
    ROUNDS,
  );
  if (turn === null)
    return absent(`The chest does not meet half the stated width of ${bustPointWidth} mm.`);
  const sampled = turn === 0 ? first : Object.is(turn, angle) ? latest : undefined;
  const apex: AutoMovieVector3Tuple = sampled ?? at(from, turn);
  if (Math.abs(apex[0] - bustPointWidth / 2) > LEVEL)
    return absent(`The chest reached x=${apex[0]} mm for width ${bustPointWidth} mm.`);
  const side = findHumanNeckSide.locate(at, {
    sideNeck: sideNeckPointHeight,
    low,
    high: reach.tip,
  });
  if (!side) return absent(`No side neck point at ${sideNeckPointHeight} mm.`);
  const neck = side.point;
  const [across, down, ahead]: AutoMovieVector3Tuple = V.sub(apex, neck);
  // The whole base of the breast lies between the waist and the notch.
  const [lowest, highest]: [number, number] = [
    waist + breast.fold,
    notch - breast.upper,
  ];
  if (down >= 0)
    return absent(`The bust point is ${down} mm at or above the side neck point.`);
  if (lowest >= highest)
    return absent(`No room between places ${lowest} and ${highest}.`);
  if (across === 0 && ahead === 0)
    return absent("The two points give no upright tape plane.");

  // The tape lies in the upright plane through both points, measured in millimetres perpendicular to that plane.
  const planeSpan: number = Math.sqrt(across * across + ahead * ahead);
  const off = ([x, , z]: AutoMovieVector3Tuple): number =>
    ((x - neck[0]) * ahead - (z - neck[2]) * across) / planeSpan;
  const skin: AutoMovieVector3Tuple[] = [apex];
  const contacts: [number, number][] | undefined = coupling ? [] : undefined;
  let prevTurn: number = turn;
  let prevStep: number = 0;
  for (let i: number = 1; i <= SECTIONS; ++i) {
    // A section leans, so the skin before the side neck point lies on a higher one.
    const place: number = from + (reach.tip - from) * i / SECTIONS;
    let lastTurn: number = -1;
    let lastPoint: AutoMovieVector3Tuple = apex;
    const sample = (one: number): number => {
      lastTurn = one;
      lastPoint = at(place, one);
      return off(lastPoint);
    };
    const guess: number = Math.max(0, Math.min(90, prevTurn + prevStep));
    const atGuess: number = sample(guess);
    let met: number | null;
    if (Math.abs(atGuess) <= LEVEL) {
      met = guess;
    } else if (lastPoint[1] >= neck[1] && place > side.place && at(place, 90)[1] >= neck[1]) {
      break;
    } else {
      met = AutoMovieGeometryIllinois.root(sample, Math.max(0, guess - NEAR), Math.min(90, guess + NEAR), LEVEL, ROUNDS)
        ?? AutoMovieGeometryIllinois.root(sample, 0, 90, LEVEL, ROUNDS);
    }
    if (met === null) continue;
    prevStep = met - prevTurn;
    prevTurn = met;
    const point: AutoMovieVector3Tuple = Object.is(met, lastTurn) ? lastPoint : at(place, met);
    if (point[1] < neck[1] && point[1] > apex[1]) {
      skin.push(point);
      contacts?.push([place, met]);
    }
  }
  const length = (point: (i: number) => AutoMovieVector3Tuple): number => {
    const [side, deep, fore] = point(0);
    const out: number = Math.sqrt(side * side + fore * fore);
    // The tape spans the hollows behind its straight way.
    const points: [number, number][] = [[0, 0], [out, deep]];
    for (let i = 1; i < skin.length; ++i) {
      const [x, y, z] = point(i);
      if (y >= 0 || y <= deep) continue;
      const along = (x * side + z * fore) / out;
      if (along * deep < out * y) points.push([along, y]);
    }
    return tapeHumanPoints(points) - Math.sqrt(out * out + deep * deep);
  };
  const drawn = length((i) => V.sub(skin[i]!, neck));
  if (Math.abs(drawn - asked) <= TAPE)
    return { place: from, drawn, turn, side, next: null };
  // What lies below the waist stays, and the notch lies on the person already.
  const move = (bust: number | null, proposal?: readonly [number, number]): IBust => ({
    place: from,
    drawn,
    turn,
    side,
    ...(proposal && { proposal }),
    next: bust === null || Math.abs(bust - from) < STILL
      ? null
      : carryHumanForm(form, [0, waist, from, notch], [0, waist, bust, notch]),
  });
  // The higher the bust, the shorter its tape. Between the nearest place whose tape is too long and the nearest one whose tape
  // is too short the person's own lies, and a step past either of them would lose it.
  type Reading = Pick<IBust, "place" | "drawn">;
  let long: Reading | undefined;
  let short: Reading | undefined;
  for (let i = 0; i <= before.length; ++i) {
    const one = before[i] ?? { place: from, drawn };
    if (one.drawn > asked && (!long || one.place > long.place)) long = one;
    if (one.drawn < asked && (!short || one.place < short.place)) short = one;
  }
  const rate = contacts && pathEndpointRates(skin, contacts, neck, at);
  if (coupling?.previous && rate) {
    const margin = long && short && long.place < short.place ? 0.1 * (short.place - long.place) : 0;
    const low = Math.max(lowest, long ? long.place + margin : lowest);
    const high = Math.min(highest, short ? short.place - margin : highest);
    const fit = coupleHumanTrunkTapes(
      { block: coupling.block, place: from, path: drawn - asked },
      coupling.previous, rate, [low, high], coupling.radius,
    );
    if (fit && Math.abs(fit.level - from) >= STILL) return move(fit.level, fit.neck);
  }
  if (long && short && long.place < short.place) {
    // An end that stays while the other one creeps would stop the search, so each step leaves a tenth of the way on both sides.
    const share: number = Math.max(0.1, Math.min(0.9, (long.drawn - asked) / (long.drawn - short.drawn)));
    return move(Math.max(lowest, Math.min(highest, long.place + share * (short.place - long.place))));
  }
  const earlier: Pick<IBust, "place" | "drawn"> | undefined = before.at(-1);
  if (earlier && (drawn - earlier.drawn) * (from - earlier.place) < 0)
    return move(Math.max(lowest, Math.min(highest, from + (asked - drawn) * (from - earlier.place) / (drawn - earlier.drawn))));
  // Only the first prediction slides the chest up and down the back.
  const back = Array.from({ length: SECTIONS + 1 }, (_, i) => at(waist + (reach.tip! - waist) * i / SECTIONS, -90));
  const backAt = (height: number, changes?: number[]): number => {
    const next = back.findIndex(([, y]) => y > height);
    if (next < 1) {
      changes?.push(0);
      return back.at(next)![2];
    }
    const [[, y, z], [, up, on]] = [back[next - 1]!, back[next]!];
    changes?.push((on - z) / (up - y));
    return z + (on - z) * (height - y) / (up - y);
  };
  const top = at(low, 90)[1];
  const slopes: number[] = [];
  const original = skin.map(([, y]) => {
    if (y < top) return backAt(y, slopes);
    slopes.push(0);
    return 0;
  });
  const tape = (rise: number): number => rise === 0 ? drawn : length((i) => {
    const [x, y, z] = skin[i]!;
    if (y >= top) return V.sub(skin[i]!, neck);
    const up = y + rise * (top - y) / (top - apex[1]);
    return V.sub([x, up, z + backAt(up) - original[i]!], neck);
  });
  const height: number = frame(from).origin[1];
  const riseTo = (place: number): number => frame(place).origin[1] - height;
  const [least, most]: [number, number] = [riseTo(lowest), riseTo(highest)];
  if (coupling && !before.length && rate && top > apex[1]) {
    // Differentiate the same piecewise linear back and the chord
    // removed from the perimeter. Both the projected line of the
    // tape and its lower endpoint move with the apex.
    const fore = slopes[0]!;
    const horizontal = ahead * fore / planeSpan;
    const moving: [number, number, number, number][] = [[0, 0, 0, 0], [planeSpan, down, horizontal, 1]];
    for (let i = 1; i < skin.length; ++i) {
      const [x, y, z] = V.sub(skin[i]!, neck);
      const along = (x * across + z * ahead) / planeSpan;
      if (along * down >= planeSpan * y) continue;
      const dy = Math.max(0, (top - skin[i]![1]) / (top - apex[1]));
      const dx = (z * fore + ahead * dy * slopes[i]! - along * horizontal) / planeSpan;
      moving.push([along, y, dx, dy]);
    }
    const slide = measureHumanTapeChange(moving).slope -
      (planeSpan * horizontal + down) / Math.sqrt(planeSpan * planeSpan + down * down);
    const fit = coupleHumanTrunkTapes(
      { block: coupling.block, place: 0, path: drawn - asked }, { slide }, rate, [least, most], coupling.radius,
    );
    if (fit && Math.abs(tape(fit.level) - asked) <= TAPE / 10) {
      const place = placeHumanHeight(way, height + fit.level);
      if (place !== null) return move(place, fit.neck);
    }
  }
  let upper: number | undefined;
  const rise: number = AutoMovieGeometryIllinois.root((one) => {
    const value = tape(one);
    if (one === most) upper = value;
    return value - asked;
  }, least, most, TAPE / 10, ROUNDS) ?? (asked < (upper ?? tape(most)) ? most : least);
  return move(placeHumanHeight(way, height + rise));
}
/**
 * Move the side neck point outwards and forwards at fixed height,
 * with the measured apex held. Differentiate the vertical plane at
 * each skin crossing. Only the local section tangent requires a pair
 * of nearby samples. Grazing contacts retain the bracketed search.
 */
function pathEndpointRates(
  skin: readonly AutoMovieVector3Tuple[], contacts: readonly [number, number][],
  neck: AutoMovieVector3Tuple, at: IHumanLimbTube["at"],
): readonly [number, number] | undefined {
  const [side, deep, fore] = V.sub(skin[0]!, neck);
  const out = Math.sqrt(side * side + fore * fore);
  const lateral = -side / out, forward = -fore / out;
  const points: [number, number, number, number, number, number][] = [
    [0, 0, 0, 0, 0, 0], [out, deep, lateral, 0, forward, 0],
  ];
  for (let i = 1; i < skin.length; ++i) {
    const [x, y, z] = V.sub(skin[i]!, neck);
    const along = (x * side + z * fore) / out;
    if (along * deep >= out * y) continue;
    const [place, turn] = contacts[i - 1]!;
    const [dx, dy, dz] = V.sub(at(place, turn + 0.01), at(place, turn - 0.01));
    const normal = dx * fore - dz * side;
    if (!(Math.abs(normal) > 1e-10 * out)) return undefined;
    const u = (fore - z) / normal, v = (x - side) / normal;
    const tangent = dx * side + dz * fore;
    points.push([along, y,
      (tangent * u - side - x - along * lateral) / out, dy * u,
      (tangent * v - fore - z - along * forward) / out, dy * v,
    ]);
  }
  const { slope, second } = measureHumanTapeChange(points);
  const chord = out / Math.sqrt(out * out + deep * deep);
  return [slope - chord * lateral, second - chord * forward];
}

/** Sections from the bust point up over the side neck point on which the tape finds the skin. The collar bone is hardly broader than two steps. */
const SECTIONS: number = 48;
/** Derived from 0.1 mm skin accuracy: a tenth of it bounds each point on the upright tape plane. */
const LEVEL: number = 0.01;
/** Degrees to either side of the extrapolated angle tried first when tracing the upright tape plane. */
const NEAR: number = 12;
/** Matches `layHumanNeckBase`: a quarter millimetre is four times tighter than `layHumanTrunk`'s 1 mm bust budget. */
const TAPE: number = 0.25;
const ROUNDS: number = 30;

/** A bust that moves by less than this, in bones, stands. It is some thousandth of a millimetre. */
const STILL: number = 1e-5;

/** The bust of a laid trunk. */
interface IBust {
  /** Initial neck radius and half breadth for the same proposed chest level. */
  readonly proposal?: readonly [number, number];
  /** The two ends of the upright tape in the drawing's coordinates. */
  readonly turn: number;
  readonly side: { readonly place: number; readonly turn: number };
  /** Its place. */
  readonly place: number;
  /** Tape from the side neck point over the laid skin to the bust point, in millimetres. */
  readonly drawn: number;
  /** The form with its bust nearer to the person's tape. `null` where the tape is met already, or the bust can go no farther. */
  readonly next: IHumanLimbForm | null;
}
