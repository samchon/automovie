import type { PartMeasure } from "../mechanism/PartMeasure";

/** A door let into the side of a cabin, metres in the frame of the craft. */
export interface ICabinDoor {
  /** Its joint, whose name its two grips start with. */
  readonly name: string;

  /** `1` on the left, at `+X`, and `-1` on the right. */
  readonly sign: 1 | -1;

  /** From the middle of the cabin to its outside. */
  readonly half: PartMeasure;

  /** Thickness of the shell and of the door. */
  readonly skin: number;

  /** The front edge of the opening, where the hinge is, and the opening's width. */
  readonly front: PartMeasure;
  readonly width: number;

  /** The foot of the opening, the foot of the window and the head of the opening. */
  readonly low: PartMeasure;
  readonly waist: PartMeasure;
  readonly high: PartMeasure;

  /** What stays free round the door. */
  readonly play: number;

  /** Thickness of the window. */
  readonly glass: number;

  /** Degrees that it opens. */
  readonly swing: number;

  /**
   * The handle outside and the pull inside: how far each stands off, its height and length, and its
   * middle below the window and ahead of the rear edge of the opening.
   */
  readonly handle: Readonly<{
    proud: number;
    height: number;
    length: number;
    below: number;
    ahead: number;
  }>;
}
