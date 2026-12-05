import type { IHumanArmSwivelKey } from "./IHumanArmSwivelKey";

/**
 * An arm's two-bone fit at one frame: the reader of a pose's key and its
 * closed-form placement.
 */
export interface IHumanArmSwivelKeyFrame {
  /**
   * Read a pose's key.
   *
   * @param q The arm's coordinates.
   * @returns The key; none where the hinge cannot span the pose's own wrist.
   */
  read(q: readonly number[]): IHumanArmSwivelKey | undefined;

  /**
   * Place the arm at a key in closed form: the hinge root nearest the key's
   * flexion, the swivel as the key asks, the hand turned to the key's attitude
   * by the distal joints.
   *
   * @param key The key to place.
   * @param reference The coordinates whose shoulder and distal joints the
   *   placement starts from.
   * @returns The coordinates within the arm's ranges; none where no hinge root
   *   reaches the key's wrist.
   */
  place(
    key: IHumanArmSwivelKey,
    reference: readonly number[],
  ): number[] | undefined;
}
