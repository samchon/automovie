import type { IHumanHandKnuckles } from "../IHumanHandKnuckles";

/**
 * The arch of the knuckles and the base of the thumb, as SOMA-X's template rig holds them.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): its template rig
 */
export const HUMAN_HAND_KNUCKLES: IHumanHandKnuckles = {
  arch: [0.1024, 0, 0.0183, 0.1024],
  thumb: [-0.8162, 0.0594, 0.1117],
};
