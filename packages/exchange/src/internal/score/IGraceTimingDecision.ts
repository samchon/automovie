/** Caller-supplied placement and tick duration for an unstated grace step. */
export interface IGraceTimingDecision {
  /** Place before `onset` (stealing from prior space) or on `onset` (stealing from following). */
  readonly placement: "before" | "on";

  /** Positive duration in ticks of this grace step. */
  readonly duration: number;

  /** Optional diagnostic reason to record under `unsupported` (`kind: "graceNote"`). */
  readonly reason?: string;
}
