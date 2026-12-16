import type { IHumanPreparationReport } from "./IHumanPreparationReport";

/** Private observer for a single synchronous preparation and its host teardown. */
export interface IHumanPreparationTrace {
  /** Finish one caller interval. A reported stage consumes the listed payloads. */
  lap(stage: string, ...inputs: string[]): void;

  /** Record a value made by the last completed stage, in logical payload bytes. */
  publish(name: string, bytes: number, identity?: string): void;

  /** Close the trace, including the elapsed tail on failure or cancellation. */
  finish(outcome: IHumanPreparationReport["outcome"]): IHumanPreparationReport;
}
