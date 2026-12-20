import type { ICutRun } from "./ICutRun";

export interface ICutSide {
  readonly length: number;
  readonly spans: { run: ICutRun; start: number; end: number; from: number; to: number }[];
  readonly breaks: readonly number[];
  readonly marks: ReadonlyMap<string, number>;
}
