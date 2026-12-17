import type {
  IAutoMovieMotionEquine,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Each carriage's direction of the left ear in the head's frame, mirrored for
 * the right: authored poses for EquiFACS EAD101 (forward), EAD104 (lateral,
 * back) and EAD103 (pinned).
 */
export const EQUINE_EARS: Readonly<
  Record<IAutoMovieMotionEquine.Ear, IAutoMovieVector3>
> = {
  forward: { x: 0.15, y: 0.75, z: 0.65 },
  lateral: { x: 1, y: 0.45, z: 0 },
  droop: { x: 1, y: -0.15, z: 0.15 },
  back: { x: 0.3, y: 0.6, z: -0.75 },
  pinned: { x: 0.2, y: 0.2, z: -1 },
};
