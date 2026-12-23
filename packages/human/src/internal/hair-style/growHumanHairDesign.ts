import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairHem,
  IAutoMovieHumanHairPart,
  IAutoMovieHumanHairRope,
  IAutoMovieHumanHairTie,
} from "@automovie/interface";

import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanPickedHairRoots } from "../scalp-hair/IHumanPickedHairRoots";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import { drawHumanHairNormal } from "../scalp-hair/drawHumanHairNormal";
import { easeHumanHair as ease } from "../scalp-hair/easeHumanHair";
import { reachHumanHair } from "../scalp-hair/reachHumanHair";
import type { IHumanHairBody } from "./IHumanHairBody";
import type { IHumanHairGuide } from "./IHumanHairGuide";
import type { IHumanHairLead } from "./IHumanHairLead";
import { aimHumanScalpPoint } from "./aimHumanScalpPoint";
import { blendHumanHairGuides } from "./blendHumanHairGuides";
import { curlHumanHair } from "./curlHumanHair";
import { frameHumanHair } from "./frameHumanHair";
import { layHumanHairLock } from "./layHumanHairLock";
import { layHumanHairTail } from "./layHumanHairTail";
import { measureHumanHairWay } from "./measureHumanHairWay";
import { partHumanHairDesign } from "./partHumanHairDesign";
import { plaitHumanHair } from "./plaitHumanHair";
import { prepareHumanHairGuides } from "./prepareHumanHairGuides";
import { readHumanHairLine as read } from "./readHumanHairLine";
import { trimHumanHair } from "./trimHumanHair";

/**
 * Grow a hairstyle given as data, every hair from its own follicle.
 *
 * The authored locks lead visible locks spread over the scalp at the width that
 * they ask for. A hair runs beside the visible locks around it and draws toward
 * its own along the way. Curls wind and ropes are laid last.
 *
 * A hair depends on its follicle and on the first `POOL` follicles, among which
 * the visible locks are chosen, and not on how many follicles there are.
 *
 * @reference Humanoit src/hair-studio/author.js at ab8ca9cf (MIT): a style as
 *   named locks with a width, a weight, a stagger and a taper toward the tip.
 *   Its positions are millimetres of one head, and here angles and distances
 *   off the skin.
 *
 * @param design Style.
 * @param head Middle of the head, metres, and the height of the vertex over it.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param roots Follicles to grow.
 * @param scalp Follicles of the whole scalp.
 * @param points Points of every hair.
 * @param length Length that the style's shares refer to, straightened, metres.
 * @param helix Curl of the hair, null when straight.
 */
