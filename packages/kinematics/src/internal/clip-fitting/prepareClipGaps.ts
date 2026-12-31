import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipPose } from "./IClipPose";
import type { IClipRow } from "./IClipRow";
import { followClipLeaders } from "./followClipLeaders";
import { prepareLedBounds } from "./prepareLedBounds";

/** How far links and sites are off, and by how much their attitudes. */
interface IClipMiss {
  /** Metres. */
  readonly distance: number;

  /** Radians. */
  readonly turn: number;
}

/** What joined cubics can miss between a sample and the next one to one side of it. */
interface IClipGap {
  /** Bound it by the lever arms of all joints. */
  readonly sum: () => IClipMiss;

  /** The pose whose miss counts for the inner control, or `null` where the rates do not differ, so that it is the joined pose itself. */
  readonly control: () => IClipPose | null;

  /**
   * Bound by how much the miss can exceed that of a placed pose.
   *
   * @param inner Whether it is that of `control`. Else it is the joined pose at the sample.
   */
  readonly beyond: (inner: boolean) => IClipMiss;
}

/** The numbers of the root's place, and the four of its attitude, in an `IClipRow`. */
const [PLACE, TURN]: readonly [readonly number[], readonly number[]] = [[0, 1, 2], [3, 4, 5, 6]];

/** Where the coordinates begin in an `IClipRow`. */
const VALUES: number = 7;

/**
 * Prepare to bound a joined movement against the recorded one between two samples.
 *
 * Both follow cubics of the numbers that are written, so the difference of these is a cubic too. It is the mean of its four
 * controls with weights that sum to 1. The two beside a sample are the difference there, and that with a third of the gap
 * times the difference of the rates. A bound that grows no slower than evenly with the difference therefore holds
 * all over the gap when it holds for the four controls, two of them from each sample.
 *
 * Links and attitudes are no cubics. The four numbers of the root are brought to unit length, a led coordinate follows its
 * law, and joints carry each other. Two bounds count for that:
 *
 * 1. `sum`: each number moves a link by at most its lever arm. The difference `c` of the four numbers turns the root
 *    by at most `2 asin(c / m)`, where `m` is the least length that they have. A led coordinate moves by the steepest slope of its law.
 * 2. `beyond`: the reference with one control added is a pose, and its miss is read. Elsewhere in the gap the same difference
 *    moves a link in another direction, as far as the rig has turned since the sample. With `t` for that turn, a joint that is off by `c` with
 *    the arm `r` adds at most `c r t`, and `c` times what slides behind it. The law of a led joint adds the change of its slope.
 *
 * @param led The followers of the rig, as `orderClipLeaders` lists them.
 * @param reach Greatest distance from the origin of each link to anything that it carries, in every recorded pose.
 */
