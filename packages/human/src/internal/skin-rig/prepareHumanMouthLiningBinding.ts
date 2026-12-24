import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_FLOOR } from "./HUMAN_MOUTH_FLOOR";
import { prepareHumanOcclusalHeight } from "./prepareHumanOcclusalHeight";

/**
 * Prepare where a point of the mouth's lining is bound.
 *
 * The occlusal plane is the contact line carried back from the vestibule's
 * front wall along the cant; above it the lining lies on the maxilla, below it
 * on the mandible. The mucosa the bone carries is bound to it: past the fornix
 * on the point's side of the plane, the upper fornix's height over the contact
 * line or the lower fornix's depth under it at the midline, and inside the
 * arch on that side behind its lingual faces, or over the attached gum.
 * Gray's mouth grounds both: the vestibule's lining is reflected from
 * the lips and cheeks to the gum over each alveolar arch, the gums are "closely
 * connected to the periosteum of the alveolar processes", and the hard
 * palate's periosteum and mucous membrane "are intimately adherent". Lining
 * bound above the plane has none of the jaw. The bed of the lower gum and the
 * lining before the incisors' lingual faces are all the jaw's. The rest is the
 * floor of the mouth and the soft tissue beside it, of which the jaw's share
 * falls towards the throat (`HUMAN_MOUTH_FLOOR`), as in the skin beneath it.
 * The share runs from the one to the other within `FADE` lengths of the arch. The lining of
 * the vestibule, between the lips and cheeks and the arches' outer faces, and
 * the cheeks' behind the last molars, is free: the skin's preparation fills it
 * harmonically from its bounds and the lips' rims (`fillHumanMouthLining`).
 *
 * Each arch's lingual line runs through its teeth's lingual faces at their
 * cervical lines, the crown's neck half its labiolingual depth inside the arch
 * (`IAutoMovieHumanToothPlacement.out`), from the midline back to the last
 * molar; the teeth's own placements give its depths.
 *
 * Reference: H. Gray, Anatomy of the Human Body, 20th ed., Lea & Febiger, 1918,
 * section XI.2a "The Mouth" (public domain).
 *
 * @param mouth The mouth, millimetres.
 * @returns For a point in millimetres, the jaw's share of the mucosa on its
 *   side of the plane, and whether that mucosa is bound.
 */
export function prepareHumanMouthLiningBinding(
  mouth: IAutoMovieHumanOralAnatomy,
): (point: readonly [number, number, number]) => {
  share: number;
  bound: boolean;
} {
  const teethInput: readonly IAutoMovieHumanToothPlacement[] = mouth.teeth;
  const upper: Float64Array = lingualLine(teethInput, "upper");
  const lower: Float64Array = lingualLine(teethInput, "lower");
  const contact: Float64Array = Float64Array.from(mouth.contact);
  const height: ReturnType<typeof prepareHumanOcclusalHeight> =
    prepareHumanOcclusalHeight(mouth, contact);
  const vestibuleY: number = mouth.vestibule.y;
  const vestibuleUp: number = mouth.vestibule.up;
  const vestibuleDown: number = mouth.vestibule.down;
  const fornixUp: number = vestibuleY + vestibuleUp - contact[0]!;
  const fornixDown: number = contact[0]! - (vestibuleY - vestibuleDown);
  // The gum spans each neck along the dental arch. The global fornix
  // height is reached only at the incisors. A molar's own cervical line
  // sets the local limit. Across the arch the lining stands a mucosa
  // outside the gum, which itself adds half a mucosa on either side of
  // the neck (humanGingiva). Both edges of the palatal span must follow
  // the same bone, including its buccal edge over the attached gum.
  const cover: number = HUMAN_MOUTH_PRIOR_MUCOSA / 2;
  const clearance: number = cover + HUMAN_MOUTH_PRIOR_MUCOSA;
  const upperTeeth: Float64Array = packTeeth(teethInput, "upper", clearance);
  const lowerTeeth: Float64Array = packTeeth(teethInput, "lower", clearance);
  const arch: IArch | null = measureLowerArch(teethInput);
  const floor: (x: number) => number = prepareFloor(arch);
  // Without a lower arch there is no bed.
  const fade: number = FADE * (arch?.length ?? 1);
  const lingual: number = lower.length > 0 ? lower[0]! : -Infinity;

  return (point: readonly [number, number, number]): {
    share: number;
    bound: boolean;
  } => {
    const px: number = point[0];
    const py: number = point[1];
    const z: number = Math.abs(point[2]);
    const rise: number = py - height(px, z);
    if (rise >= 0)
      return {
        share: 0,
        bound:
          rise >= fornixUp ||
          inside(upper, px, z) ||
          attached(upperTeeth, px, py, z, true),
      };
    const soft: number = px >= lingual ? 1 : floor(px);
    const bed: number =
      soft === 1
        ? 1
        : 1 - AutoMovieGeometryUnitStepOperations.smootherstepClamped(bedDistance(lowerTeeth, px, py, z) / fade);
    return {
      share: soft + bed * (1 - soft),
      bound:
        -rise >= fornixDown ||
        inside(lower, px, z) ||
        attached(lowerTeeth, px, py, z, false),
    };
  };
}

