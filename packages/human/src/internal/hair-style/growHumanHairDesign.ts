import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairPart,
  IAutoMovieHumanHairRope,
  IAutoMovieHumanHairTie,
} from "@automovie/interface";

import { HUMAN_HAIRLINE_SOFTNESS } from "../scalp-hair/HUMAN_HAIRLINE_SOFTNESS";
import { HUMAN_HAIR_DENSITY } from "../scalp-hair/HUMAN_HAIR_DENSITY";
import { HUMAN_HAIR_RADIUS } from "../scalp-hair/HUMAN_HAIR_RADIUS";
import { HUMAN_HAIR_SOURCE_HEIGHT } from "../scalp-hair/HUMAN_HAIR_SOURCE_HEIGHT";
import { HUMAN_STRAY_HAIR } from "../scalp-hair/HUMAN_STRAY_HAIR";
import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanPickedHairRoots } from "../scalp-hair/IHumanPickedHairRoots";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import { drawHumanHairNormal } from "../scalp-hair/drawHumanHairNormal";
import { reachHumanHair } from "../scalp-hair/reachHumanHair";
import { HUMAN_HAIR_STANDING } from "./HUMAN_HAIR_STANDING";
import { HUMAN_HAIR_WAVE } from "./HUMAN_HAIR_WAVE";
import type { IHumanHairBody } from "./IHumanHairBody";
import type { IHumanHairGuide } from "./IHumanHairGuide";
import type { IHumanHairGrowth } from "./IHumanHairGrowth";
import type { IHumanHairLead } from "./IHumanHairLead";
import { aimHumanScalpPoint } from "./aimHumanScalpPoint";
import { blendHumanHairGuides } from "./blendHumanHairGuides";
import { curlHumanHair } from "./curlHumanHair";
import { fitHumanHairShell } from "./fitHumanHairShell";
import { frameHumanHair } from "./frameHumanHair";
import { holdHumanHair } from "./holdHumanHair";
import { layHumanHairLock } from "./layHumanHairLock";
import { layHumanHairTail } from "./layHumanHairTail";
import { levelHumanHairHem } from "./levelHumanHairHem";
import { measureHumanHairPart } from "./measureHumanHairPart";
import { measureHumanHairWay } from "./measureHumanHairWay";
import { opposeHumanHairWays } from "./opposeHumanHairWays";
import { partHumanHairDesign } from "./partHumanHairDesign";
import { plaitHumanHair } from "./plaitHumanHair";
import { prepareHumanHairGuides } from "./prepareHumanHairGuides";
import { readHumanHairLine } from "./readHumanHairLine";
import { stepHumanHair } from "./stepHumanHair";
import { trimHumanHair } from "./trimHumanHair";

/**
 * Grow a hairstyle given as data, every hair from its own follicle.
 *
 * The authored locks lead visible locks spread over the scalp at the width that
 * they ask for. A hair runs beside the visible locks around it and draws toward
 * its own along the way. Curls wind and ropes are laid last. Around the base of
 * a rope many hairs are short ones that draw the skin's hair to it. Of gathered
 * hair many end at the tie, most of all beside a part or the hairline, and the
 * others go on behind it. Cards lie along the hair that ends there, and where the tail
 * hangs loose along all of it. A loose tail has a strand wound about its tie.
 *
 * A hair depends on its follicle and on the first `POOL` follicles, among which
 * the visible locks are chosen, and not on how many follicles there are.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): a style as named locks with a
 *   width, a weight, a stagger and a taper toward the tip. Its positions are millimetres of
 *   one head, and here angles and distances off the skin
 *
 * @param design Style.
 * @param head Middle of the head, metres, and the height of the vertex over it.
 * @param shell Skin of the head.
 * @param body Body under it.
 * @param roots Follicles to grow.
 * @param points Points of every hair.
 * @param length Length that the style's shares refer to, straightened, metres.
 * @param helix Curl of the hair, null when straight.
 * @param fibre Half width of one hair, metres.
 * @param retain Receives the reader for further lengths of this immutable
 *   design and selection. A continued prefix only serves its original length.
 */
