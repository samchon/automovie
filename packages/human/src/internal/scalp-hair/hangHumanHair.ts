import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIRLINE_SOFTNESS as SOFT } from "./HUMAN_HAIRLINE_SOFTNESS";
import type { IHumanHairComb } from "./IHumanHairComb";
import type { IHumanHairEar } from "./IHumanHairEar";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { drawHumanHairNormal } from "./drawHumanHairNormal";
import { easeHumanHair as ease } from "./easeHumanHair";
import { fallHumanHair } from "./fallHumanHair";
import { measureHumanHairPart } from "./measureHumanHairPart";
import { partHumanHair } from "./partHumanHair";
import { prepareHumanHairComb } from "./prepareHumanHairComb";
import { raiseHumanHair } from "./raiseHumanHair";
import { rangeHumanHair } from "./rangeHumanHair";
import { reachHumanHair } from "./reachHumanHair";
import { spaceHumanHair } from "./spaceHumanHair";
import { spanHumanHair } from "./spanHumanHair";
import { spreadHumanHairLocks } from "./spreadHumanHairLocks";
import { windHumanHair } from "./windHumanHair";

/**
 * Hang parted hair, every hair from its own follicle.
 *
 * 44 locks are spread over the scalp, none across the part, with four strands in
 * each that share their length, their wave and their distance from the head. A hair
 * draws to the middle of its strand on its way. A strand is a place on the
 * scalp here. The source takes one of a lock's four at random, which draws all
 * of them to the middle of the lock and bares the scalp between two locks. The comb of the same source's
 * parted bob lays the hairs, because the layered one lets them fall over the
 * eyes. Locks cross the part behind the crown.
 *
 * The contract sets what the source fixes for one style. The part runs along
 * the midline. The cut is level, so only the source's scatter of single hairs
 * remains over it. Hair of one length keeps the stagger of locks and strands.
 * The locks of a layered cut stand up to 14 mm apart, which leaves the outer
 * ones of a level cut hanging clear of the rest. Here they lie within 6 mm.
 * The waves of hair shorter than the source's shrink with it, or they would
 * turn it back on itself.
 * A curl winds the contract's helix about the hair with its lock's phase.
 *
 * Cards of many hairs give the cover. Along the face every hair of the soft hairline
 * lies alone, and beside the part a share does, so that the scalp ends in hairs and
 * not in the heads of cards. A hair alone is as wide as one real hair. A root before the ear and under its top grows a sideburn, no longer than
 * the shortest baby hair.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT),
 *   `build_qc_artist_layered_bob`: the locks, their strands and what these share.
 * @reference Humanoit src/hair-studio/render.js at ab8ca9cf (MIT), `outsideSkin`: hair
 *   moved out of the skin.
 * @reference Humanoit src/hair-studio/strand-detail.js at ab8ca9cf (MIT), `full` under
 *   `tipFullness`: whole locks that end thinner or fuller.
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT): a hair at the
 *   line has two thirds of the width of one farther in.
 *
 * @param cranium Head that carries the hair.
 * @param shell Skin the hair stays outside.
 * @param ears Ears that the hair goes past.
 * @param roots Follicles to grow.
 * @param points Points of every hair.
 * @param cut Height of a level cut in the figure, or the one length of every
 *   hair, straightened, metres.
 * @param helix Curl of the hair, null when straight.
 * @param crown Thickness of the hair over the crown, metres.
 */