/**
 * Distance of a point from the bed of the lower gum, millimetres. The bed
 * reaches a mucosa past the gum, which covers `HUMAN_MOUTH_PRIOR_GINGIVA`
 * beyond each neck.
 */
function bedDistance(
  packed: Float64Array,
  x: number,
  y: number,
  z: number,
): number {
  let least: number = Infinity;
  for (let i: number = 0; i < packed.length; i += 9) {
    const dx: number = x - packed[i]!;
    const dz: number = z - packed[i + 2]!;
    const along: number =
      Math.abs(dx * packed[i + 3]! + dz * packed[i + 4]!) - packed[i + 7]!;
    const out: number =
      Math.abs(dx * packed[i + 5]! + dz * packed[i + 6]!) - packed[i + 8]!;
    const down: number =
      packed[i + 1]! -
      (HUMAN_MOUTH_PRIOR_GINGIVA + HUMAN_MOUTH_PRIOR_MUCOSA) -
      y;
    least = Math.min(
      least,
      Math.hypot(Math.max(0, along), Math.max(0, out), Math.max(0, down)),
    );
  }
  return least;
}

/** The lower dental arch along the mouth's depth, millimetres. */
interface IArch {
  /** The incisors' edge. */
  front: number;

  /** From that edge to the back of the last molar. */
  length: number;
}

function measureLowerArch(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): IArch | null {
  const lower: readonly IAutoMovieHumanToothPlacement[] = teeth.filter(
    (t: IAutoMovieHumanToothPlacement): boolean =>
      t.jaw === "lower" && t.neck[2] > 0,
  );
  const first: IAutoMovieHumanToothPlacement | undefined = lower[0];
  const last: IAutoMovieHumanToothPlacement | undefined =
    lower[lower.length - 1];
  if (first === undefined || last === undefined) return null;
  const front: number = first.neck[0] + first.axis[0] * first.crown.height;
  const back: number =
    last.neck[0] - (Math.abs(last.along[0]) * last.crown.width) / 2;
  return { front, length: front - back };
}

/** The jaw's share of the mouth's floor at a depth `x`, millimetres. */
function prepareFloor(arch: IArch | null): (x: number) => number {
  if (arch === null) return (): number => 1;
  const { front, length }: IArch = arch;
  return (x: number): number => {
    const depth: number = (front - x) / length;
    let [from, share]: readonly [number, number] = HUMAN_MOUTH_FLOOR[0]!;
    if (depth <= from) return share;
    for (const [to, next] of HUMAN_MOUTH_FLOOR) {
      if (depth < to)
        return share + ((next - share) * (depth - from)) / (to - from);
      from = to;
      share = next;
    }
    return share;
  };
}

