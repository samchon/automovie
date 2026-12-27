/** A part of a body that a picture shows whole, on any person. */
export interface IHumanCaptureRegion {
  /** Short identifier in the captions. */
  readonly name: string;

  /** Bones whose own skin is shown, each by the skin that follows it most. */
  readonly bones?: readonly string[];

  /** Joints whose fold is shown: the skin that the bone and its parent both move. */
  readonly joints?: readonly string[];

  /** The bone that carries the frame of `bones`, so that the others move in the picture. */
  readonly fixed?: string;

  /**
   * Heights above the floor at which a level picture begins and ends, metres. The skin of the bones then only
   * places its middle sideways. The heights hold at the depth of that middle. What lies farther by a share of the
   * camera's distance is seen past them by the same share of half the picture.
   */
  readonly heights?: readonly [bottom: number, top: number];

  /** The views from which it is shown unless a group states others. */
  readonly from: readonly string[];
}
