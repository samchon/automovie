import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanMouth } from "./IHumanMouth";

/** Lips at rest touch. This much stays between them, in millimetres, so that each keeps its own skin. */
const GAP: number = 0.1;
/**
 * The closed walls rise and fall again on their way back by this share of it, so
 * the upper lip hangs before the lower one and nobody sees the teeth through the
 * gap. The rise is more than the gap and less than the cells can follow. ESTIMATE.
 */
const RISE: number = 0.07;
/** The skin of the lips takes up the way over this distance from the line between them, in millimetres. */
const SPREAD: number = 3;
/** Past the end of the slit the way fades over this share of half the mouth. */
const FADE: number = 0.1;

/**
 * Bring the closed lips together. The slit between them is cut as wide as the
 * mesh can hold it, and both walls then move to the line between them. No point
 * comes nearer to it than half the gap.
 *
 * @param positions The skin in metres: forward, up and right. They change in place.
 */
export function sealHumanLips(mouth: IHumanMouth, positions: Float64Array): void {
  const { cut, open } = mouth.slit;
  for (let i: number = 0; i < positions.length; i += 3) {
    const side: number = Math.abs(1000 * positions[i + 2]!) / mouth.half;
    if (side >= 1) continue;
    const [up, ahead] = mouth.contact(side);
    const off: number = 1000 * positions[i + 1]! - up;
    const behind: number = (ahead - 1000 * positions[i]!) / mouth.slit.behind(side);
    if (Math.abs(off) >= SPREAD || behind >= open.to) continue;
    const share: number = smoothHumanShare((SPREAD - Math.abs(off)) / (SPREAD - cut)) * smoothHumanShare((1 - side) / FADE)
      * smoothHumanShare((open.to - behind) / (open.to - open.from));
    // Both walls take the same rise, so the gap between them stays.
    const closed: number = Math.min(1, Math.max(0, behind / open.from));
    const rise: number = RISE * open.from * mouth.slit.behind(side) * Math.sin(Math.PI * closed) ** 2;
    positions[i + 1]! += (share * rise - Math.sign(off) * Math.min(Math.max(0, Math.abs(off) - GAP / 2), share * (cut - GAP / 2))) / 1000;
  }
}