export function growHumanHairDesign(
  design: IAutoMovieHumanHairDesign,
  head: { readonly centre: AutoMovieVector3Tuple; readonly height: number },
  shell: IHumanHairShell,
  body: IHumanHairBody,
  roots: IHumanPickedHairRoots,
  points: number,
  length: number,
  helix: IHumanHairHelix | null,
  fibre: number = HUMAN_HAIR_RADIUS,
  prior?: IHumanHairStrands,
  retain?: (draw: IHumanHairGrowth) => void,
): IHumanHairStrands {
  const { count }: IHumanPickedHairRoots = roots;
  const { centre }: typeof head = head;
  const headScale: number = head.height / HUMAN_HAIR_SOURCE_HEIGHT;
  const ribbonUntil: number = RIBBON_UNTIL * headScale;
  const cardFull: number = CARD_FULL * headScale;
  const massMin: number = SHORT * headScale;
  const softEdge: number = HUMAN_HAIRLINE_SOFTNESS * headScale;
  const parts: readonly (readonly AutoMovieVector3Tuple[])[] = design.parts.map(
    (part: IAutoMovieHumanHairPart) =>
      part.points.map((point) => aimHumanScalpPoint(point, 1)),
  );
  const repeat: boolean = retain !== undefined && prior === undefined;
  const guides: readonly IHumanHairGuide[] = prepareHumanHairGuides(
    design,
    parts,
    repeat ? 1 : length,
  );

  const pool: number = Math.min(count, POOL);
  const continued: boolean = prior?.locks !== undefined &&
    (prior.locks.sides instanceof Int8Array) === (parts.length <= 5) &&
    prior.points === points && prior.count <= count && prior.count >= pool;
  const starts: Float64Array = new Float64Array(3 * count);
  const aims: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    // Only the leading pool can affect new locks. The rest of an already
    // grown prefix is copied unchanged below.
    if (continued && i >= pool && i < prior!.count) continue;
    for (let axis: number = 0; axis < 3; ++axis)
      starts[3 * i +
      axis] = roots.positions[3 * i +
      axis]! - centre[axis]!;
    const size: number = AutoMovieGeometryMath.hypot(
      starts[3 * i]!,
      starts[3 * i + 1]!,
      starts[3 * i + 2]!,
    );
    for (let axis: number = 0; axis < 3; ++axis)
      aims[3 * i +
      axis] = starts[3 * i +
      axis]! / size;
  }
  const sidesOf = (at: ArrayLike<number>): readonly number[] =>
    parts.map((line: readonly AutoMovieVector3Tuple[]): number =>
      partHumanHairDesign(line, at),
    );

  // Rows are locks as they are written. The others spread over the scalp inside a 3D unit-sphere grid.
  const owners: IOwner[] = [];
  const rowLocks: Map<IHumanHairLead, number> = new Map();
  const lockBuckets = new Array<number[] | undefined>(LOCK_GRID * LOCK_GRID * LOCK_GRID);
  const empty: readonly number[] = [];
  const cellCoord = (v: number): number =>
    Math.max(0, Math.min(LOCK_GRID - 1, Math.floor((v + 1) / LOCK_CELL)));
  const cellIndex = (cx: number, cy: number, cz: number): number =>
    cx + LOCK_GRID * (cy + LOCK_GRID * cz);
  const bucketAt = (cx: number, cy: number, cz: number): readonly number[] =>
    lockBuckets[cellIndex(cx, cy, cz)] ?? empty;
  for (const guide of guides)
    if (guide.row) {
      const idx: number = owners.length;
      owners.push({ lead: guide, sides: guide.sides, follicle: null });
      rowLocks.set(guide, idx);
    }
  // Each blend uses at most three authored shares and three weights.
  // Hold them apart so an edit still scales before blending.
  const blends: Float64Array | undefined = repeat ? new Float64Array(6 * count) : undefined;
  const saved: (readonly IAdjacent[] | undefined)[] | undefined = repeat ? new Array<readonly IAdjacent[] | undefined>(count) : undefined;
  const keep: number = repeat ? count : pool;
  const partSides: (readonly number[])[] = new Array<readonly number[]>(keep);
  const leads: IHumanHairLead[] = new Array<IHumanHairLead>(keep);
  for (let i: number = 0; i < pool; ++i) {
    const at: Float64Array = aims.subarray(3 * i, 3 * i + 3);
    const sides: readonly number[] = sidesOf(at);
    const lead: IHumanHairLead = blendHumanHairGuides(
      guides,
      at,
      sides,
      chanceOf(i),
      blends,
      6 * i,
    );
    partSides[i] = sides;
    leads[i] = lead;
    if (lead.row) continue;
    const apart: number = lead.width /
      AutoMovieGeometryMath.hypot(starts[3 * i]!, starts[3 * i + 1]!, starts[3 * i + 2]!);
    // A closer root must lie within this chord distance on every axis.
    // Round the two ends outwards before binning, including a root just
    // across a cell boundary. The exact distance still decides the tie.
    const pad: number = apart + LOCK_EPS;
    const x0: number = cellCoord(at[0]! - pad);
    const x1: number = cellCoord(at[0]! + pad);
    const y0: number = cellCoord(at[1]! - pad);
    const y1: number = cellCoord(at[1]! + pad);
    const z0: number = cellCoord(at[2]! - pad);
    const z1: number = cellCoord(at[2]! + pad);
    let close: boolean = false;
    for (let gz: number = z0; gz <= z1 && !close; ++gz)
      for (let gy: number = y0; gy <= y1 && !close; ++gy)
        for (let gx: number = x0; gx <= x1 && !close; ++gx) {
          const bucket: readonly number[] = bucketAt(gx, gy, gz);
          for (let b: number = 0; b < bucket.length; ++b) {
            const lock: IOwner = owners[bucket[b]!]!;
            if (!meets(lock, sides, lead)) continue;
            if (
              AutoMovieGeometryMath.hypot(at[0]! - lock.lead.root[0]!, at[1]! - lock.lead.root[1]!, at[2]! - lock.lead.root[2]!) <
              apart
            ) {
              close = true;
              break;
            }
          }
        }
    if (close) continue;
    const idx: number = owners.length;
    const lock: IOwner = { lead, sides, follicle: i };
    owners.push(lock);
    const cell: number = cellIndex(cellCoord(at[0]!), cellCoord(at[1]!), cellCoord(at[2]!));
    (lockBuckets[cell] ??= new Array<number>()).push(idx);
  }

  let crop: ICrop | undefined;
  const result: IHumanHairStrands = draw(points, length, helix, fibre);
  if (repeat) retain!(draw);
  return result;

  /** What a follicle draws where locks set off in opposite directions, zero to one. */
  function chanceOf(i: number): number {
    return createHumanHairRandom(roots.keys[i]! ^ WHORL).next();
  }

  function lengthAt(lead: IHumanHairLead, root: number | null, span: number): number {
    if (blends === undefined) return lead.length;
    if (root === null || lead.row) return lead.length * span;
    const i: number = 6 * root;
    return blends[i]! * (blends[i + 1]! * span) +
      blends[i + 2]! * (blends[i + 3]! * span) +
      blends[i + 4]! * (blends[i + 5]! * span);
  }

  function neighbours(i: number, at: Float64Array, side: readonly number[], lead: IHumanHairLead): readonly IAdjacent[] {
    const known = saved?.[i];
    if (known !== undefined) return known;
    const near: IAdjacent[] = [];
    let least: number = Infinity;
    let leastIndex: number = Infinity;
    if (lead.row) {
      const rowIndex: number | undefined = rowLocks.get(lead);
      if (rowIndex !== undefined) {
        const lock: IOwner = owners[rowIndex]!;
        const { distance, along }: ReturnType<typeof measureHumanHairWay> = measureHumanHairWay(
          lock.lead,
          at,
        );
        near.push({ index: rowIndex, distance, along });
      }
    } else {
      const cx: number = cellCoord(at[0]!);
      const cy: number = cellCoord(at[1]!);
      const cz: number = cellCoord(at[2]!);
      const maxRing: number = Math.max(
        cx,
        LOCK_GRID - 1 - cx,
        cy,
        LOCK_GRID - 1 - cy,
        cz,
        LOCK_GRID - 1 - cz,
      );
      for (let r: number = 0; r <= maxRing; ++r) {
        const x0: number = Math.max(0, cx - r);
        const x1: number = Math.min(LOCK_GRID - 1, cx + r);
        const y0: number = Math.max(0, cy - r);
        const y1: number = Math.min(LOCK_GRID - 1, cy + r);
        const z0: number = Math.max(0, cz - r);
        const z1: number = Math.min(LOCK_GRID - 1, cz + r);
        for (let gz: number = z0; gz <= z1; ++gz) {
          const zEdge: boolean = gz === cz - r || gz === cz + r;
          for (let gy: number = y0; gy <= y1; ++gy) {
            const yzEdge: boolean = zEdge || gy === cy - r || gy === cy + r;
            for (let gx: number = x0; gx <= x1; ++gx) {
              if (!yzEdge && gx !== cx - r && gx !== cx + r) continue;
              const bucket: readonly number[] = bucketAt(gx, gy, gz);
              for (let b: number = 0; b < bucket.length; ++b) {
                const index: number = bucket[b]!;
                const lock: IOwner = owners[index]!;
                if (!meets(lock, side, lead)) continue;
                const d0: number = at[0]! - lock.lead.root[0]!;
                const d1: number = at[1]! - lock.lead.root[1]!;
                const d2: number = at[2]! - lock.lead.root[2]!;
                const distance: number = AutoMovieGeometryMath.hypot(
                  d0,
                  d1,
                  d2,
                );
                if (
                  near.length === 4 &&
                  (distance > least ||
                  (distance === least &&
                  index >= leastIndex))
                )
                  continue;
                // Only a candidate that can enter the first four needs
                // the direction test at a whorl.
                if (lead.tie === -1 && opposeHumanHairWays(lock.lead, lead))
                  continue;
                let slot: number = Math.min(near.length, 3);
                while (slot > 0) {
                  const before: (typeof near)[number] = near[slot - 1]!;
                  if (before.distance < distance ||
                      (before.distance === distance && before.index < index)) break;
                  near[slot] = before;
                  --slot;
                }
                near[slot] = { index, distance, along: 0 };
                least = near[near.length - 1]!.distance;
                leastIndex = near[near.length - 1]!.index;
              }
            }
          }
        }
        if (near.length === 4) {
          let nextBound: number = Infinity;
          if (cx - r > 0)
            nextBound =
              Math.min(nextBound, at[0]! - (-1 + (cx - r) * LOCK_CELL));
          if (cx + r < LOCK_GRID - 1)
            nextBound =
              Math.min(nextBound, (-1 + (cx + r + 1) * LOCK_CELL) - at[0]!);
          if (cy - r > 0)
            nextBound =
              Math.min(nextBound, at[1]! - (-1 + (cy - r) * LOCK_CELL));
          if (cy + r < LOCK_GRID - 1)
            nextBound =
              Math.min(nextBound, (-1 + (cy + r + 1) * LOCK_CELL) - at[1]!);
          if (cz - r > 0)
            nextBound =
              Math.min(nextBound, at[2]! - (-1 + (cz - r) * LOCK_CELL));
          if (cz + r < LOCK_GRID - 1)
            nextBound =
              Math.min(nextBound, (-1 + (cz + r + 1) * LOCK_CELL) - at[2]!);
          if (least < nextBound - LOCK_EPS) break;
        }
      }
    }
    if (saved !== undefined) saved[i] = near;
    return near;
  }

  // Paths, clearances and all emitted strands belong to one length only.
  function draw(points: number, length: number, helix: IHumanHairHelix | null, fibre: number): IHumanHairStrands {
    // A split needs two runs of at least four points. Below that limit
    // a straight, untrimmed strand retains its root and its entire taper.
    const plain: boolean = repeat && points < 8 && helix === null && design.hem === null;
    let fixed: ICrop | undefined = plain && crop?.points === points &&
      Object.is(crop.fibre, fibre) ? crop : undefined;
    const sample: Float64Array = new Float64Array(3);
    const steps: Float64Array = new Float64Array(points);
    const clearance: Float64Array = new Float64Array(3);
    // The candidates set the neighbourhood even where no hair grows.
    // Only a lock that leads a surviving hair needs a path for this cut.
    const locks = new Array<ILock | undefined>(owners.length);
    function lockAt(index: number): ILock {
      const known: ILock | undefined = locks[index];
      if (known !== undefined) return known;
      const { lead, sides, follicle }: IOwner = owners[index]!;
      const placed: ILock = lay(lead, sides, follicle, index);
      locks[index] = placed;
      return placed;
    }
    const tails: Map<number, ITail> = new Map();
    function tailOf(lead: IHumanHairLead): ITail {
      const side: 0 | 1 = mirrorOf(lead);
      const key: number = 2 * lead.tie + side;
      const known: ITail | undefined = tails.get(key);
      if (known !== undefined) return known;
      const tie: IAutoMovieHumanHairTie = design.ties[lead.tie]!;
      const aim: AutoMovieVector3Tuple = aimHumanScalpPoint(
        { ...tie.place, bearing: Math.abs(tie.place.bearing) },
        side === 0 ? 1 : -1,
      );
      const reach: number = tie.rope === null && tie.bun === null
        ? reachHumanHair(length, helix)
        : length;
      const line: Float64Array = layHumanHairTail(tie, aim, reach, shell, body, 2 * LINE);
      const tail: ITail = { line, frames: frameHumanHair(line), length: reach };
      tails.set(key, tail);
      return tail;
    }

    const positions: Float64Array = new Float64Array(3 * points * count);
    const radii: Float32Array = new Float32Array(points * count);
    const tones: Float32Array = new Float32Array(count);
    const keys: Uint32Array = roots.keys.slice(0, count);
    const of: Uint32Array = new Uint32Array(count);
    // Five balanced ternary digits fit in a signed byte. Longer keys keep every part.
    const sides: Int8Array | string[] = parts.length <= 5
      ? new Int8Array(count)
      : new Array<string>(count);
    const singles: Uint8Array = new Uint8Array(count);
    const massed: Uint8Array = new Uint8Array(count);
    const tied: Uint8Array = new Uint8Array(count);
    // Strips draw hair that lies side by side, which coils, ropes and standing hair do not.
    const winds: boolean = helix !== null && helix.pitch <= STRIP;
    let startHair: number = 0;
    if (continued && prior?.locks !== undefined) {
      positions.set(prior.positions);
      radii.set(prior.radii);
      tones.set(prior.tones);
      of.set(prior.locks.of);
      if (sides instanceof Int8Array && prior.locks.sides instanceof Int8Array)
        sides.set(prior.locks.sides);
      else for (let i: number = 0; i < prior.count; ++i)
        sides[i] = prior.locks.sides[i]!;
      singles.set(prior.locks.singles);
      massed.set(prior.locks.massed);
      tied.set(prior.locks.tied);
      startHair = prior.count;
    }
    for (let i: number = startHair; i < count; ++i) grow(i);
    if (fixed !== undefined) crop = fixed;
    return {
      count,
      points,
      positions,
      radii,
      tones,
      keys,
      locks: { of, sides, singles, massed, tied },
    };

    /** Interpolate all three coordinates of a lock at the same station. */
    function sampleLock(line: Float64Array, share: number): void {
      const place: number = Math.min(1, Math.max(0, share)) * (LINE - 1);
      const from: number = Math.min(LINE - 2, Math.floor(place));
      const t: number = place - from;
      const index: number = 3 * from;
      for (let axis: number = 0; axis < 3; ++axis)
        sample[axis] = (1 - t) * line[index + axis]! + t * line[index + 3 + axis]!;
    }

    /** Lay the middle of one visible lock. */
    function lay(
      lead: IHumanHairLead,
      side: readonly number[],
      follicle: number | null,
      index: number,
    ): ILock {
      const random: IHumanHairRandom = createHumanHairRandom(
        follicle === null
          ? Math.imul(index + 1, 0x9e3779b9)
          : roots.keys[follicle]!,
      );
      random.next();
      const shorter: number = lead.stagger * random.next();
      const free: boolean = lead.rope === null && lead.tie === -1;
      const size: number = lengthAt(lead, follicle, length);
      const reach: number = (1 -
        shorter) *
        (free ? reachHumanHair(size, helix) : size);
      const distance: number = follicle === null
        ? shell.radius(lead.root[0]!, lead.root[1]!, lead.root[2]!)
        : 0;
      const start: number[] = [0, 1, 2].map((axis: number): number => follicle === null
        ? lead.root[axis]! * distance
        : starts[3 * follicle + axis]!);
      const normal: ArrayLike<number> = follicle === null
        ? lead.root
        : roots.normals.subarray(3 * follicle, 3 * follicle + 3);
      // A gathered lock is laid on until its tie, however short it was asked for.
      const span: number = Math.max(1e-4, lead.tie === -1 ? reach : TIED);
      const { path, held, side: down }: ReturnType<typeof layHumanHairLock> = layHumanHairLock(
        design.hem !== null && lead.tie === -1 && lead.turn !== 0 ? { ...lead, turn: 0 } : lead,
        start,
        normal,
        span,
        free ? fitHumanHairShell(shell, start, span) : shell,
        body,
        LINE,
      );
      return {
        lead, sides: side, path, held, span, down,
        frames: lead.rope === null ? null : frameHumanHair(path),
        reach,
        // Waves that lie flat agree among neighbours, and each lock of curls turns by itself.
        phase: helix !== null && helix.pitch > STRIP
          ? 2 * AutoMovieGeometryMath.atan2(Math.abs(start[2]!), start[0]!) + AGREED * random.signed()
          : 2 * Math.PI * random.next(),
        swing: random.signed(),
        loft: random.signed(),
      };
    }

    function grow(i: number): void {
      const at: Float64Array = aims.subarray(3 * i, 3 * i + 3);
      const side: readonly number[] = partSides[i] ?? sidesOf(at);
      const lead: IHumanHairLead = leads[i] ?? blendHumanHairGuides(
        guides, at, side, chanceOf(i), blends, 6 * i,
      );
      if (repeat && i >= pool) {
        partSides[i] = side;
        leads[i] = lead;
      }
      const straight: number = lengthAt(lead, i, length);
      const path: Float64Array = positions.subarray(
        3 * points * i,
        3 * points * (i + 1),
      );
      sides[i] = sides instanceof Int8Array ? sumOf(side) : side.join("/");
      const rope: IAutoMovieHumanHairRope | null = lead.rope;
      const free: boolean = lead.tie === -1 && rope === null;
      // Up to the start of the ribbon-to-card transition the same random
      // draws set the width, the layer and the motion across the lock.
      const eligible: boolean = plain && free && straight <= ribbonUntil && straight >= SHAVED;
      const known: IStrandTraits | undefined = eligible ? fixed?.traits[i] : undefined;
      const random = known === undefined ? createHumanHairRandom(keys[i]!) : undefined;
      tones[i] = known?.tone ?? 0.72 + 0.56 * random!.next();
      const kept: boolean = known !== undefined || random!.next() < lead.weight;
      const collapse = (): void => {
        for (let j: number = 0; j < path.length; ++j)
          path[j] = roots.positions[3 * i + j % 3]!;
        singles[i] = 1;
      };
      if (!kept || straight < SHAVED) return collapse();
      const near: readonly IAdjacent[] = neighbours(i, at, side, lead);
      if (near.length === 0) return collapse();
      // The hair under a level cut is clipped short.
      const under: boolean = design.hem !== null &&
        lead.tie === -1 &&
        starts[3 * i +
        1]! < levelHumanHairHem(design.hem, head.height, length, at[0]!, at[2]!) + 0.006;
      const { index, along }: IAdjacent = near[0]!;
      const lock: ILock = lockAt(index);
      of[i] = index;
      const tie: IAutoMovieHumanHairTie | null = lead.tie === -1
        ? null
        : design.ties[lead.tie]!;
      const beside: number = Math.min(3, near.length);
      let u: number = 0;
      let v: number = 0;
      let strand: number = 0;
      let fate: number = 1;
      let loose: boolean;
      let spin: number;
      let cut: number;
      let baby: boolean;
      let alone: boolean;
      let inside: number;
      let radius: number;
      let edgeOut: boolean;
      let weights: number[];
      let layer: number;
      if (known !== undefined) {
        ({ loose, spin, cut, baby, alone, inside, radius, edgeOut, weights, layer } = known);
      } else {
        const own: IHumanHairRandom = random!;
        loose = own.next() < design.loose;
        // The place of the hair within its lock.
        spin = 2 * Math.PI * own.next();
        // Keep the random stream aligned even when a free strand uses
        // only the angle and never needs a cross-section of a rope.
        const ring: number = own.next();
        if (!free) {
          const width: number = Math.sqrt(ring);
          u = width * AutoMovieGeometryMath.cos(spin);
          v = width * AutoMovieGeometryMath.sin(spin);
          strand = own.key() >>> 3;
        }
        cut = 1 -
          0.08 * own.next() * (rope === null ? 1 : 0.4) -
          (loose ? 0.15 * own.next() : 0);
        baby = rope === null &&
          roots.edges[i]! < 0.012 * headScale &&
          own.next() < 0.35;
        // Keep short standing/cropped cuts on pure tapered ribbons (eliminating wide confetti cards);
        // cards begin smoothly over medium-to-long hanging locks behind the soft hairline band.
        alone = !winds && (own.next() > AutoMovieGeometryUnitStepOperations.smoothstepBetween(ribbonUntil, cardFull, straight) ||
          starts[3 *
            i]! > -0.01 * headScale && roots.edges[i]! < softEdge && own.next() < 1 - 0.7 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.2 * softEdge, softEdge, roots.edges[i]!));
        inside = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, RIM, roots.edges[i]!);
        const hairlineWidth: number = free
          ? 0.25 + 0.75 * inside
          : 0.67 + 0.33 * inside;
        const wide: number = fibre *
          roots.stands[i]! *
          (1 +
          0.16 * own.signed()) *
          hairlineWidth;
        // A hair that lies apart from the others is seen by itself; baby hairs stay ultra-fine.
        radius = baby && !winds
          ? Math.min(0.65 * HUMAN_STRAY_HAIR, wide)
          : (loose || alone && straight > cardFull) && !winds
            ? Math.min(HUMAN_STRAY_HAIR, wide)
            : winds && helix!.pitch > HUMAN_HAIR_WAVE
              ? Math.min(CURL, wide)
              : wide;
        fate = own.next();
        if (
          fate <
          (free ? 0 : rope !== null ? ROOTS : bareOf(i, at) < RIM ? RIMMED : 0)
        )
          return coat(i, lead, lock, joinOf(lead, lock, along), side, radius, own);
        // Hair that stands lets the skin through, and coils that stand close over it.
        // Along the hairline hairs fade smoothly into the mass so the core never starts in a straight wall.
        edgeOut = roots.edges[i]! < softEdge &&
          own.next() > AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.35 * softEdge, softEdge, roots.edges[i]!);
        // Weights of the locks beside the hair. The fourth sets their reach.
        const far: number = near.length > 3 ? near[3]!.distance : Infinity;
        weights = [];
        let total: number = 0;
        for (let j: number = 0; j < beside; ++j) {
          const distance: number = near[j]!.distance;
          const d: number = Math.max(1e-3, distance);
          const w: number = Math.max(1e-9, far === Infinity ? 1 / d : (far - d) / d);
          weights.push(w * w);
          total += w * w;
        }
        for (let j: number = 0; j < weights.length; ++j) weights[j]! /= total;
        layer = own.signed();
      }
      // Behind its tie a braid or a bun is no sheet, so cards lie on the hair that ends there.
      const bound: boolean = rope === null &&
        tie !== null &&
        (tie.bun !== null ||
        tie.rope !== null);
      const ends: boolean = bound && fate < COAT;
      tied[i] = rope === null && tie !== null ? 1 : 0;
      const sparse: boolean = under ||
        loose ||
        baby ||
        lead.hold >= HUMAN_HAIR_STANDING ||
        straight < massMin ||
        lead.weight < THIN_HAIR;
      massed[i] =
        under || loose || baby || edgeOut || lead.hold >= HUMAN_HAIR_STANDING && !winds || straight < massMin || lead.weight < THIN_HAIR ? 0 : 1;
      singles[i] =
        sparse || rope !== null || bound && !ends || alone || winds ? 1 : 0;

      const tail: ITail | null = lead.tie === -1
        ? null
        : tailOf(lead);
      const joined: number = joinOf(lead, lock, along);
      if (
        tie !== null &&
        tie.bun === null &&
        tie.rope === null &&
        random!.next() < WRAP
      )
        return wrap(i, tie, tail!, radius, random!);
      const whole: number = under
        ? CLIPPED * cut
        : tail === null
          ? cut * Math.max(0.01, lock.reach - joined)
          : ends
            ? lock.held
            : lock.held + (tie!.bun === null ? cut : 1) * Math.max(0.03, tail.length * straight / length - lock.held);
      const width: number = rope === null ? 0 : Math.max(0.012, lead.width);
      // Hair as short as the way to the middle of its lock stands where it grows.
      const gather: number = (loose ? 0.2 : 1) *
        lead.gather *
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.008, 0.04, whole);
      const skin: IHumanHairShell = free && Math.max(whole, straight) < 0.014 * headScale
        ? fitHumanHairShell(shell, starts.subarray(3 * i, 3 * i + 3), whole)
        : shell;

      if (eligible && fixed === undefined)
        fixed = {
          points,
          fibre,
          traits: new Array<IStrandTraits | undefined>(count),
          roots: new Float64Array(3 * count),
          bends: new Float64Array(points * count),
          widths: new Float32Array(points * count),
        };
      if (known !== undefined) {
        for (let axis: number = 0; axis < 3; ++axis)
          path[axis] = fixed!.roots[3 * i + axis]!;
      }
      for (let k: number = known === undefined ? 0 : 1; k < points; ++k) {
        const t: number = k / (points - 1);
        const arc: number = t * whole;
        let place: number[] = [0, 0, 0];
        if (rope !== null) {
          // Hair of a rope draws into it over the first of its length.
          const on: number = joined + arc;
          const share: number = on / lock.span;
          const into: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, width, arc);
          const thin: number = 1 - 0.45 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.9, 1, t);
          const [a, b]: readonly [number, number] = plaitHumanHair(
            rope,
            strand % rope.strands,
            u,
            v,
            on,
            lock.phase,
          );
          for (let axis: number = 0; axis < 3; ++axis)
            place[axis] = (1 -
              into) * (starts[3 * i +
              axis]! + readHumanHairLine(lock.path, 3, share, axis) -
              readHumanHairLine(lock.path, 3, joined / lock.span, axis)) +
              into * (readHumanHairLine(lock.path, 3, share, axis) +
                thin * (a * readHumanHairLine(lock.frames!, 6, share, axis) +
                  b * readHumanHairLine(lock.frames!, 6, share, axis + 3)));
        } else {
          const tied: boolean = tail !== null && arc > lock.held;
          if (!tied) {
            for (let j: number = 0; j < beside; ++j) {
              const other: ILock = lockAt(near[j]!.index);
              const share: number = (tail === null
                ? arc / (cut * lock.reach) * other.reach
                : arc / lock.held * other.held) / other.span;
              sampleLock(other.path, share);
              for (let axis: number = 0; axis < 3; ++axis)
                place[axis]! += weights[j]! * (
                  sample[axis]! + starts[3 * i + axis]! - other.path[axis]!
                );
            }
            const share: number = arc / lock.span;
            const pull: number = tail === null
              ? gather * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.85, t)
              : 0;
            sampleLock(lock.path, share);
            for (let axis: number = 0; axis < 3; ++axis) {
              const middle: number = sample[axis]! +
                PACKED * (starts[3 * i + axis]! - lock.path[axis]!);
              place[axis]! += pull * (middle - place[axis]!);
            }
            if (tail !== null) {
              const into: number = AutoMovieGeometryMath.pow(
                AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.25, 1, arc / lock.held),
                1.5,
              );
              const [a, b]: readonly [number, number] = across(
                tie!,
                strand,
                u,
                v,
                0,
              );
              for (let axis: number = 0; axis < 3; ++axis)
                place[axis] = (1 - into) * place[axis]! + into * (
                  tail.line[axis]! +
                    a * tail.frames[axis]! +
                    b * tail.frames[axis +
                    3]!
                );
            }
          } else {
            const on: number = arc - lock.held;
            const share: number = on / tail!.length;
            const [a, b]: readonly [number, number] = across(
              tie!,
              strand,
              u,
              v,
              on,
              whole - lock.held,
            );
            for (let axis: number = 0; axis < 3; ++axis)
              place[axis] = readHumanHairLine(tail!.line, 3, share, axis) + a * readHumanHairLine(tail!.frames, 6, share, axis) +
                b * readHumanHairLine(tail!.frames, 6, share, axis + 3);
          }
          // Slow bends of the lock and of the hair, and hair over hair.
          const bend: number = known !== undefined
            ? fixed!.bends[points * i + k]!
            : SWING * lock.swing * AutoMovieGeometryMath.sin(2 * Math.PI * 1.4 * t + lock.phase) +
              (loose ? 0.0018 : 0.0014) * AutoMovieGeometryMath.sin(5.5 * t + spin);
          if (eligible && known === undefined) fixed!.bends[points * i + k] = bend;
          const swing: number = (tail === null ? 1 : 0.35) * Math.min(1, whole / 0.12) * t * bend;
          const out: number = AutoMovieGeometryMath.hypot(place[0]!, place[2]!) ||
            1;
          const distance: number = AutoMovieGeometryMath.hypot(place[0]!, place[1]!, place[2]!) ||
            1;
          const lift: number = (tail === null ? (baby ? 0.35 : 1) * DEPTH : 0.4 * DEPTH) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.08, arc) *
            (0.6 * layer +
              0.4 * lock.loft) + (loose ? 0.0008 * Math.min(1, whole / 0.12) * t : 0);
          place = [
            place[0]! * (1 + lift / distance) - place[2]! / out * swing,
            place[1]! * (1 + lift / distance),
            place[2]! * (1 + lift / distance) + place[0]! / out * swing,
          ];
        }
        for (let axis: number = 0; axis < 3; ++axis)
          path[3 * k +
          axis] = place[axis]!;
      }

      if (
        helix !== null &&
        rope === null &&
        (tie === null ||
        tie.rope === null && tie.bun === null)
      ) {
        const from: number = tail === null
          ? 0
          : Math.min(points - 2, Math.ceil(lock.held / whole * (points - 1)));
        curlHumanHair(
          path,
          from,
          helix,
          lock.phase + (tail !== null ? 3 : helix.pitch > HUMAN_HAIR_WAVE ? 0.25 : scatterOf(lead)) * drawHumanHairNormal(random!),
          skin,
        );
      }
      if (design.hem !== null && tail === null && !under) {
        trimHumanHair(path, levelHumanHairHem(design.hem, head.height, length, at[0]!, at[2]!) + 0.003 * Math.abs(drawHumanHairNormal(random!)));
        if (lead.turn !== 0) turnVisibleEnd(path, lead.turn);
      }
      const margin: number = rope === null ? 0.0022 + 0.0008 * layer : 0.0012;
      const thick: number = Math.min(
        free ? radius : radius / (1 - (rope === null ? COAT : ROOTS)),
        tie === null
          ? Infinity
          : BOUND * (tie.bun === null && tie.rope !== null ? tie.rope.thickness : tie.tail) / 1000,
      );
      // Each point makes for its own place by the length of its step, turned out of the skin.
      // Radial lofting (`lift`) and lateral swing around a curved scalp expand polyline chord
      // length slightly above the physical hair length; rescale steps back to `maxArc` so no
      // free hair stretches beyond its cut length.
      let arcTotal: number = 0;
      for (let k: number = 1; k < points; ++k) {
        const at3: number = 3 * k;
        steps[k] = AutoMovieGeometryMath.hypot(
          path[at3]! - path[at3 - 3]!,
          path[at3 + 1]! - path[at3 - 2]!,
          path[at3 + 2]! - path[at3 - 1]!,
        );
        arcTotal += steps[k]!;
      }
      const maxArc: number = under || helix === null
        ? Math.min(straight, whole)
        : cut * Math.min(straight, Math.max(0.01, straight - joined));
      const stretch: number =
        tail === null && design.hem === null && rope === null && arcTotal > maxArc
          ? maxArc / arcTotal
          : 1;
      for (let k: number = 0; k < points; ++k) {
        const t: number = k / (points - 1);
        if (k > 0) {
          const step: number = stretch * steps[k]!;
          stepHumanHair(path, 3 * k, step);
          holdHumanHair(
            path,
            3 * k,
            step,
            skin,
            body,
            0.0005 + (margin - 0.0005) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.17, t),
            lock.down,
            clearance,
          );
        }
        if (known !== undefined) {
          radii[points * i + k] = fixed!.widths[points * i + k]!;
          continue;
        }
        // One hair stands for many behind its tie, and on the head those that end there lie beside it.
        const seen: number = tie !== null && t * whole < lock.held
          ? Math.min(FINE, radius, thick)
          : thick;
        radii[points * i +
          k] =
          seen * (k === 0 ? 0.25 + 0.75 * inside : 1) * (1 -
          (rope === null ? 0.95 : 0.6) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.69, 1, t));
      }
      if (eligible && known === undefined) {
        for (let axis: number = 0; axis < 3; ++axis)
          fixed!.roots[3 * i + axis] = path[axis]!;
        for (let k: number = 0; k < points; ++k)
          fixed!.widths[points * i + k] = radii[points * i + k]!;
        fixed!.traits[i] = {
          tone: tones[i]!, loose, spin, cut, baby, alone, inside, radius, edgeOut, weights, layer,
        };
      }
      // The turn of a coil about the skin's normal would throw a long one off the head.
      if (
        points >= 8 && free &&
        singles[i] === 1 &&
        (whole < ribbonUntil ||
        lead.hold >= HUMAN_HAIR_STANDING)
      )
        split(i, whole, winds ? scatterOf(lead) : 0.1, skin, random!);
      for (let at3: number = 0; at3 < path.length; ++at3)
        path[at3]! += centre[at3 %
        3]!;
    }

    /**
     * Spread of the turns of tight coils within a lock, radians. The coils of a
     * gathered lock turn together and show as one curl, and those of open hair turn
     * each by itself.
     */
    function scatterOf(lead: IHumanHairLead): number {
      return 3 - 2.75 * Math.min(1, lead.gather / 0.85);
    }

    /**
     * Lay a short hair as several thin ones around its follicle, joined by links
     * without width. It has the points of the longest hair of the style, and one
     * that stands for many would show as a thick stub on bare skin. They grow from the
     * follicles that it stands for and turn away from it by `scatter`, radians.
     */
    function split(
      i: number,
      whole: number,
      scatter: number,
      skin: IHumanHairShell,
      own: IHumanHairRandom,
    ): void {
      const steps: number = 2 + Math.max(whole < 0.0085 ? 2 : whole < 0.018 ? 4 : 6, helix === null
        ? whole / 0.014
        : Math.ceil(7 * whole / helix.pitch));
      const room: number = Math.floor(points / Math.ceil(steps));
      if (room < 2) return;
      const others: readonly number[] | undefined = roots.others?.[i];
      const held: number = others === undefined
        ? Infinity
        : 1 + others.length / 3;
      const each: number = Math.min(held, room);
      // The nearest follicles are not always as many as the mean that the hair is wide for.
      const share: number = others === undefined ? 1 : held / roots.stands[i]!;
      const size: number = Math.ceil(steps);
      const path: Float64Array = positions.subarray(
        3 * points * i,
        3 * points * (i + 1),
      );
      const line: Float64Array = path.slice();
      const widths: Float64Array = Float64Array.from(
        radii.subarray(points * i, points * (i + 1)),
      );
      const normal: Float64Array = roots.normals.subarray(3 * i, 3 * i + 3);
      const apart: number = Math.sqrt(roots.stands[i]! / HUMAN_HAIR_DENSITY);
      const point: Float64Array = new Float64Array(3);
      for (let hair: number = 0; hair < each; ++hair) {
        const turn: number = hair === 0 ? 0 : 2 * scatter * own.signed();
        const [c, s]: number[] = [
          AutoMovieGeometryMath.cos(turn),
          AutoMovieGeometryMath.sin(turn),
        ];
        const step: number[] = [0, 1, 2].map((axis: number): number =>
          hair === 0
            ? 0
            : others === undefined
              ? apart * own.signed()
              : others[3 * hair - 3 + axis]! - roots.positions[3 * i + axis]!,
        );
        const out: number = step[0]! * normal[0]! +
          step[1]! * normal[1]! +
          step[2]! * normal[2]!;
        const end: number = 1 - 0.12 * own.next();
        for (let k: number = 0; k < size; ++k) {
          const t: number = k === 0
            ? 0
            : Math.max(ROOTED, (k - 1) / (size - 2)) * end;
          const [x, y, z]: number[] = [0, 1, 2].map(
            (axis: number): number => readHumanHairLine(line, 3, t, axis) - line[axis]!,
          );
          const along: number = (1 -
            c!) *
            (x! * normal[0]! +
            y! * normal[1]! +
            z! * normal[2]!);
          const moved: readonly number[] = [
            c! * x! + s! * (normal[1]! * z! - normal[2]! * y!) + along * normal[0]!,
            c! * y! + s! * (normal[2]! * x! - normal[0]! * z!) + along * normal[1]!,
            c! * z! + s! * (normal[0]! * y! - normal[1]! * x!) + along * normal[2]!,
          ];
          for (let axis: number = 0; axis < 3; ++axis)
            point[axis] =
              line[axis]! + step[axis]! - out * normal[axis]! + moved[axis]!;
          if (hair > 0 || k > 0) skin.clear(point, 0, k < 2 ? 0 : 0.0005);
          for (let axis: number = 0; axis < 3; ++axis)
            path[3 * (size * hair +
            k) +
            axis] = point[axis]!;
          radii[points * i +
            size * hair +
            k] =
            k === size - 1 || hair > 0 && k === 0 ? 0 : share * readHumanHairLine(widths, 1, t, 0) / each;
        }
      }
      for (let k: number = size * each; k < points; ++k) {
        for (let axis: number = 0; axis < 3; ++axis)
          path[3 * k +
          axis] = path[3 * (size * each -
          1) +
          axis]!;
        radii[points * i + k] = 0;
      }
    }

    /** Way along a rope at which hair of a place joins it, metres. */
    function joinOf(lead: IHumanHairLead, lock: ILock, along: number): number {
      return lead.row ? along * lock.held : 0;
    }

    /** Distance of a follicle from the hairline or the nearest part, metres. */
    function bareOf(i: number, at: ArrayLike<number>): number {
      const size: number = AutoMovieGeometryMath.hypot(
        starts[3 * i]!,
        starts[3 * i + 1]!,
        starts[3 * i + 2]!,
      );
      return Math.min(roots.edges[i]!, ...parts.map((
        line: readonly AutoMovieVector3Tuple[],
      ): number =>
        size * measureHumanHairPart(line, [at[0]!, at[1]!, at[2]!])));
    }

    /**
     * Draw the hair around a follicle to the base of its rope or on to its tie.
     * One hair has points for a whole braid or tail, so it is laid as several short
     * ones side by side, joined by links without width.
     */
    function coat(
      i: number, lead: IHumanHairLead, lock: ILock, joined: number, side: readonly number[], radius: number, own: IHumanHairRandom,
    ): void {
      const start: number = 3 * points * i;
      const steps: number = Math.min(points, lead.tie === -1 ? STEPS : WAY);
      const each: number = Math.floor(points / steps);
      const root: Float64Array = new Float64Array(3);
      const point: Float64Array = new Float64Array(3);
      // The hairs together are as wide as those that the follicle stands for. Where it
      // stands for one, at a hairline or a part, few are laid and the scalp shows.
      const half: number = lead.tie === -1
        ? Math.min(THIN, radius / ROOTS / each * 2)
        : Math.min(FINE, Math.max(LEAST, radius / each));
      const laid: number = lead.tie === -1
        ? each
        : Math.min(each, Math.floor(radius / half + own.next()));
      let from: number = joined;
      let base: ILock = lock;
      let far: number = 0;
      singles[i] = 1;
      for (let k: number = 0; k < points; ++k) {
        const hair: number = Math.min(each - 1, Math.floor(k / steps));
        const step: number = Math.min(steps - 1, k - steps * hair);
        if (step === 0) {
          for (let axis: number = 0; axis < 3; ++axis)
            root[axis] =
              starts[3 * i +
              axis]! + (hair === 0 ? 0 : 0.0035 * own.signed());
          const size: number = AutoMovieGeometryMath.hypot(
            root[0]!,
            root[1]!,
            root[2]!,
          );
          const aim: number[] = [
            root[0]! / size,
            root[1]! / size,
            root[2]! / size,
          ];
          if (hair > 0) {
            const skin: number = shell.radius(aim[0]!, aim[1]!, aim[2]!);
            for (let axis: number = 0; axis < 3; ++axis)
              root[axis] = aim[axis]! * skin;
          }
          // Hair beyond the edge of a section belongs to the next rope.
          let least: number = Infinity;
          let leastIndex: number = Infinity;
          const sides: readonly number[] = hair === 0 ? side : sidesOf(aim);
          if (lead.row) {
            const rowIndex: number | undefined = rowLocks.get(lead);
            if (rowIndex !== undefined) {
              const other: ILock = lockAt(rowIndex);
              const { distance, along }: ReturnType<typeof measureHumanHairWay> = measureHumanHairWay(
                other.lead,
                aim,
              );
              least = distance;
              base = other;
              from = joinOf(lead, other, along);
            }
          } else {
            const cx: number = cellCoord(aim[0]!);
            const cy: number = cellCoord(aim[1]!);
            const cz: number = cellCoord(aim[2]!);
            const maxRing: number = Math.max(
              cx,
              LOCK_GRID - 1 - cx,
              cy,
              LOCK_GRID - 1 - cy,
              cz,
              LOCK_GRID - 1 - cz,
            );
            for (let r: number = 0; r <= maxRing; ++r) {
              const x0: number = Math.max(0, cx - r);
              const x1: number = Math.min(LOCK_GRID - 1, cx + r);
              const y0: number = Math.max(0, cy - r);
              const y1: number = Math.min(LOCK_GRID - 1, cy + r);
              const z0: number = Math.max(0, cz - r);
              const z1: number = Math.min(LOCK_GRID - 1, cz + r);
              for (let gz: number = z0; gz <= z1; ++gz) {
                const zEdge: boolean = gz === cz - r || gz === cz + r;
                for (let gy: number = y0; gy <= y1; ++gy) {
                  const yzEdge: boolean = zEdge || gy === cy - r || gy === cy + r;
                  for (let gx: number = x0; gx <= x1; ++gx) {
                    if (!yzEdge && gx !== cx - r && gx !== cx + r) continue;
                    const bucket: readonly number[] = bucketAt(gx, gy, gz);
                    for (let b: number = 0; b < bucket.length; ++b) {
                      const index: number = bucket[b]!;
                      const other: IOwner = owners[index]!;
                      if (!meets(other, sides, lead)) continue;
                      const distance: number = AutoMovieGeometryMath.hypot(
                        aim[0]! - other.lead.root[0]!,
                        aim[1]! - other.lead.root[1]!,
                        aim[2]! - other.lead.root[2]!,
                      );
                      if (distance > least || (distance === least && index >= leastIndex)) continue;
                      least = distance;
                      leastIndex = index;
                    }
                  }
                }
              }
              if (least < Infinity) {
                let nextBound: number = Infinity;
                if (cx - r > 0) nextBound = Math.min(nextBound, aim[0]! - (-1 + (cx - r) * LOCK_CELL));
                if (cx + r < LOCK_GRID - 1) nextBound = Math.min(nextBound, (-1 + (cx + r + 1) * LOCK_CELL) - aim[0]!);
                if (cy - r > 0) nextBound = Math.min(nextBound, aim[1]! - (-1 + (cy - r) * LOCK_CELL));
                if (cy + r < LOCK_GRID - 1) nextBound = Math.min(nextBound, (-1 + (cy + r + 1) * LOCK_CELL) - aim[1]!);
                if (cz - r > 0) nextBound = Math.min(nextBound, aim[2]! - (-1 + (cz - r) * LOCK_CELL));
                if (cz + r < LOCK_GRID - 1) nextBound = Math.min(nextBound, (-1 + (cz + r + 1) * LOCK_CELL) - aim[2]!);
                if (nextBound > least) break;
              }
            }
            if (leastIndex !== Infinity) {
              base = lockAt(leastIndex);
              from = 0;
            }
          }
          // Beyond a part no lock leads to the same tie, so the hair stands at the follicle.
          if (least === Infinity)
            for (let axis: number = 0; axis < 3; ++axis)
            root[axis] = starts[3 * i +
            axis]!;
          // It joins the rope where that passes by, and not all of it at one point.
          far = 0.004;
          let nearest: number = Infinity;
          for (
            let on: number = far;
            on <= Math.max(0.012, lead.width);
            on += 0.002
          ) {
            const gap: number = AutoMovieGeometryMath.hypot(
              readHumanHairLine(base.path, 3, (from + on) / base.span, 0) - root[0]!,
              readHumanHairLine(base.path, 3, (from + on) / base.span, 1) - root[1]!,
              readHumanHairLine(base.path, 3, (from + on) / base.span, 2) - root[2]!,
            );
            if (gap < nearest) {
              nearest = gap;
              far = on;
            }
          }
          far += 0.003;
        }
        // The link to a root has no width, so the hair has its own just behind it.
        const t: number = lead.tie === -1
          ? step / (steps - 1)
          : step === 0
            ? 0
            : Math.max(ROOTED, (step - 1) / (steps - 2));
        const into: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, t);
        // Toward a tie it runs beside its lock and closes up to it on the way.
        const arc: number = base.held * t;
        for (let axis: number = 0; axis < 3; ++axis)
          point[axis] = lead.tie === -1
            ? (1 - into) * root[axis]! + into * readHumanHairLine(base.path, 3, (from + far) / base.span, axis)
            : readHumanHairLine(base.path, 3, arc / base.span, axis) + (1 - 0.85 * t) * (root[axis]! - base.path[axis]!);
        shell.clear(point, 0, 0.0006 + 0.0006 * t);
        for (let axis: number = 0; axis < 3; ++axis)
          positions[start +
            3 * k +
            axis] =
            (k === 0 ? starts[3 * i + axis]! : point[axis]!) + centre[axis]!;
        radii[points * i +
          k] =
          k >= steps * laid || hair > 0 && step === 0 ? 0 : half * (step === steps - 1 ? 0 : 1);
      }
    }

    /** Wind a hair about the tie of a loose tail. */
    function wrap(
      i: number,
      tie: IAutoMovieHumanHairTie,
      tail: ITail,
      radius: number,
      own: IHumanHairRandom,
    ): void {
      const start: number = 3 * points * i;
      const around: number = tie.radius / 1000 * (1.12 + 0.12 * own.next());
      const on: number = 0.012 * own.signed();
      const spin: number = 2 * Math.PI * own.next();
      const point: Float64Array = new Float64Array(3);
      for (let k: number = 0; k < points; ++k) {
        // The first point stays at the follicle, and nothing is drawn on the way.
        const t: number = Math.max(0, k - 1) / (points - 2);
        const share: number = Math.max(0, on + 0.004 * t) / tail.length;
        const back: number = Math.min(0, on);
        const turn: number = spin + 2.2 * Math.PI * t;
        const [a, b]: number[] = [
          around * AutoMovieGeometryMath.cos(turn),
          around * AutoMovieGeometryMath.sin(turn),
        ];
        for (let axis: number = 0; axis < 3; ++axis) {
          const ahead: number = (readHumanHairLine(tail.line, 3, 0.01 / tail.length, axis) -
            tail.line[axis]!) /
            0.01;
          point[axis] = k === 0 ? starts[3 * i + axis]! : readHumanHairLine(tail.line, 3, share, axis) + back * ahead +
            a * readHumanHairLine(tail.frames, 6, share, axis) + b * readHumanHairLine(tail.frames, 6, share, axis + 3);
        }
        if (k > 0) shell.clear(point, 0, 0.001);
        for (let axis: number = 0; axis < 3; ++axis)
          positions[start +
          3 * k +
          axis] = point[axis]! + centre[axis]!;
        radii[points * i +
          k] =
          k < 2 ? 0 : Math.min(0.0006, radius) * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.9, 1, t));
      }
      singles[i] = 1;
      massed[i] = 0;
    }

    /** Offsets of a hair across a tail at a way behind its tie. */
    function across(
      tie: IAutoMovieHumanHairTie, strand: number, u: number, v: number, on: number, whole: number = 1,
    ): readonly [number, number] {
      const tight: number = tie.radius / 1000;
      const full: number = tie.tail / 1000;
      if (tie.rope !== null && tie.bun === null) {
        const [a, b]: readonly [number, number] = plaitHumanHair(
          tie.rope,
          strand % tie.rope.strands,
          u,
          v,
          on,
          0,
        );
        const into: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.02, on);
        const thin: number = 1 - 0.4 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.85, 1, on / whole);
        return [
          (1 - into) * tight * u + into * thin * a,
          (1 - into) * tight * v + into * thin * b,
        ];
      }
      if (tie.bun !== null) {
        const size: number = tight +
          (full -
          tight) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.03, on);
        return [size * u, size * v];
      }
      const share: number = on / whole;
      const size: number = (tight +
        (full -
        tight) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.07, on)) *
        (1 -
        0.5 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.6, 1, share));
      return [size * u, size * v];
    }
  }
}

