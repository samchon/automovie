import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * The oscillation of a swimmer who treads water.
 *
 * Veloren e9bd5eb, voxygen/anim/src/character/swim.rs:50-71,161-189. At rest the
 * sweep and the alternating kick complete two and three periods. The reference
 * skeleton uses 25 units per stature (character/mod.rs:145,
 * common/src/comp/body/humanoid.rs:38,106).
 */
export const TREAD_RHYTHM: NonNullable<Extract<IHumanAction.Part, { type: "swim" }>["props"]["rhythm"]> = {
  rate: 2 * 0.4,
  stature: 20 / 9,
  sweep: { beats: 2, phase: -0.1 * Math.PI, bias: 0.7, amplitude: 0.5 },
  alternate: { beats: 3, phase: 0.9 * Math.PI, amplitude: 0.15 },
  kick: { beats: 3, phase: 1.4 * Math.PI, excursion: 3.5 / 25 },
};
