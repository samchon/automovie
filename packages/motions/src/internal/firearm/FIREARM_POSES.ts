import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The front sight's pose for each carriage, in the eye's frame aimed at the
 * target: +Y along the line from the eye to the target, +Z up, +X to the
 * shooter's right. Each rotation lays the pose's +Z (the sights' line) along
 * the bore's elevation in the Y-Z plane while keeping +Y (the top of the slide)
 * upright toward +Z (provisional, after the old present law's positions):
 *
 * - `aim`: the sights on the line, 0.55 m out, a one-hand presentation at
 *   arm's length with the elbow soft, inside the arm's reach from the eye;
 * - `highReady`: 0.3 m out and 0.25 m below the line at the chest, the muzzle
 *   45° above it;
 * - `lowReady`: 0.25 m out and 0.6 m below the line, the muzzle 45° below it,
 *   the gun at the waist within the hanging arm's reach and the wrist above
 *   the sights;
 * - `recoil`: the aim's pose with the muzzle risen 10° about the hand and the
 *   sights drawn 0.03 m back, the old law's rise between its 7° at elite and
 *   14° at novice skill.
 */
export const FIREARM_POSES: Readonly<
  Record<"aim" | "highReady" | "lowReady" | "recoil", IAutoMovieRigidTransform>
> = {
  aim: {
    position: { x: 0, y: 0.55, z: 0 },
    rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
  },
  highReady: {
    position: { x: 0, y: 0.3, z: -0.25 },
    rotation: {
      x: 0,
      y: Math.sin(Math.PI / 8),
      z: Math.cos(Math.PI / 8),
      w: 0,
    },
  },
  lowReady: {
    position: { x: 0, y: 0.25, z: -0.6 },
    rotation: {
      x: 0,
      y: Math.sin((3 * Math.PI) / 8),
      z: Math.cos((3 * Math.PI) / 8),
      w: 0,
    },
  },
  recoil: {
    position: { x: 0, y: 0.52, z: 0.02 },
    rotation: {
      x: 0,
      y: Math.sin((2 * Math.PI) / 9),
      z: Math.cos((2 * Math.PI) / 9),
      w: 0,
    },
  },
};
