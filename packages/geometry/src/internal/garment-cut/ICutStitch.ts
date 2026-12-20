export interface ICutStitch {
  readonly id: string;
  readonly a: { index: number }[];
  readonly b: { index: number }[];
  readonly notches: (string | null)[];
}
