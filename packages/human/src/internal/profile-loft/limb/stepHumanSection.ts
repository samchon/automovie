import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { roundHumanSection } from "./roundHumanSection";
import { roundHumanTrunkSection } from "./roundHumanTrunkSection";
import type { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

const COS: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos }) => cos);
const SIN: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ sin }) => sin);

/**
 * Section one step nearer to a breadth, a depth and a tape.
 *
 * The calliper and the tape were laid over the muscles, so both are read from the skin that carries them. The breadth
 * and the depth set the axes, and what the tape has left over goes into the corners, which move neither of the two.
 *
 * @param behind Half depth behind the bones where the median sets it, and how much farther back the median takes it now, in
 *   millimetres. The front alone then gives the rest of the depth.
 * @param radii The skin of the section with its swellings, at `0..359` degrees.
 * @param size The breadth and the depth that were asked for, in millimetres, at least one of them.
 * @param error How much longer than the tape round the skin the one that was asked for is.
 * @param last A section that has stood at the limit of its corners and wants to pass it gives up its size.
 * @param outline The family of curves whose corners are being fitted.
 */
export function stepHumanSection(
  { radius, ratio, square, held }: ISection, behind: readonly [half: number, more: number] | null,
  radii: ArrayLike<number>, size: readonly [number | undefined, number | undefined], error: number, last: boolean,
  outline: typeof roundHumanSection = roundHumanSection,
  known?: {
    readonly drawn?: number; readonly breadth?: number; readonly depth?: number; readonly radial?: Float64Array;
    readonly side?: number; readonly wall?: shapeHumanLimb.ISample["wall"];
  },
): ISection {
  const [breadth, depth]: [number, number] = [
    known?.breadth ?? spanHumanSkin(radii, 0),
    known?.depth ?? spanHumanSkin(radii, 90),
  ];
  const [across, ahead]: [number, number] = [
    2 * radius / (1 + ratio),
    2 * radius * ratio / (1 + ratio),
  ];
  const [half, moved]: readonly [number, number] = behind ?? [ahead, 0];
  // A round section takes a quarter turn of tape for each millimetre of its breadth and of its depth.
  const rest: number = 2 * error / Math.PI;
  const lay = (
    [wide, deep]: readonly [number, number],
  ): Omit<ISection, "square" | "held"> => {
    const next: readonly [number, number] = [
      Math.max(LOSS * across, across + (wide - breadth) / 2),
      Math.max(
        LOSS * ahead,
        ahead + (deep - depth - moved) / (behind === null ? 2 : 1),
      ),
    ];
    return { radius: (next[0] + next[1]) / 2, ratio: next[1] / next[0] };
  };
  // Beside one of the two the tape sizes the other.
  if (size[0] === undefined)
    return { ...lay([breadth + rest - (size[1]! - depth), size[1]!]), square, held };
  if (size[1] === undefined)
    return { ...lay([size[0], depth + rest - (size[0] - breadth)]), square, held };
  const hold = (): ISection => {
    // The tape sizes the section, and the two keep the proportion that was asked for.
    const share: number = size[1]! / size[0]!;
    const wider: number = (rest + depth - share * breadth) / (1 + share);
    return {
      ...lay([breadth + wider, depth + rest - wider]),
      square,
      held: true,
    };
  };
  // Once corners are held, the tape-only update never reads the corner derivative.
  if (held) return hold();
  // A measured trunk can require a fuller quadrant than an ordinary
  // limb. Keep the derivative probe strictly inside the rectangular
  // limit of the outline, including at the last feasible corner.
  const most = outline === roundHumanTrunkSection ? Math.SQRT2 - 1 - TRIAL : HUMAN_SQUARE_LIMITS[1];
  const delta = square >= most ? -TRIAL : TRIAL;
  const target: readonly [number, number] = [size[0], size[1]];
  const change: number = (rest - (size[0] + size[1] - breadth - depth)) * Math.PI / 2;
  const suggest = (increment: number): ISection => {
    const wanted: number = square + increment;
    const near: number = Math.min(most, Math.max(HUMAN_SQUARE_LIMITS[0], wanted));
    if (!(last && square === near && near !== wanted))
      return { ...lay(target), square: near, held };
    return hold();
  };
  if (known?.radial && (outline === roundHumanSection || outline === roundHumanTrunkSection)) {
    const wide = (size[0] - breadth) / (2 * across);
    const deep = (size[1] - depth - moved) / ((behind === null ? 2 : 1) * ahead);
    const back = behind === null ? deep : moved / half;
    // Radius, horizontal response and corner slope use the same
    // exponent or quartic root. Read the active ray only once.
    const response = wide || deep || back ? { radius: 0, horizontal: 0 } : undefined;
    const slope = outline(square, true, response);
    const growth = (vertical: number): number =>
      response!.radius * (vertical + (wide - vertical) * response!.horizontal);
    let rate: number = 0;
    const g: Float64Array = known.radial;
    const wall = known.wall;
    const mean = (wide * across + deep * ahead) / 2;
    const shift = -(known.side ?? 0) * mean;
    const span = wall?.limit === undefined ? wide * across - shift : wall.limit * mean;
    let axes = 0;
    // For a rounded minimum R of a bare ray and wall W, the
    // derivative in the ray is sqrt((W-R)/width) inside the blend.
    // Carry the centre and the compliant corner through the same
    // active hull edges, including those bridging an indentation.
    const outward = (d: number): number => {
      const weight = g[d]!;
      if (!wall || !weight || !(wall.width > 0)) return weight;
      const cosine = COS[d]!;
      const gap = wall.distance / cosine - radii[d]!;
      if (gap >= wall.width) return weight;
      const share = Math.sqrt(Math.max(0, gap / wall.width));
      axes += weight * (1 - share) * (shift / cosine - share * span);
      return weight * share;
    };
    const side = outward(0);
    axes += (side + g[180]!) * wide * across + g[90]! * deep * ahead + g[270]! * back * half;
    for (let d: number = 1; d < 90; ++d) {
      const x: number = COS[d]! / across;
      const y: number = SIN[d]!;
      const forward = outward(d) + g[180 - d]!;
      const backward = g[180 + d]! + outward(360 - d);
      if (!forward && !backward) continue;
      const front: number = slope(x, y / ahead);
      const gain = response ? growth(deep) : 0;
      const rear: number = half === ahead ? front : slope(x, y / half);
      rate += front * forward + rear * backward;
      if (response)
        axes += gain * forward + (half === ahead && back === deep ? gain : growth(back)) * backward;
    }
    // A collinear or nonpositive section has no differentiable support.
    if (rate > 0 && Number.isFinite(axes)) return suggest((error - axes) / rate);
  }
  const now = outline(square);
  const TRIAL_RADII: Float64Array = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
  const trial = outline(square + delta);
  const invAcross: number = 1 / across;
  const invHalf: number = 1 / half;
  const invAhead: number = 1 / ahead;
  // Marks are asymmetric, but the change to the underlying corner
  // at a fixed axis pair is shared by both sides of the tape.
  for (let d: number = 0; d <= 90; ++d) {
    const x: number = COS[d]! * invAcross;
    const y: number = SIN[d]! * invAhead;
    const after: number = trial(x, y);
    const before: number = now(x, y);
    TRIAL_RADII[d] = radii[d]! + after - before;
    // At 90 and 270 degrees the reflection is the same ray.
    if (d !== 90) TRIAL_RADII[180 - d] = radii[180 - d]! + after - before;
    if (d === 0) continue;
    const rear: number = SIN[d]! * invHalf;
    const backAfter: number = half === ahead ? after : trial(x, rear);
    const backBefore: number = half === ahead ? before : now(x, rear);
    TRIAL_RADII[180 + d] = radii[180 + d]! + backAfter - backBefore;
    if (d !== 90) TRIAL_RADII[360 - d] = radii[360 - d]! + backAfter - backBefore;
  }
  const more: number = tapeHumanSkin(TRIAL_RADII);
  return suggest(change * delta / (more - (known?.drawn ?? tapeHumanSkin(radii))));
}
/** Trial share by which the corners stand out, to read how much tape they take. */
const TRIAL: number = 0.01;

/** A half axis under the swellings loses no more than this share in one step. */
const LOSS: number = 0.5;

/** Outline of a section under its swellings. */
interface ISection {
  /** Mean of the half breadth and the half depth before the bones, in millimetres. */
  readonly radius: number;
  /** Depth against breadth. */
  readonly ratio: number;
  readonly square: number;
  /** The tape sizes the section, which keeps its corners and the proportion of the breadth and the depth. */
  readonly held: boolean;
}