function packTeeth(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  jaw: "upper" | "lower",
  clearance: number,
): Float64Array {
  let count: number = 0;
  for (let i: number = 0; i < teeth.length; ++i) {
    const t: IAutoMovieHumanToothPlacement = teeth[i]!;
    if (t.jaw === jaw && t.neck[2] > 0) ++count;
  }
  const packed: Float64Array = new Float64Array(9 * count);
  let o: number = 0;
  for (let i: number = 0; i < teeth.length; ++i) {
    const t: IAutoMovieHumanToothPlacement = teeth[i]!;
    if (t.jaw !== jaw || t.neck[2] <= 0) continue;
    packed[o] = t.neck[0];
    packed[o + 1] = t.neck[1];
    packed[o + 2] = t.neck[2];
    packed[o + 3] = t.along[0];
    packed[o + 4] = t.along[2];
    packed[o + 5] = t.out[0];
    packed[o + 6] = t.out[2];
    packed[o + 7] = t.crown.width / 2 + HUMAN_MOUTH_PRIOR_MUCOSA;
    packed[o + 8] = t.crown.depth / 2 + clearance;
    o += 9;
  }
  return packed;
}

function attached(
  packed: Float64Array,
  x: number,
  y: number,
  z: number,
  upperJaw: boolean,
): boolean {
  for (let i: number = 0; i < packed.length; i += 9) {
    const dx: number = x - packed[i]!;
    const dz: number = z - packed[i + 2]!;
    if (Math.abs(dx * packed[i + 3]! + dz * packed[i + 4]!) > packed[i + 7]!)
      continue;
    if (Math.abs(dx * packed[i + 5]! + dz * packed[i + 6]!) > packed[i + 8]!)
      continue;
    if (upperJaw ? y >= packed[i + 1]! : y <= packed[i + 1]!) return true;
  }
  return false;
}

/**
 * An arch's lingual line, `[x, z]` pairs from the midline back on the right,
 * its first on the midline at the central incisors' lingual faces' depth.
 */
function lingualLine(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  jaw: "upper" | "lower",
): Float64Array {
  const faces: number[][] = teeth
    .filter(
      (t: IAutoMovieHumanToothPlacement): boolean =>
        t.jaw === jaw && t.neck[2] > 0,
    )
    .map((t: IAutoMovieHumanToothPlacement): number[] => [
      t.neck[0] - (t.out[0] * t.crown.depth) / 2,
      t.neck[2] - (t.out[2] * t.crown.depth) / 2,
    ]);
  if (faces.length === 0) return new Float64Array(0);
  return Float64Array.from([faces[0]![0]!, 0, ...faces.flat()]);
}

/**
 * Whether a point at depth `x` and lateral distance `z` lies inside an arch:
 * behind its front, ahead of its last tooth and nearer the midline than its
 * lingual line at that depth.
 */
function inside(line: Float64Array, x: number, z: number): boolean {
  const count: number = line.length / 2;
  if (count < 2 || x > line[0]! || x < line[2 * count - 2]!) return false;
  for (let k: number = 1; k < count; ++k) {
    const x0: number = line[2 * k - 2]!;
    const x1: number = line[2 * k]!;
    if (x < x1) continue;
    const t: number = x0 - x1 > 1e-9 ? (x0 - x) / (x0 - x1) : 1;
    return z < line[2 * k - 1]! + t * (line[2 * k + 1]! - line[2 * k - 1]!);
  }
  return false;
}

/**
 * Way from the lower gum's bed to the free floor, in lengths of the lower arch.
 *
 * Derived: the arch travels a way `m` against the soft floor as the jaw opens.
 * Lining at a distance `d` from it stays ahead of it where its share of the jaw
 * is at least `1 - d / m`. The smoothstep keeps that where the way is at least
 * `m` times its greatest slope from the start, 1.2. A last molar 54 mm from the
 * jaw's joint travels 34 mm over the joint's 37 degrees, 0.8 of an arch of 43 mm,
 * which asks for 0.96.
 *
 * ESTIMATE: the rest, for the gum behind that molar, which travels farther.
 */
const FADE: number = 1.1;