export function prepareClipGaps(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  reach: Float64Array,
): (props: {
  /** The recorded sample. */
  readonly known: IClipRow;

  /** The joined cubics there. */
  readonly joined: IClipRow;

  /** Both at the next sample to this side. */
  readonly far: () => { readonly known: IClipRow; readonly joined: IClipRow };

  /** A third of the seconds to it, negative before the sample. */
  readonly step: number;
}) => IClipGap {
  const followers: ReadonlySet<number> = new Set(led.map(({ follower }) => follower));
  const isTurn: readonly boolean[] = rig.coordinates.map(({ unit }) => unit === "deg");
  return ({ known, joined, far, step }) => {
    const count: number = known.numbers.length;
    const rateOf = (row: IClipRow): Float64Array => (step < 0 ? row.arriving : row.leaving);
    /** A row that is reached from this sample is met from the other side. */
    const comingOf = (row: IClipRow): Float64Array => (step < 0 ? row.leaving : row.arriving);
    const sign: number = dotOf(known.numbers, joined.numbers) < 0 ? -1 : 1;
    const base: IPlaced = signed(known.numbers, rateOf(known), sign);
    const own: IPlaced = { numbers: joined.numbers, rates: rateOf(joined) };
    const outer: Float64Array = new Float64Array(count);
    const inner: Float64Array = new Float64Array(count);
    for (let i: number = 0; i < count; ++i) {
      if (followers.has(i - VALUES)) continue;
      outer[i] = own.numbers[i]! - base.numbers[i]!;
      inner[i] = outer[i]! + step * (own.rates[i]! - base.rates[i]!);
    }

    /** Both cubics over the gap: how far they go from the sample, and the least length of the four numbers. */
    let ways: IWays | undefined;
    const readWays = (): IWays => {
      if (ways !== undefined) return ways;
      const next = far();
      const there: IPlaced = signed(next.known.numbers, comingOf(next.known), dotOf(next.known.numbers, base.numbers) < 0 ? -1 : 1);
      const end: IPlaced = { numbers: next.joined.numbers, rates: comingOf(next.joined) };
      const controlsOf = (from: IPlaced, to: IPlaced): readonly Float64Array[] => [
        from.numbers,
        from.numbers.map((value, i) => value + step * from.rates[i]!),
        to.numbers.map((value, i) => value - step * to.rates[i]!),
        to.numbers,
      ];
      const reference: readonly Float64Array[] = controlsOf(base, there);
      const merged: readonly Float64Array[] = controlsOf(own, end);
      const changed: Float64Array = base.numbers.map((value, i) => value + inner[i]!);
      // The other sample has to take the same one of both signs, or its two controls belong to another curve.
      const least: number = dotOf(there.numbers, end.numbers) > 0
        ? Math.min(...[...reference, ...merged, changed].map((one) => dotOf(one, base.numbers)))
        : 0;
      ways = {
        least,
        reference: spreadOf(reference, base.numbers),
        merged: spreadOf(merged, own.numbers),
        off: Float64Array.from(outer, (value, i) =>
          Math.max(
            Math.abs(value),
            Math.abs(inner[i]!),
            Math.abs(merged[2]![i]! - reference[2]![i]!),
            Math.abs(merged[3]![i]! - reference[3]![i]!),
          )),
      };
      return ways;
    };

    /** Bounds of the led coordinates over the gap, with how far each lies from its law in the sample itself. */
    let laws: { readonly bounds: ReturnType<typeof prepareLedBounds>; readonly apart: Float64Array } | undefined;
    const readLaws = (): NonNullable<typeof laws> => {
      if (laws !== undefined) return laws;
      const { reference, merged } = readWays();
      const values: Float64Array = base.numbers.slice(VALUES);
      const stated: Float64Array = Float64Array.from(values);
      followClipLeaders(rig, led, values);
      laws = {
        bounds: prepareLedBounds(rig, led, values, values.map((_, c) => {
          const i: number = VALUES + c;
          return Math.max(reference.each[i]!, Math.abs(outer[i]!) + merged.each[i]!, Math.abs(inner[i]!));
        })),
        apart: values.map((value, c) => Math.abs(value - stated[c]!)),
      };
      return laws;
    };
    /** Greatest change of each coordinate by one control. */
    const sizesOf = (control: Float64Array): Float64Array => {
      const sizes: Float64Array = control.slice(VALUES).map(Math.abs);
      if (led.length === 0) return sizes;
      const { bounds, apart } = readLaws();
      return bounds.change(sizes).first.map((size, c) => size + apart[c]!);
    };
    /** Metres by which the joined movement can slide farther out than the recorded one. */
    const readSlides = (): number => {
      let slides: number = 0;
      for (const [c, { link }] of rig.coordinates.entries())
        if (link >= 0 && !isTurn[c])
          slides += followers.has(c) ? 2 * readLaws().bounds.radii[c]! : readWays().off[VALUES + c]!;
      return slides;
    };

    return {
      sum: () => {
        const slides: number = readSlides();
        let distance: number = 0;
        let turn: number = 0;
        for (const control of [outer, inner]) {
          const four: number = lengthOf(control, TURN);
          const about: number = four === 0 ? 0 : turnOf(four, readWays().least);
          let moved: number = lengthOf(control, PLACE) + (about === 0 ? 0 : about * (reach[0]! + slides));
          let turned: number = about;
          for (const [c, size] of sizesOf(control).entries()) {
            const { link } = rig.coordinates[c]!;
            if (link < 0 || size === 0) continue;
            const change: number = isTurn[c] ? AutoMovieGeometryMath.radians(size) : size;
            moved += isTurn[c] ? change * (reach[link]! + slides) : change;
            if (isTurn[c]) turned += change;
          }
          distance = Math.max(distance, moved);
          turn = Math.max(turn, turned);
        }
        return { distance, turn };
      },
      control: () => {
        if (inner.every((value, i) => value === outer[i])) return null;
        const values: Float64Array = base.numbers.slice(VALUES).map((value, c) => value + inner[VALUES + c]!);
        followClipLeaders(rig, led, values);
        const root: Float64Array = base.numbers.slice(0, VALUES).map((value, i) => value + inner[i]!);
        const length: number = lengthOf(root, TURN);
        for (const i of TURN) root[i]! /= length;
        return { root, values };
      },
      beyond: (isInner) => {
        const control: Float64Array = isInner ? inner : outer;
        // Where nothing but the place differs, all links are off alike.
        if (control.every((value, i) => i < TURN[0]! || value === 0) && led.length === 0) return { distance: 0, turn: 0 };
        const { least, reference, merged } = readWays();
        // The mean way from the placed pose to any pose between the recorded one and the joined one.
        const wayOf = (from: number, to: number, change: number): number => (from + to + change) / 2;
        const lateOf = (i: number): number => Math.abs(step * (own.rates[i]! - base.rates[i]!));
        const late: number = AutoMovieGeometryMath.hypot(lateOf(3), lateOf(4), lateOf(5), lateOf(6));
        const farthest: number = Math.max(reference.turn, merged.turn + late);
        const four: number = lengthOf(control, TURN);
        if (!(farthest < least)) return { distance: Infinity, turn: Infinity };
        const apart: number = wayOf(reference.turn, merged.turn, late) / least;
        const swung: number = farthest === 0 ? 0 : 2 * apart * AutoMovieGeometryMath.asin(farthest / least) / (farthest / least);
        const about: number = (2 * four) / least;

        const sizes: Float64Array = sizesOf(control);
        const ways: Float64Array = sizes.map((_, c) => wayOf(reference.each[VALUES + c]!, merged.each[VALUES + c]!, lateOf(VALUES + c)));
        const bends: Float64Array = new Float64Array(sizes.length);
        const slides: number = readSlides();
        if (led.length > 0) {
          const { bounds } = readLaws();
          const { first, second } = bounds.change(ways.map((way, c) => way + sizes[c]!));
          for (const c of followers) {
            ways[c] = first[c]!;
            // Half the second rate along both changes at once bounds how far the one changes the slope along the other.
            bends[c] = second[c] === Infinity ? 2 * sizes[c]! : second[c]! / 2;
          }
        }

        const chains: IChain[] = [];
        let distance: number = 0;
        let turn: number = 0;
        for (const [link, { parent, first, count: freedoms }] of rig.links.entries()) {
          const chain: IChain = parent < 0
            ? { turned: swung, slid: 0, arms: 0, turns: 0, bent: 0, spun: 0 }
            : { ...chains[parent]! };
          for (let c: number = first; c < first + freedoms; ++c) {
            if (isTurn[c]) {
              const arm: number = reach[link]! + slides;
              const size: number = AutoMovieGeometryMath.radians(sizes[c]!);
              const bend: number = AutoMovieGeometryMath.radians(bends[c]!);
              chain.turned += AutoMovieGeometryMath.radians(ways[c]!);
              chain.arms += size * arm;
              chain.turns += size;
              chain.bent += bend * arm;
              chain.spun += bend;
            } else {
              chain.slid += ways[c]!;
              chain.arms += sizes[c]!;
              chain.bent += bends[c]!;
            }
          }
          chains.push(chain);
          const { turned, slid, arms, turns, bent, spun } = chain;
          distance = Math.max(distance, arms * turned + turns * slid + bent +
            about * ((apart + turned) * (reach[0]! + slides) + slid));
          turn = Math.max(turn, turns * turned + spun + about * (apart + turned));
        }
        return { distance, turn };
      },
    };
  };
}