export function hangHumanHair(
  cranium: Pick<IHumanHairCranium, "centre" | "radius">,
  shell: IHumanHairShell,
  ears: readonly IHumanHairEar[],
  roots: IHumanPickedHairRoots,
  points: number,
  cut: { readonly hem: number } | { readonly length: number },
  helix: IHumanHairHelix | null,
  crown: number,
): IHumanHairStrands {
  const { sin, PI }: Math = Math;
  const { pow }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const count: number = roots.count;
  const centre: IHumanHairCranium["centre"] = cranium.centre;
  const level: number = "hem" in cut ? cut.hem - centre[1] : -Infinity;
  const length: number | null = "length" in cut
    ? reachHumanHair(cut.length, helix)
    : null;
  // From the centre of the head, forward, up and to the right.
  const starts: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < starts.length; ++i)
    starts[i] = roots.positions[i]! - centre[i %
    3]!;
  const span: number = spanHumanHair(starts);

  const random: IHumanHairRandom = createHumanHairRandom(202601);
  // The first of these stand as far apart as the locks alone would.
  const leaders: readonly number[] = spreadHumanHairLocks(
    starts,
    STRANDS,
    Math.min(count, 8 * STRANDS),
  );
  const draw = (size: number, low: number, high: number): Float64Array =>
    Float64Array.from({ length: size }, (): number =>
      rangeHumanHair(random, low, high),
    );
  const ends: Float64Array = draw(LOCKS, -0.024, 0.020);
  const lofts: Float64Array = draw(LOCKS, 0.012, 0.018);
  const waves: Float64Array = draw(LOCKS, 0.0025, 0.0075);
  const phases: Float64Array = draw(LOCKS, 0, 2 * PI);
  const strandPhases: Float64Array = draw(STRANDS, 0, 2 * PI);
  const strandEnds: Float64Array = draw(STRANDS, -0.014, 0.012);
  const thins: Float64Array = draw(STRANDS, 0, 1);
  const steps: Float64Array = draw(STRANDS, 0, STAGGER);
  const strandLofts: Float64Array = draw(STRANDS, -0.002, 0.002);

  // Every hair joins the nearest strand on its side of the part, and a strand
  // the nearest lock. A strand gathers to the middle of its follicles.
  const strandOf: Uint32Array = new Uint32Array(count);
  const middles: Float64Array = new Float64Array(3 * STRANDS);
  const members: Uint32Array = new Uint32Array(STRANDS);
  const sides: Int8Array = Int8Array.from(
    { length: count },
    (_: unknown, i: number): number =>
      sideOf(starts[3 * i]!, starts[3 * i + 1]!, starts[3 * i + 2]!),
  );
  const join = (i: number, among: readonly number[]): number => {
    let nearest: number = 0;
    let least: number = Infinity;
    among.forEach((leader: number, l: number): void => {
      if (sides[leader]! * sides[i]! < 0) return;
      const distance: number = Math.hypot(
        starts[3 * i]! - starts[3 * leader]!,
        starts[3 * i + 1]! - starts[3 * leader + 1]!,
        starts[3 * i + 2]! - starts[3 * leader + 2]!,
      );
      if (distance >= least) return;
      least = distance;
      nearest = l;
    });
    return nearest;
  };
  const lockOf: readonly number[] = leaders.map((leader: number): number =>
    join(leader, leaders.slice(0, LOCKS)),
  );
  for (let i: number = 0; i < count; ++i) {
    const strand: number = join(i, leaders);
    strandOf[i] = strand;
    ++members[strand]!;
    for (let axis: number = 0; axis < 3; ++axis)
      middles[3 * strand +
      axis]! += starts[3 * i +
      axis]!;
  }

  const combed: IHumanHairComb = prepareHumanHairComb(
    starts,
    roots.normals,
    shell,
    ears,
    crown,
  );
  const path: Float64Array = new Float64Array(3 * points);
  const positions: Float64Array = new Float64Array(3 * points * count);
  const radii: Float32Array = new Float32Array(points * count);
  const tones: Float32Array = new Float32Array(count);
  const keys: Uint32Array = roots.keys.slice(0, count);
  const singles: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    const own: IHumanHairRandom = createHumanHairRandom(keys[i]!);
    const strand: number = strandOf[i]!;
    const lock: number = lockOf[strand]!;
    const x: number = starts[3 * i]!;
    const y: number = starts[3 * i + 1]!;
    const z: number = starts[3 * i + 2]!;
    const sideburn: boolean = ears.some((ear: IHumanHairEar): boolean =>
      ear.points[2]! * z > 0 && y < ear.top && x > ear.middle);
    const baby: boolean = sideburn ||
      roots.edges[i]! < 0.012 && x > -0.01 && own.next() < 0.28;
    const loose: boolean = !baby && own.next() < 0.035;

    const ragged: number = RAGGED * drawHumanHairNormal(own);
    // A hair rooted close over the cut keeps a fall of its own, and so does one under it.
    const room: number = y > level ? y - level : SIDEBURN;
    const end: number = Math.min(
      level + steps[strand]! + Math.abs(ragged),
      y - Math.min(room, 0.045),
    );
    const short: number | null = baby
      ? Math.min(room, rangeHumanHair(own, 0.018, 0.045))
      : length === null
        ? null
        : Math.min(length, length - ends[lock]! - strandEnds[strand]! - ragged);
    const amplitude: number = loose
      ? rangeHumanHair(own, 0.003, 0.007)
      : rangeHumanHair(own, 0.0006, 0.0022);
    const phase: number = 2 * PI * own.next();
    // Whole locks end thinner or fuller.
    // Scissors that cut a level leave hairs of full width.
    const thin: number = ("hem" in cut ? 0.3 : 1) *
      Math.max(0.02, 0.055 + 0.34 * thins[strand]! ** 2 + 0.068 * (own.next() - 0.5));
    const frequency: number = 1.35 + 0.25 * (lock % 3);
    tones[i] = (0.58 + 0.9 * own.next()) * (loose ? 1.23 : 1);
    // How far the follicle lies from bare skin: the hairline, or the part over the crown.
    const beside: number = sides[i] === 0
      ? Infinity
      : Math.abs(measureHumanHairPart(x, y, z));
    const over: boolean = !baby &&
      !loose &&
      own.next() < PARTED * (1 -
      ease(0.002, 0.012, beside));
    // The cards begin among the single hairs of the face, and not at one line behind them.
    const bare: boolean = x > -0.01 && own.next() < 1 - 0.7 * ease(0.2 * SOFT, SOFT, roots.edges[i]!) &&
      roots.edges[i]! < SOFT;
    singles[i] = baby || loose || over || bare ? 1 : 0;
    // A baby hair is too short to reach the surface of the style.
    const breadth: number = baby
      ? Math.hypot(x, z)
      : span + lofts[lock]! + strandLofts[strand]! + (loose ? 0.003 : over ? 0.001 : 0);
    if (sideburn) {
      path.set([x, y, z]);
      fallHumanHair(path, Math.min(short!, SIDEBURN * own.next()), cranium);
    } else combed.comb(i, partHumanHair(x, y, z), end, breadth, short, path);
    let fall: number = 0;
    for (let at: number = 3; at < path.length; at += 3)
      fall +=
        Math.hypot(path[at]! - path[at - 3]!, path[at + 1]! - path[at - 2]!, path[at + 2]! - path[at - 1]!);
    const swing: number = Math.min(1, fall / WAVED);
    // A hair at the line has two thirds of the width of one farther in.
    // A part is drawn through hair of full width, so its edge is far narrower.
    const inside: number = Math.min(
      ease(0, 0.01, roots.edges[i]!),
      ease(0, 0.003, beside),
    );
    const radius: number = RADIUS * (0.67 +
      0.33 * inside) * (singles[i] === 1 ? 1 : roots.stands[i]!) * (baby ? rangeHumanHair(own, 20, 26) : rangeHumanHair(own, 28, 39)) /
      33.5;

    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      const at: number = 3 * (points * i + k);
      const wave: number = swing * (
        (helix === null
          ? ("hem" in cut ? SMOOTH : 1) * (waves[lock]! * sin(2 * PI * frequency * t + phases[lock]!) +
            0.0022 * sin(3.4 * PI * t + strandPhases[strand]!)) * pow(t, 1.15)
          : 0) +
        amplitude * sin(1.8 * PI * t + phase) * pow(t, 1.2)
      );
      // A sideburn lies on the skin where it grew.
      const pull: number = sideburn ? 0 : GATHER * pow(t, 1.35);
      // The wave runs around the head. The comb has set the height.
      const px: number = path[3 * k]!;
      const pz: number = path[3 * k + 2]!;
      const away: number = Math.max(1e-4, Math.hypot(px, pz));
      positions[at] =
        px - pz / away * wave + pull * (middles[3 *
        strand]! / members[strand]! -
        x);
      positions[at + 1] = path[3 * k + 1]!;
      positions[at +
        2] =
        pz + px / away * wave + pull * (middles[3 * strand +
        2]! / members[strand]! -
        z);
    }
    if (helix !== null)
      windHumanHair(positions, 3 * points * i, points, helix, phases[lock]! + 0.22 * drawHumanHairNormal(own));
    const layer = (t: number): number => 0.00055 + 0.00225 * ease(0, 4 / 23, t);
    if (!sideburn)
      for (let k: number = 1; k < points; ++k)
        shell.clear(positions, 3 * (points * i + k), layer(k / (points - 1)));
    const places: Float64Array = spaceHumanHair(
      positions.subarray(3 * points * i, 3 * points * (i + 1)),
    );
    for (let k: number = 0; k < points; ++k) {
      const at: number = 3 * (points * i + k);
      const t: number = places[k]! / (points - 1);
      radii[points * i +
        k] =
        radius * (k === 0 ? 0.4 + 0.6 * inside : 1) * (1 -
        0.95 * ease(1 - thin, 1, t));
      if (k > 0 && sideburn) raiseHumanHair(positions, at, cranium);
      else if (k > 0) shell.clear(positions, at, layer(t));
      for (let axis: number = 0; axis < 3; ++axis)
        positions[at +
        axis]! += centre[axis]!;
    }
  }
  return {
    count,
    points,
    positions,
    radii,
    tones,
    keys,
    locks: {
      of: strandOf,
      sides,
      singles,
      tied: new Uint8Array(count),
      edges: roots.edges,
      side: ([x, y, z]: AutoMovieVector3Tuple): number => sideOf(x, y, z),
    },
  };
}

