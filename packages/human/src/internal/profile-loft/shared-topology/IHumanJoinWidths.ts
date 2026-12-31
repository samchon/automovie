/**
 * Physical join widths (in mm) declared by `HUMAN_SKIN_ASSEMBLY` via `share * sketch.half`.
 */
export interface IHumanJoinWidths {
  readonly neck: number;
  readonly shoulder: number;
  readonly hip: number;
  readonly groin: number;
  readonly ankle: number;
  readonly ear: number;
  readonly earCut: number;
  readonly nose: number;
  readonly columella: number;
  readonly noseWing: number;
  readonly nostrilCut: number;
  readonly lips: number;
  readonly lids: number;
  readonly thumb: number;
  readonly fingers: number;
  readonly toes: number;
  readonly nailOf: (nailName: string) => number;
}
