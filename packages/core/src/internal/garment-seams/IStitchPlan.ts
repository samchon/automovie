import type { ISewingEdge } from "./ISewingEdge";

export interface IStitchPlan {
  readonly id: string;
  readonly a: [ISewingEdge, number][];
  readonly b: [ISewingEdge, number][];
  readonly notches: (string | null)[];
}