/** Private strand data for the last unsplit straight cut. */
interface ICrop {
  readonly points: number;
  readonly fibre: number;
  readonly traits: (IStrandTraits | undefined)[];
  readonly roots: Float64Array;
  readonly bends: Float64Array;
  readonly widths: Float32Array;
}

/** Choices that do not change as a short free hair grows. */
interface IStrandTraits {
  readonly tone: number;
  readonly loose: boolean;
  readonly spin: number;
  readonly cut: number;
  readonly baby: boolean;
  readonly alone: boolean;
  readonly inside: number;
  readonly radius: number;
  readonly edgeOut: boolean;
  readonly weights: number[];
  readonly layer: number;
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

/** A visible lock chosen on the scalp before it grows to length. */
interface IOwner {
  readonly lead: IHumanHairLead;
  readonly sides: readonly number[];
  readonly follicle: number | null;
}

/** A neighbour on the unit scalp, independent of its eventual path. */
interface IAdjacent {
  readonly index: number;
  readonly distance: number;
  readonly along: number;
}

/** Whether a lock can lead hair of these sides and this lead. */
function meets(
  lock: Pick<ILock, "lead" | "sides">,
  sides: readonly number[],
  lead: IHumanHairLead,
): boolean {
  if (lock.lead.tie !== lead.tie || lock.lead.rope !== lead.rope ||
      (lead.tie !== -1 && mirrorOf(lock.lead) !== mirrorOf(lead))) return false;
  for (let i: number = 0; i < lock.sides.length; ++i)
    if (!(lock.sides[i]! * sides[i]! >= 0)) return false;
  return true;
}

/** One number for the sides of all parts, each three times the weight of the next. */
function sumOf(sides: readonly number[]): number {
  return sides.reduce(
    (sum: number, value: number): number => 3 * sum + value,
    0,
  );
}

/** Zero when a gathered lock ends at the tie as it is written, one at its twin. */
function mirrorOf(lead: IHumanHairLead): 0 | 1 {
  const { ways }: IHumanHairLead = lead;
  return ways[ways.length - 2]! < -1e-3 ? 1 : 0;
}

/** Opens the choice at a whorl apart from the growth. */
const WHORL: number = 0x51ed270b;

/** Follicles among which the visible locks are chosen. */
const POOL: number = 4096;

/** Cubic grid cells per axis over the unit head sphere for nearest-lock lookup. */
const LOCK_GRID: number = 16;
const LOCK_CELL: number = 2 / LOCK_GRID;
const LOCK_EPS: number = 1e-9;

/** Points of a lock's middle line. */
const LINE: number = 56;

/** Length over which a gathered lock looks for its tie, metres. */
const TIED: number = 0.4;

/** Hair shorter than this is shaved, metres. */
const SHAVED: number = 0.0004;

/** ESTIMATE: length to which the hair under a level cut is clipped, metres. */
const CLIPPED: number = 0.003;

/**
 * ESTIMATE: lengths (scaled by head height over `HUMAN_HAIR_SOURCE_HEIGHT`) controlling
 * core massing (`SHORT`) and transition from pure tapered ribbons (`RIBBON_UNTIL`) to
 * lock strips (`CARD_FULL`), keeping short cuts off wide rectangular cards.
 */
const SHORT: number = 0.025;
const RIBBON_UNTIL: number = 0.055;
const CARD_FULL: number = 0.072;

/** ESTIMATE: share of a full head's hairs under which each is seen by itself, and a card would close the scalp. */
const THIN_HAIR: number = 0.5;

/** ESTIMATE: farthest swing of a lock aside, metres. More of it lays neighbouring strips across each other. */
const SWING: number = 0.002;

/** Turn the visible last third of a level-cut hair about the level tangent round the head. */
function turnVisibleEnd(path: Float64Array, turn: number): void {
  const last: number = path.length / 3 - 1;
  const bent: number = Math.max(1, Math.round(last / 3));
  const start: number = Math.max(1, last - bent + 1);
  const count: number = last - start + 1;
  // Save original chord vectors from `start - 1` onward before updating positions in place.
  const chords: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const k: number = start + i;
    chords[3 * i] = path[3 * k]! - path[3 * k - 3]!;
    chords[3 * i + 1] = path[3 * k + 1]! - path[3 * k - 2]!;
    chords[3 * i + 2] = path[3 * k + 2]! - path[3 * k - 1]!;
  }
  for (let i: number = 0; i < count; ++i) {
    const k: number = start + i;
    const px: number = path[3 * k - 3]!;
    const py: number = path[3 * k - 2]!;
    const pz: number = path[3 * k - 1]!;
    const away: number = Math.max(1e-6, AutoMovieGeometryMath.hypot(px, pz));
    const ax: number = pz / away;
    const az: number = -px / away;
    const angle: number = turn * (i + 1) / count;
    const c: number = AutoMovieGeometryMath.cos(angle);
    const s: number = AutoMovieGeometryMath.sin(angle);
    const hx: number = chords[3 * i]!;
    const hy: number = chords[3 * i + 1]!;
    const hz: number = chords[3 * i + 2]!;
    const dot: number = (1 - c) * (ax * hx + az * hz);
    path[3 * k] = px + (c * hx - s * az * hy + dot * ax);
    path[3 * k + 1] = py + (c * hy + s * (az * hx - ax * hz));
    path[3 * k + 2] = pz + (c * hz + s * ax * hy + dot * az);
  }
}

