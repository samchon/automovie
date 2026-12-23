import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";

type ITube = Pick<IHumanLimbTube, "reach" | "girdle">;

/** Past the band the trunk has no skin of its own beside the limb, so it is taken from this many times as far. */
const FAR: number = 4;

/** Cosines between the ways out of two tubes below which their skins face each other, and above which they run together. */
const APART: number = 0.05;
const ALIKE: number = 0.4;

/** How deep the end of a tube lies under the common skin, in millimetres. */
export function sinkHumanLimb({ reach: { from, to, root, tip, depth, sides }, girdle }: ITube, place: number, direction: number): number {
  const before: number = Math.max(0, (root - place) / (root - from));
  const after: number = tip === undefined ? 0 : Math.max(0, (place - tip) / (to - tip));
  const share: number = sides ? Math.cos(direction * Math.PI / 180) ** 2 : 1;
  return depth * girdle * (share * before * before + after * after);
}

/**
 * How far a limb's skin moves onto the trunk's in their band. It takes the
 * trunk's skin wholly where the band begins and not at all where it ends.
 *
 * @param gap From the limb's skin to the trunk's, in millimetres.
 * @param facing Cosine between the ways out of the limb and the trunk.
 */
export function leanHumanLimb({ reach: { band, near }, girdle }: ITube, place: number, gap: number, facing: number): number {
  return band ? (1 - share(band, place)) * bell(gap / (near * girdle)) * together(facing) * gap : 0;
}

/**
 * How far the trunk's skin moves along a limb's way out: onto the limb's skin
 * in their band, and under it past the band.
 *
 * @param direction Direction of the trunk's skin round the limb, in degrees.
 * @param over How far the trunk's skin stands out of the limb, in millimetres.
 * @param facing Cosine between the ways out of the limb and the trunk.
 */
export function yieldHumanTrunk(
  { reach: { band, near, depth }, girdle }: ITube, place: number, direction: number, over: number, facing: number,
): number {
  if (!band) return 0;
  const { to, past, late = 0 } = band;
  const gone: number = past === undefined ? 0
    : clamp((place - to - late * (1 - Math.cos(direction * Math.PI / 180)) / 2) / past);
  const close: number = bell(over / (near * girdle * (1 + FAR * gone)));
  return -together(facing) * (share(band, place) * close * over + depth * girdle * gone * gone * (over < 0 ? 1 : close));
}

/** Share of a limb in the skin that it has in common with the trunk. */
function share({ from, to }: IHumanLimbForm.IBand, place: number): number {
  return smooth((place - from) / (to - from));
}

/** Skins that face each other across a gap, as the arm and the side of the chest do, are never one. */
function together(facing: number): number {
  return smooth((facing - APART) / (ALIKE - APART));
}

function bell(x: number): number {
  return Math.exp(-x * x);
}

function clamp(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function smooth(x: number): number {
  const t: number = clamp(x);
  return t * t * (3 - 2 * t);
}
