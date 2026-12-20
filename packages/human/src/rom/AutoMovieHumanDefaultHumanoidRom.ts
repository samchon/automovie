import { AutoMovieGeometryHumanoidRomOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

const DEFAULT_HUMANOID_ROM = AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_ROM;

/**
 * Default anatomical range of motion of the normalized humanoid, in degrees.
 *
 * Approximate clinical goniometry norms, under the sign convention of {@link
 * IAutoMovieJointConstraint}. Both sides share one table.
 * `AutoMovieHumanoidRestFrame` maps each value onto its side. A missing
 * bone has no default constraint. In a three-angle constraint, a `null` axis
 * is locked at zero clinical degrees. A bone's own {@link
 * IAutoMovieBone.constraint} overrides this fallback.
 *
 * Ball-joint swing caps use the AAOS pure-plane maxima: shoulder 180 and hip
 * 120. The hip cone is live; the shoulder cone cannot bind, since an arm
 * straight overhead must stay legal.
 *
 * The shoulders are gated by swing and twist, measured from the T-pose, so
 * their clinical `twist` interval is a reading only. Their twist interval
 * [-110, 135] is provisional: it admits a hand behind the head (128) and behind
 * the back (-104), where the anatomical limit varies with swing (Codman's
 * paradox). Their swing is capped at `REACH`, which keeps the twist-free
 * antipode out of range. The hips keep the three-angle gate, since no single
 * twist interval holds their admitted turns (-106 to 91).
 */
export const AutoMovieHumanDefaultHumanoidRom: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieJointConstraint>
> = DEFAULT_HUMANOID_ROM;