/** ESTIMATE: spread of the waves of neighbouring locks, radians, a twelfth of a turn to either side. */
const AGREED: number = 0.5;

/** Most half width of a hair of a wide curl, metres. */
const CURL: number = 0.0008;

/** Share of the hairs of a tail that only draw the skin's hair to it. */
const COAT: number = 0.4;

/** Share of the hairs of a rope that do. */
const ROOTS: number = 0.55;

/** ESTIMATE: most half width of such a hair, which shows by itself on bare scalp beside a rope, metres. */
const THIN: number = 0.00014;

/** Way from the hairline or a part over which more of the gathered hair is fine, metres. */
const RIM: number = 0.01;

/** Share of the hairs there that end at their tie. */
const RIMMED: number = 0.6;

/** Points of a hair that ends at the base of a rope. */
const STEPS: number = 6;

/** Most half width of a hair behind its tie, share of the thickness there. */
const BOUND: number = 0.035;

/** Points of a hair that ends at a tie. */
const WAY: number = 10;

/** Share of the way to a tie after which such a hair has its width. */
const ROOTED: number = 0.01;

/** Most half width of a hair that lies on the head by itself, metres. */
const FINE: number = 0.0003;

/** Least half width of such a hair toward a tie, two real ones side by side, metres. */
const LEAST: number = 0.00006;

/** Share of the hairs of a tail that are wound about its tie. */
const WRAP: number = 0.025;

/** Shortest wave that a flat strip of hair can follow, metres. */
const STRIP: number = 0.06;

/** Half of the thickness of the hair over a lock's middle, metres. */
const DEPTH: number = 0.005;

/**
 * ESTIMATE: breadth of a gathered lock over the breadth of its follicles. Hairs of
 * 67 um at 200 on a square centimetre fill 0.11 of it when packed without a gap,
 * and lie looser.
 */
const PACKED: number = 0.28;
