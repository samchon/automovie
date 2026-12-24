import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";

/**
 * A helper's place in the spread of a limb segment's twist, as NVIDIA SOMA-X's
 * procedural twist joints spread it.
 *
 * The helper rides the segment's bone, a humanoid `parent`, and its rest X axis
 * runs along the segment. Each channel is the twist about that axis of one
 * bone's turn from rest relative to another's: `inherited` from `parent` to the
 * segment's bone, `local` from the segment's bone to `end`. The helper turns
 * about its X axis by `inherited * (fraction - 1) + local * fraction` radians,
 * a missing channel counting as zero. A helper near the segment's start thus
 * stays with `parent` and one near its end turns with `end`.
 *
 * Reference: NVIDIA SOMA-X (01ab5b5), `soma/procedural_transforms.py`,
 * `SOMAProceduralParameterTransform._aligned_twist_channels_from_world`.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieHelperSegmentTwist {
  /**
   * The bone the segment's own twist is measured from, or `null` when the
   * segment keeps its own twist whole.
   */
  parent: AutoMovieHumanoidBone | null;

  /**
   * The bone at the segment's far end whose twist the segment takes up, or
   * `null` when that bone spreads its own twist.
   */
  end: AutoMovieHumanoidBone | null;

  /**
   * Where the helper stands along the segment: 0 at its start, 1 at its end.
   *
   * @minimum 0
   * @maximum 1
   */
  fraction: number;

  /**
   * Whether the segment's bone already carries its far end's twist, as a
   * forearm bone carries pronation that SOMA-X's forearm leaves to the hand.
   * The bone's twist from `parent`, which is then a bone, counts in `local` and
   * not in `inherited`. This flag is our addition and not SOMA-X's. Omitted,
   * `false`.
   */
  carriesEnd?: boolean;
}