/** The numbers and rates of a row on one side, with one of both signs of the attitude. */
interface IPlaced {
  readonly numbers: Float64Array;
  readonly rates: Float64Array;
}

/** What both cubics do over a gap. */
interface IWays {
  /** Least length of the four numbers of the attitude, or 0 where nothing bounds it. */
  readonly least: number;

  /** How far the recorded one goes from the sample. */
  readonly reference: ISpread;

  /** How far the joined one goes from where it is at the sample. */
  readonly merged: ISpread;

  /** Greatest difference of both for each number. */
  readonly off: Float64Array;
}

/** The greatest way of a cubic from its begin. */
interface ISpread {
  readonly each: Float64Array;

  /** That of the four numbers of the attitude together. */
  readonly turn: number;
}

/** Sums over the joints from the root to a link. */
interface IChain {
  /** Radians by which it can turn between the placed pose and another one of the gap. */
  turned: number;

  /** Metres by which it can slide between them. */
  slid: number;

  /** Differences times their arms, metres. */
  arms: number;

  /** Differences of turns, radians. */
  turns: number;

  /** Changes of the slopes of laws times their arms, metres. */
  bent: number;

  /** The same of turns, radians. */
  spun: number;
}

function signed(numbers: Float64Array, rates: Float64Array, sign: number): IPlaced {
  if (sign > 0) return { numbers, rates };
  const turned = (row: Float64Array): Float64Array =>
    row.map((value, i) => (i >= TURN[0]! && i < VALUES ? -value : value));
  return { numbers: turned(numbers), rates: turned(rates) };
}

/** A cubic lies between its controls, so none of its places is farther from a point than one of these. */
function spreadOf(controls: readonly Float64Array[], from: Float64Array): ISpread {
  const each: Float64Array = new Float64Array(from.length);
  let turn: number = 0;
  for (const control of controls) {
    const way: Float64Array = control.map((value, i) => value - from[i]!);
    for (let i: number = 0; i < way.length; ++i) each[i] = Math.max(each[i]!, Math.abs(way[i]!));
    turn = Math.max(turn, lengthOf(way, TURN));
  }
  return { each, turn };
}

/** Radians between two attitudes whose four numbers differ by a length and have a least one. */
function turnOf(length: number, least: number): number {
  return length < least ? 2 * AutoMovieGeometryMath.asin(length / least) : Infinity;
}

function lengthOf(row: Float64Array, places: readonly number[]): number {
  return places.reduce((sum, i) => AutoMovieGeometryMath.hypot(sum, row[i]!), 0);
}

function dotOf(a: Float64Array, b: Float64Array): number {
  return TURN.reduce((sum, i) => sum + a[i]! * b[i]!, 0);
}
