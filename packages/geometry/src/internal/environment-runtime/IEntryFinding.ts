import type { EnvironmentFault } from "./EnvironmentFault";

/** A fault of one entry and where in its layout the entry met it. */
export interface IEntryFinding {
  readonly fault: EnvironmentFault;

  /**
   * The entry first reads its own `shape`, then takes its `place` among the others.
   * Its `content` is built once every entry has its place, and the `whole` is joined
   * once all contents stand.
   */
  readonly step: "shape" | "place" | "content" | "whole";

  /** Whether the entry is left out for it. */
  readonly fatal: boolean;
}
