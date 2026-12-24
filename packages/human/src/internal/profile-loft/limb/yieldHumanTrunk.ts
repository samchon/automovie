import type { IHumanLimbTube } from "./IHumanLimbTube";
import { faceHumanSkins } from "./faceHumanSkins";
import { smoothHumanShare } from "./smoothHumanShare";

/**
 * How far the trunk's skin moves along a limb's way out: onto the limb's skin
 * in their band, and under it past the band.
 *
 * @param direction Direction of the trunk's skin round the limb, in degrees.
 * @param over How far the trunk's skin stands out of the limb, in millimetres.
 * @param facing Cosine between the ways out of the limb and the trunk.
 */
export function yieldHumanTrunk(
  { reach: { band, near, depth }, girdle }: Pick<IHumanLimbTube, "reach" | "girdle">,
  place: number, direction: number, over: number, facing: number,
): number {
  if (!band) return 0;
  const { from, to, past, late = 0 } = band;
  const last: number = to +
    late * (1 -
    Math.cos(direction * Math.PI / 180)) / 2;
  const gone: number = past === undefined
    ? 0
    : Math.min(1, Math.max(0, (place - last) / past));
  const close: number = Math.exp(
    -((over / (near * girdle * (1 + FAR * gone))) ** 2),
  );
  return -faceHumanSkins(facing) * (
    smoothHumanShare((place - from) / (to - from)) * close * over +
      depth * girdle * gone * gone * (over < 0 ? 1 : close));
}

/** Past the band the trunk has no skin of its own beside the limb, so it is taken from this many times as far. */
const FAR: number = 4;