/**
 * Side of the part, zero behind its end. It runs over the crown alone, as far
 * as the source thins it.
 */
function sideOf(x: number, y: number, z: number): number {
  return y > 0.045 && x > -0.04 ? partHumanHair(x, y, z) : 0;
}

/** `n_primary` of the source. */
const LOCKS: number = 44;

/** `n_sub` of the source, four to a lock. */
const STRANDS: number = 4 * LOCKS;

/**
 * ESTIMATE: share of the way to the middle of its strand that a tip is drawn. The
 * source's 0.58 opens the hem between two strands and leaves it in tufts.
 */
const GATHER: number = 0.3;

/** Longest hair of a sideburn, the source's shortest baby hair, metres. */
const SIDEBURN: number = 0.018;

/** ESTIMATE: share of the hairs right beside the part that lie alone over their locks. */
const PARTED: number = 0.45;

/** ESTIMATE: steps between the ends of the strands of a level cut, metres. */
const STAGGER: number = 0.002;

/** ESTIMATE: spread of the ends of single hairs, metres. The source's 0.005 frays a level cut. */
const RAGGED: number = 0.002;

/** ESTIMATE: share of the waves that a level cut keeps. Those of a layered one lead neighbouring locks across each other. */
const SMOOTH: number = 0.35;

/** Fall of the source's hair from eye height to its cut, which its waves suit, metres. */
const WAVED: number = 0.118;

/** Half width of a hair, the middle of the source's 28 to 39 micrometres. */
const RADIUS: number = 0.0000335;