export function growHumanHairDesign(
  design: IAutoMovieHumanHairDesign,
  head: { readonly centre: AutoMovieVector3Tuple; readonly height: number },
  shell: IHumanHairShell,
  body: IHumanHairBody,
  roots: IHumanPickedHairRoots,
  scalp: number,
  points: number,
  length: number,
  helix: IHumanHairHelix | null,
): IHumanHairStrands {
  const { count }: IHumanPickedHairRoots = roots;
  const { centre }: typeof head = head;
  const parts: readonly (readonly AutoMovieVector3Tuple[])[] = design.parts.map(
    (part: IAutoMovieHumanHairPart) => part.points.map((point) => aimHumanScalpPoint(point, 1)),
  );
  const guides: readonly IHumanHairGuide[] = prepareHumanHairGuides(design, parts, length);

  const starts: Float64Array = new Float64Array(3 * count);
  const aims: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    for (let axis: number = 0; axis < 3; ++axis) starts[3 * i + axis] = roots.positions[3 * i + axis]! - centre[axis]!;
    const size: number = Math.hypot(starts[3 * i]!, starts[3 * i + 1]!, starts[3 * i + 2]!);
    for (let axis: number = 0; axis < 3; ++axis) aims[3 * i + axis] = starts[3 * i + axis]! / size;
  }
  const sidesOf = (at: ArrayLike<number>): readonly number[] =>
    parts.map((line: readonly AutoMovieVector3Tuple[]): number => partHumanHairDesign(line, at));

  // Rows are locks as they are written. The others spread over the scalp.
  const locks: ILock[] = [];
  for (const guide of guides) if (guide.row) locks.push(lay(guide, guide.sides, null, locks.length));
  const pool: number = Math.min(count, POOL);
  for (let i: number = 0; i < pool; ++i) {
    const at: Float64Array = aims.subarray(3 * i, 3 * i + 3);
    const sides: readonly number[] = sidesOf(at);
    const lead: IHumanHairLead = blendHumanHairGuides(guides, at, sides);
    if (lead.row) continue;
    const apart: number = lead.width / Math.hypot(starts[3 * i]!, starts[3 * i + 1]!, starts[3 * i + 2]!);
    if (locks.some((lock: ILock): boolean => !lock.lead.row && meets(lock, sides, lead) &&
      Math.hypot(at[0]! - lock.lead.root[0]!, at[1]! - lock.lead.root[1]!, at[2]! - lock.lead.root[2]!) < apart)) continue;
    locks.push(lay(lead, sides, i, locks.length));
  }

  const tails: readonly (ITail | null)[] = design.ties.flatMap((tie: IAutoMovieHumanHairTie): ITail[] =>
    ([1, -1] as const).map((mirror: 1 | -1): ITail => {
      const aim: AutoMovieVector3Tuple = aimHumanScalpPoint(tie.place, mirror);
      const reach: number = tie.rope === null && tie.bun === null ? reachHumanHair(length, helix) : length;
      const line: Float64Array = layHumanHairTail(tie, aim, reach, shell, body, 2 * LINE);
      return { line, frames: frameHumanHair(line), length: reach };
    }));

  const positions: Float64Array = new Float64Array(3 * points * count);
  const radii: Float32Array = new Float32Array(points * count);
  const tones: Float32Array = new Float32Array(count);
  const keys: Uint32Array = roots.keys.slice(0, count);
  const of: Uint32Array = new Uint32Array(count);
  const sides: Int8Array = new Int8Array(count);
  const singles: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) grow(i);
  return { count, points, positions, radii, tones, keys, locks: { of, sides, singles } };

  /** Lay the middle of one visible lock. */
  function lay(lead: IHumanHairLead, side: readonly number[], follicle: number | null, index: number): ILock {
    const random: IHumanHairRandom = createHumanHairRandom(
      follicle === null ? Math.imul(index + 1, 0x9e3779b9) : roots.keys[follicle]!,
    );
    random.next();
    const shorter: number = lead.stagger * random.next();
    const free: boolean = lead.rope === null && lead.tie === -1;
    const reach: number = (1 - shorter) * (free ? reachHumanHair(lead.length, helix) : lead.length);
    const start: number[] = [0, 1, 2].map((axis: number): number => follicle === null
      ? lead.root[axis]! * shell.radius(lead.root[0]!, lead.root[1]!, lead.root[2]!)
      : starts[3 * follicle + axis]!);
    const normal: ArrayLike<number> = follicle === null
      ? lead.root
      : roots.normals.subarray(3 * follicle, 3 * follicle + 3);
    // A gathered lock is laid on until its tie, however short it was asked for.
    const span: number = Math.max(1e-4, lead.tie === -1 ? reach : TIED);
    const { path, held, side: down }: ReturnType<typeof layHumanHairLock> = layHumanHairLock(
      lead, start, normal, span, shell, body, LINE,
    );
    return {
      lead, sides: side, path, held, span, down,
      frames: lead.rope === null ? null : frameHumanHair(path),
      reach,
      // Wide waves agree among neighbours, and each tight curl turns by itself.
      phase: helix !== null && helix.pitch > WAVE
        ? 2 * Math.atan2(Math.abs(start[2]!), start[0]!) + 0.6 * random.signed()
        : 2 * Math.PI * random.next(),
      swing: random.signed(),
      loft: random.signed(),
    };
  }

  function grow(i: number): void {
    const own: IHumanHairRandom = createHumanHairRandom(keys[i]!);
    const at: Float64Array = aims.subarray(3 * i, 3 * i + 3);
    const side: readonly number[] = sidesOf(at);
    const lead: IHumanHairLead = blendHumanHairGuides(guides, at, side);
    const near: { readonly lock: ILock; readonly index: number; readonly distance: number; readonly along: number }[] = [];
    let least: number = Infinity;
    locks.forEach((lock: ILock, index: number): void => {
      if (lead.row ? lock.lead !== lead : lock.lead.row || !meets(lock, side, lead)) return;
      const { distance, along }: ReturnType<typeof measureHumanHairWay> = measureHumanHairWay(lock.lead, at);
      if (near.length === 4 && distance >= least) return;
      near.push({ lock, index, distance, along });
      near.sort((a, b): number => a.distance - b.distance);
      near.length = Math.min(4, near.length);
      least = near[near.length - 1]!.distance;
    });
    const path: Float64Array = positions.subarray(3 * points * i, 3 * points * (i + 1));
    sides[i] = side.reduce((sum: number, value: number): number => 3 * sum + value, 0);
    tones[i] = 0.72 + 0.56 * own.next();
    const kept: boolean = own.next() < lead.weight;
    if (!kept || lead.length < SHAVED || near.length === 0) {
      for (let at3: number = 0; at3 < path.length; ++at3) path[at3] = roots.positions[3 * i + at3 % 3]!;
      singles[i] = 1;
      return;
    }
    const { lock, index, along }: (typeof near)[number] = near[0]!;
    of[i] = index;
    const rope: IAutoMovieHumanHairRope | null = lead.rope;
    const loose: boolean = own.next() < design.loose;
    // The place of the hair within its lock.
    const spin: number = 2 * Math.PI * own.next();
    const ring: number = Math.sqrt(own.next());
    const [u, v]: number[] = [ring * Math.cos(spin), ring * Math.sin(spin)];
    const strand: number = own.key() >>> 3;
    const cut: number = 1 - 0.08 * own.next() * (rope === null ? 1 : 0.4) - (loose ? 0.15 * own.next() : 0);
    const free: boolean = lead.tie === -1 && rope === null;
    singles[i] = loose || free && lead.length < SINGLE ? 1 : 0;

    // Weights of the locks beside the hair. The fourth sets their reach.
    const far: number = near.length > 3 ? near[3]!.distance : Infinity;
    const beside: typeof near = near.slice(0, 3);
    const weights: number[] = beside.map(({ distance }): number => {
      const d: number = Math.max(1e-3, distance);
      return Math.max(1e-9, far === Infinity ? 1 / d : (far - d) / d) ** 2;
    });
    const total: number = weights.reduce((sum: number, weight: number): number => sum + weight, 0);
    const layer: number = own.signed();
    const tail: ITail | null = lead.tie === -1 ? null : tails[2 * lead.tie + mirrorOf(lead)]!;
    const tie: IAutoMovieHumanHairTie | null = lead.tie === -1 ? null : design.ties[lead.tie]!;
    const joined: number = lead.row ? along * lock.held : 0;
    const whole: number = tail === null
      ? cut * Math.max(0.01, lock.reach - joined)
      : lock.held + (tie!.bun === null ? cut : 1) * Math.max(0.03, tail.length * lead.length / length - lock.held);
    const width: number = rope === null ? 0 : Math.max(0.012, lead.width);

    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      const arc: number = t * whole;
      let place: number[] = [0, 0, 0];
      if (rope !== null) {
        // Hair of a rope draws into it over the first of its length.
        const on: number = joined + arc;
        const share: number = on / lock.span;
        const into: number = ease(0, width, arc);
        const thin: number = 1 - 0.45 * ease(0.9, 1, t);
        const [a, b]: readonly [number, number] = plaitHumanHair(rope, strand % rope.strands, u!, v!, on);
        for (let axis: number = 0; axis < 3; ++axis)
          place[axis] = (1 - into) * (starts[3 * i + axis]! + read(lock.path, 3, share, axis) - read(lock.path, 3, joined / lock.span, axis)) +
            into * (read(lock.path, 3, share, axis) +
              thin * (a * read(lock.frames!, 6, share, axis) + b * read(lock.frames!, 6, share, axis + 3)));
      } else {
        const tied: boolean = tail !== null && arc > lock.held;
        if (!tied) {
          for (let axis: number = 0; axis < 3; ++axis) {
            const root: number = starts[3 * i + axis]!;
            let sum: number = 0;
            beside.forEach(({ lock: other }, j: number): void => {
              const share: number = (tail === null
                ? arc / (cut * lock.reach) * other.reach
                : arc / lock.held * other.held) / other.span;
              sum += weights[j]! / total * (read(other.path, 3, share, axis) + root - other.path[axis]!);
            });
            const share: number = arc / lock.span;
            const middle: number = read(lock.path, 3, share, axis) + 0.12 * (root - lock.path[axis]!);
            const pull: number = tail === null ? (loose ? 0.2 : 1) * lead.gather * ease(0, 0.85, t) : 0;
            place[axis] = sum + pull * (middle - sum);
          }
          if (tail !== null) {
            const into: number = ease(0.25, 1, arc / lock.held) ** 1.5;
            const [a, b]: readonly [number, number] = across(tie!, strand, u!, v!, 0);
            for (let axis: number = 0; axis < 3; ++axis)
              place[axis] = (1 - into) * place[axis]! + into * (
                tail.line[axis]! + a * tail.frames[axis]! + b * tail.frames[axis + 3]!
              );
          }
        } else {
          const on: number = arc - lock.held;
          const share: number = on / tail!.length;
          const [a, b]: readonly [number, number] = across(tie!, strand, u!, v!, on, whole - lock.held);
          for (let axis: number = 0; axis < 3; ++axis)
            place[axis] = read(tail!.line, 3, share, axis) + a * read(tail!.frames, 6, share, axis) +
              b * read(tail!.frames, 6, share, axis + 3);
        }
        // Slow bends of the lock and of the hair, and hair over hair.
        const swing: number = (tail === null ? 1 : 0.35) * Math.min(1, whole / 0.12) * t * (
          0.0045 * lock.swing * Math.sin(2 * Math.PI * 1.4 * t + lock.phase) +
          (loose ? 0.006 : 0.0014) * Math.sin(5.5 * t + spin)
        );
        const out: number = Math.hypot(place[0]!, place[2]!) || 1;
        const distance: number = Math.hypot(place[0]!, place[1]!, place[2]!) || 1;
        const lift: number = (tail === null ? DEPTH : 0.4 * DEPTH) * ease(0, 0.04, arc) *
          (0.6 * layer + 0.4 * lock.loft) + (loose ? 0.004 * t : 0);
        place = [
          place[0]! * (1 + lift / distance) - place[2]! / out * swing,
          place[1]! * (1 + lift / distance),
          place[2]! * (1 + lift / distance) + place[0]! / out * swing,
        ];
      }
      for (let axis: number = 0; axis < 3; ++axis) path[3 * k + axis] = place[axis]!;
    }

    if (helix !== null && rope === null && (tie === null || tie.rope === null && tie.bun === null)) {
      const from: number = tail === null ? 0 : Math.min(points - 2, Math.ceil(lock.held / whole * (points - 1)));
      curlHumanHair(path, from, helix, lock.phase + (tail !== null ? 3 : helix.pitch > WAVE ? 0.25 : 0.9) * drawHumanHairNormal(own), shell);
    }
    if (design.hem !== null && tail === null)
      trimHumanHair(path, levelOf(design.hem, at) + 0.003 * Math.abs(drawHumanHairNormal(own)));
    const margin: number = rope === null ? 0.0022 + 0.0008 * layer : 0.0012;
    const radius: number = RADIUS * HAIRS / scalp * roots.stands[i]! * (1 + 0.16 * own.signed());
    for (let k: number = 0; k < points; ++k) {
      const t: number = k / (points - 1);
      if (k > 0) {
        shell.clear(path, 3 * k, 0.0005 + (margin - 0.0005) * ease(0, 0.17, t));
        if (lock.down !== 0) body.clear(path, 3 * k, margin + 0.001, lock.down);
      }
      radii[points * i + k] = radius * (1 - (rope === null ? 0.95 : 0.6) * ease(0.69, 1, t));
    }
    for (let at3: number = 0; at3 < path.length; ++at3) path[at3]! += centre[at3 % 3]!;
  }

  /** Offsets of a hair across a tail at a way behind its tie. */
  function across(
    tie: IAutoMovieHumanHairTie, strand: number, u: number, v: number, on: number, whole: number = 1,
  ): readonly [number, number] {
    const tight: number = tie.radius / 1000;
    const full: number = tie.tail / 1000;
    if (tie.rope !== null && tie.bun === null) {
      const [a, b]: readonly [number, number] = plaitHumanHair(tie.rope, strand % tie.rope.strands, u, v, on);
      const into: number = ease(0, 0.02, on);
      const thin: number = 1 - 0.4 * ease(0.85, 1, on / whole);
      return [(1 - into) * tight * u + into * thin * a, (1 - into) * tight * v + into * thin * b];
    }
    if (tie.bun !== null) {
      const size: number = tight + (full - tight) * ease(0, 0.03, on);
      return [size * u, size * v];
    }
    const share: number = on / whole;
    const size: number = (tight + (full - tight) * ease(0, 0.07, on)) * (1 - 0.5 * ease(0.6, 1, share));
    return [size * u, size * v];
  }

  /** Level of the cut over the middle of the head, by the bearing of a root. */
  function levelOf(hem: IAutoMovieHumanHairHem, at: ArrayLike<number>): number {
    const bearing: number = Math.abs(Math.atan2(at[2]!, at[0]!));
    const behind: number = ease(0.9, 2.7, bearing);
    return head.height - length * ((1 - behind) * hem.front + behind * hem.back);
  }
}

