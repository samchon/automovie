import type { IHumanBrowSet } from "../../../internal/brow-appearance/IHumanBrowSet";

/** Brows drawn on one live capture instance. */
export interface IHumanBrowMount {
  /**
   * Show these brows and remove any other. Everything that can fail is
   * prepared before the first visible change. Hairs stay hidden until the
   * next `update`.
   *
   * @param sets At most one brow per side.
   * @param seed Appearance seed that draws gray hair's white share.
   */
  apply(sets: readonly IHumanBrowSet[], seed: number): void;

  /** Pose the drawn brows on the drawn skin as it stands. */
  update(): void;

  /** Remove the brows and release their buffers and materials. */
  dispose(): void;
}
