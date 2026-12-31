const DEFAULT_BINARY_SHARE: number = 0.5;
const DEFAULT_TERNARY_SHARE: number = 2 / 3;
const DEFAULT_SHORT_SECONDS: number = 0.07;
const DEFAULT_MAX_STEAL_SHARE: number = 0.5;

/** Strip all factors of 2 from a positive integer (exact ternary ratio test against `ticks`). */
function oddPart(value: number): number {
  let n: number = value;
  while (n > 0 && n % 2 === 0) n /= 2;
  return n;
}

/**
 * Film-owned inferred performance timing policy for grace steps whose source
 * declaration states no explicit timing attribute (`steal-time-previous`,
 * `steal-time-following`, `make-time`).
 *
 * Operates solely on structural literal timing facts matching Exchange's
 * `IGraceTimingPolicy` contract without importing `@automovie/exchange`.
 * Never fabricates a missing tempo: when a slashed or multi-step run requires
 * wall-clock scaling and `secondsPerQuarter` is absent without an explicit
 * caller fallback, returns `null` so the caller omits the step with an ordered
 * refusal diagnostic while preserving surrounding notes.
 */
export function resolveScoreGraceTiming(
  context: resolveScoreGraceTiming.IContext,
  options?: resolveScoreGraceTiming.IOptions,
): resolveScoreGraceTiming.IDecision | null {
  const {
    ticks,
    runLength,
    slashed,
    followingDuration,
    freeBefore,
    hasPreviousAtOnset,
    secondsPerQuarter,
  } = context;
  if (
    ticks <= 0 ||
    // Reject infinite tick bases before ratio scaling.
    ticks === Infinity ||
    runLength < 1 ||
    // Reject infinite run lengths before dividing budgets.
    runLength === Infinity
  ) {
    return null;
  }

  const binaryShare: number =
    options?.binaryShare ?? DEFAULT_BINARY_SHARE;
  const ternaryShare: number =
    options?.ternaryShare ?? DEFAULT_TERNARY_SHARE;
  const shortSeconds: number =
    options?.shortSeconds ?? DEFAULT_SHORT_SECONDS;
  const maxStealShare: number =
    options?.maxStealShare ?? DEFAULT_MAX_STEAL_SHARE;

  if (
    binaryShare <= 0 ||
    binaryShare >= 1 ||
    ternaryShare <= 0 ||
    ternaryShare >= 1 ||
    shortSeconds <= 0 ||
    // Reject infinite short-step durations before scaling by pace.
    shortSeconds === Infinity ||
    maxStealShare <= 0 ||
    maxStealShare > 1
  ) {
    return null;
  }

  // Unslashed single step onto an explicit following span steals a rational share on the onset.
  if (
    !slashed &&
    runLength === 1 &&
    followingDuration > 0 &&
    followingDuration < Infinity
  ) {
    const isTernary: boolean =
      Number.isInteger(followingDuration) &&
      Number.isInteger(ticks) &&
      oddPart(followingDuration) === 3 * oddPart(ticks);
    const share: number = isTernary ? ternaryShare : binaryShare;
    const duration: number = followingDuration * share;
    // Reject overflowed products when scaling large finite durations.
    if (duration <= 0 || duration === Infinity) return null;
    return { placement: "on", duration };
  }

  // Short-step or multi-step runs require a known seconds-per-unit pace (never guessed silently).
  const pace: number | null =
    secondsPerQuarter !== null
      ? secondsPerQuarter
      : (options?.fallbackSecondsPerQuarter ?? null);
  // Reject nonpositive or infinite paces before dividing shortSeconds by pace.
  if (pace === null || pace <= 0 || pace === Infinity) return null;

  const targetStepTicks: number = (shortSeconds / pace) * ticks;
  // Reject overflowed step durations from small pace and large ticks.
  if (targetStepTicks <= 0 || targetStepTicks === Infinity) return null;

  // Prefer placing before the onset when prior space exists, bounding total steal when a note ends at onset.
  if (freeBefore > 0 && freeBefore < Infinity) {
    const budget: number = hasPreviousAtOnset
      ? freeBefore * maxStealShare
      : freeBefore;
    // Reject overflowed prior-space steal budgets.
    if (budget <= 0 || budget === Infinity) return null;
    const perStepCap: number = budget / runLength;
    const duration: number = Math.min(targetStepTicks, perStepCap);
    // Guard against underflow to zero or overflow to Infinity.
    if (duration <= 0 || duration === Infinity) return null;
    return { placement: "before", duration };
  }

  // Fall back to stealing on the onset from the following span when no prior space is available.
  if (followingDuration > 0 && followingDuration < Infinity) {
    const budget: number = followingDuration * maxStealShare;
    // Reject overflowed following-span steal budgets.
    if (budget <= 0 || budget === Infinity) return null;
    const perStepCap: number = budget / runLength;
    const duration: number = Math.min(targetStepTicks, perStepCap);
    // Guard against underflow to zero or overflow to Infinity.
    if (duration <= 0 || duration === Infinity) return null;
    return { placement: "on", duration };
  }

  return null;
}

export namespace resolveScoreGraceTiming {
  /** Structural literal facts supplied for one unstated grace step. */
  export interface IContext {
    readonly ticks: number;
    readonly onset: number;
    readonly runLength: number;
    readonly slashed: boolean;
    readonly previousDuration: number;
    readonly followingDuration: number;
    readonly freeBefore: number;
    readonly hasPreviousAtOnset: boolean;
    readonly secondsPerQuarter: number | null;
  }

  /** Placement and positive tick duration resolved by Film's timing policy. */
  export interface IDecision {
    readonly placement: "before" | "on";
    readonly duration: number;
    readonly reason?: string;
  }

  /** Explicit policy parameters overriding Film's default arithmetic ratios. */
  export interface IOptions {
    readonly binaryShare?: number;
    readonly ternaryShare?: number;
    readonly shortSeconds?: number;
    readonly maxStealShare?: number;
    readonly fallbackSecondsPerQuarter?: number;
  }
}