/** One visible lock. */
interface ILock {
  readonly lead: IHumanHairLead;
  readonly sides: readonly number[];
  /** Middle line from the centre of the head, metres. */
  readonly path: Float64Array;
  /** Length after which its way ended. */
  readonly held: number;
  /** Length of the line. */
  readonly span: number;
  /** Side of the body it goes down on, zero above it. */
  readonly down: number;
  readonly frames: Float64Array | null;
  /** Length of its hair along the axis. */
  readonly reach: number;
  readonly phase: number;
  readonly swing: number;
  readonly loft: number;
}

/** Middle line behind one tie. */
interface ITail {
  readonly line: Float64Array;
  readonly frames: Float64Array;
  readonly length: number;
}

/** Whether a lock can lead hair of these sides and this lead. */
function meets(lock: ILock, sides: readonly number[], lead: IHumanHairLead): boolean {
  return lock.lead.tie === lead.tie && lock.lead.rope === lead.rope &&
    (lead.tie === -1 || mirrorOf(lock.lead) === mirrorOf(lead)) &&
    lock.sides.every((side: number, i: number): boolean => side * sides[i]! >= 0);
}

/** Zero when a gathered lock ends at the tie as it is written, one at its twin. */
function mirrorOf(lead: IHumanHairLead): 0 | 1 {
  const { ways }: IHumanHairLead = lead;
  return ways[ways.length - 2]! < -1e-3 ? 1 : 0;
}

/** Follicles among which the visible locks are chosen. */
const POOL: number = 4096;

/** Points of a lock's middle line. */
const LINE: number = 56;

/** Length over which a gathered lock looks for its tie, metres. */
const TIED: number = 0.4;

/** Hair shorter than this is shaved, metres. */
const SHAVED: number = 0.0004;

/** Hair shorter than this stands by itself and not in a strip, metres. */
const SINGLE: number = 0.045;

/** Pitch over which curls are waves that neighbours share, metres. */
const WAVE: number = 0.03;

/** Half of the thickness of the hair over a lock's middle, metres. */
const DEPTH: number = 0.005;

/** Hairs of a grown scalp whose cover the hairs of any scalp keep. */
const HAIRS: number = 125_000;

/** Half width of a hair, metres. */
const RADIUS: number = 0.0000335;
