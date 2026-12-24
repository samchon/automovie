/** Frame clock and mouths of the diagnostic line. */
export interface IHumanCapturePhrase {
  fps: number;
  frames: number;

  /** The weight of each channel of the mouth, 0 to 1. */
  at(frame: number): Readonly<Record<string, number>>;
}
