import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { raiseHumanHair } from "./raiseHumanHair";

/**
 * Let a sideburn fall over the cheek from its root.
 *
 * Hair rooted before the ear and under its top has the ear in its way back. It
 * lies on the skin, down and a little back.
 * The skin is the head's own, because the shell of the other hair bridges the
 * hollow before the ear.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT), `grow`: the lay
 *   of the sides.
 *
 * @param path Place of every point, three numbers each, from the centre of the
 *   head: forward, up, right. The first is the root. Receives the others.
 * @param length Length of the hair, metres.
 * @param cranium Head whose skin carries it.
 */
export function fallHumanHair(
  path: Float64Array,
  length: number,
  cranium: Pick<IHumanHairCranium, "radius">,
): void {
  const last: number = path.length / 3 - 1;
  const step: number = length / last / Math.hypot(BACK, DOWN);
  for (let k: number = 1; k <= last; ++k) {
    const at: number = 3 * k;
    path[at] = path[at - 3]! - BACK * step;
    path[at + 1] = path[at - 2]! - DOWN * step;
    path[at + 2] = path[at - 1]!;
    raiseHumanHair(path, at, cranium);
  }
}

/** Lay of the source at the sides. */
const BACK: number = 0.15;
const DOWN: number = 0.98;
