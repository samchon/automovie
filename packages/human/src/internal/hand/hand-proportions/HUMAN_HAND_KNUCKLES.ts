import type { IHumanHandKnuckles } from "../IHumanHandKnuckles";

/**
 * The arch of the knuckles and the base of the thumb, as SOMA-X's template rig holds them.
 *
 * @reference NVIDIA SOMA-X, assets/SOMA_template_rig.usda at 01ab5b5c0876058bd27d34b1607d74b2e55e0cf4 (Apache-2.0); https://github.com/NVlabs/SOMA-X
 */
export const HUMAN_HAND_KNUCKLES: IHumanHandKnuckles = {
  arch: [0.1024, 0, 0.0183, 0.1024],
  thumb: [-0.8162, 0.0594, 0.1117],
};
