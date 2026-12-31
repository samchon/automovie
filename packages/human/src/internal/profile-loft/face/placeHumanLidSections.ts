import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";

/**
 * Put the middle section on the pupil by rescaling the odds along
 * the projected fissure. Keep both canthi fixed. The cheek recess
 * and both lid lofts must read exactly the same positions.
 */
export function placeHumanLidSections(
  medial: number, lateral: number, station: (index: number) => number,
): readonly number[] {
  const count: number = HUMAN_LID_RING.stations / 2;
  const pupil: number = -medial / (lateral - medial);
  const middle: number = Math.floor(count / 2);
  const anchor: number = station(middle);
  return Array.from({ length: count }, (_, i) => {
    const at: number = i === middle ? anchor : station(i);
    if (pupil <= 0 || pupil >= 1) return at;
    if (at === anchor) return pupil;
    const from: number = at * (1 - anchor) * pupil;
    const to: number = (1 - at) * anchor * (1 - pupil);
    return from / (from + to);
  });
}
