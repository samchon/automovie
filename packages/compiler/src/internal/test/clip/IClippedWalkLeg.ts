/** One leg of the recording, one metre long, and of the rig. */
export interface IClippedWalkLeg {
  /** Name. */
  readonly id: string;

  /** Metres of its first joint beside and before the middle of the recorded carrier. */
  readonly hip: { readonly x: number; readonly z: number };

  /** 1 when its middle joint points along +Z, -1 against it. */
  readonly ahead: 1 | -1;

  /** Part of the period by which it is later. */
  readonly phase: number;

  /** Length of the leg of the rig, metres. */
  readonly length: number;
}
