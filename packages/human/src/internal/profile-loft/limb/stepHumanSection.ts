import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { roundHumanSection } from "./roundHumanSection";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

/** A section stands no farther in than a convex four-fold oval does, and out as far as leaves its corners round. */
const SQUARE: readonly [number, number] = [-0.25, 0.35];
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

/**
 * Section one step nearer to a breadth, a depth and a tape.
 *
 * The calliper and the tape were laid over the muscles, so both are read from the skin that carries them. The breadth
 * and the depth set the axes, and what the tape has left over goes into the corners, which move neither of the two.
 *
 * @param behind Half depth behind the bones where the median sets it, and how much farther back the median takes it now, in
 *   millimetres. The front alone then gives the rest of the depth.
 * @param radii The skin of the section with its swellings, at `0..359` degrees.
 * @param size The breadth and the depth that were asked for, in millimetres.
 * @param error How much longer than the tape round the skin the one that was asked for is.
 * @param last A section that has stood at the limit of its corners and wants to pass it gives up its size.
 */
export function stepHumanSection(
  { radius, ratio, square, held }: ISection, behind: readonly [half: number, more: number] | null,
  radii: ArrayLike<number>, size: readonly [number, number], error: number, last: boolean,
): ISection {
  const [breadth, depth]: [number, number] = [spanHumanSkin(radii, 0), spanHumanSkin(radii, 90) + (behind?.[1] ?? 0)];
  const [across, ahead]: [number, number] = [2 * radius / (1 + ratio), 2 * radius * ratio / (1 + ratio)];
  const [now, trial] = [square, square + TRIAL].map(roundHumanSection) as [ReturnType<typeof roundHumanSection>, ReturnType<typeof roundHumanSection>];
  const more: number = tapeHumanSkin(Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos, sin, square: wave }, i) => {
    const [x, y]: [number, number] = [cos / across, sin / (sin < 0 ? behind?.[0] ?? ahead : ahead)];
    return radii[i]! + trial(x, y, wave) - now(x, y, wave);
  }));
  const wanted: number = square + (error - Math.PI * (size[0] + size[1] - breadth - depth + (behind?.[1] ?? 0)) / 2) * TRIAL / (more - tapeHumanSkin(radii));
  const near: number = Math.min(SQUARE[1], Math.max(SQUARE[0], wanted));
  const yields: boolean = held || (last && square === near && near !== wanted);
  // A section that the tape sizes keeps its breadth, and the depth follows it in proportion.
  const goal: readonly [number, number] = yields ? [breadth, breadth * size[1] / size[0]] : size;
  const next: readonly [number, number] = [
    Math.max(LOSS * across, across + (goal[0] - breadth) / 2),
    Math.max(LOSS * ahead, ahead + (goal[1] - depth) / (behind === null ? 2 : 1)),
  ];
  return {
    radius: yields ? radius + error / (2 * Math.PI) : (next[0] + next[1]) / 2,
    ratio: next[1] / next[0], square: yields ? square : near, held: yields,
  };
}
