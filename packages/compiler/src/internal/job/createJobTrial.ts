import type { IAutoMovieCompilerJobRequest } from "../../session";
import { bufferByteLength } from "../records/inputs/bufferByteLength";
import { TrialExhausted } from "./TrialExhausted";

const CLEANUP = Symbol.for("automovie.compiler.trial.cleanup");

/** Proposed per-request rejection thresholds for the compiler experiment (#9165). */
const CEILINGS: IAutoMovieCompilerJobRequest.ILimits = {
  occurrences: 65_536,
  boundaries: 1_048_576,
  dependencies: 16_777_216,
  drafts: 4_096,
  retimes: 1_024,
  renewals: 4_096,
  attempts: 16_384,
  operations: 17_179_869_184,
  traversed: 68_719_476_736,
  live: 2_147_483_648,
  retained: 1_073_741_824,
  rss: 4_294_967_296,
};

/** Meter one outer request without retaining its payloads or changing production limits. */
export function createJobTrial(
  overrides: Partial<IAutoMovieCompilerJobRequest.ILimits> = {},
  mode: "observe" | "bounded" = "observe",
): IAutoMovieCompilerJobRequest.ITrial {
  const limits = { ...CEILINGS };
  for (const key of Object.keys(limits) as (keyof IAutoMovieCompilerJobRequest.ILimits)[]) {
    const value: number | undefined = overrides[key];
    if (value === undefined) continue;
    if (!Number.isSafeInteger(value) || value < 0 || value > limits[key])
      throw new RangeError(`Expected a trial allowance from 0 through ${limits[key]} for ${key}.`);
    limits[key] = value;
  }
  Object.freeze(limits);
  const spent: Record<IAutoMovieCompilerJobRequest.Resource | IAutoMovieCompilerJobRequest.Action, number> = {
    occurrences: 0, boundaries: 0, dependencies: 0, drafts: 0, retimes: 0,
    renewals: 0, attempts: 0, operations: 0, traversed: 0,
    joins: 0, reads: 0, builds: 0, verifications: 0, publications: 0,
    fallbacks: 0, handouts: 0, writes: 0,
  };
  const peak: Record<IAutoMovieCompilerJobRequest.Peak, number> = { live: 0, retained: 0, rss: 0 };
  let exceeded: keyof IAutoMovieCompilerJobRequest.ILimits | null = null;
  let live: number = 0;
  let retained: number = 0;
  let working = 0;
  const sessions = new WeakMap<object, { retained: number; working: number }>();
  let allocated: number = 0;
  let reserved: number = 0;
  let peakReserved: number = 0;
  let incomplete = false;
  let cleanupDepth = 0;
  let children = 0;
  let parentLive = 0;
  let parentRetained = 0;
  let parentReserved = 0;
  let childLive = 0;
  let childRetained = 0;
  let childReserved = 0;
  const owners = new WeakMap<ArrayBufferLike, { references: number; release: () => void }>();
  const decisions = new Map<string, Set<string> | null>();

  let stoppedAt: string | undefined;
  function checkpoint(stage: string, allocation = 0): void {
    if (!Number.isSafeInteger(allocation) || allocation < 0 || allocation > limits.live - live - working)
      exceeded ??= "live";
    if (exceeded === null && !incomplete) return;
    stoppedAt ??= stage;
    throw new TrialExhausted(exceeded ?? "incomplete accounting", stoppedAt);
  }

  function debit(resource: IAutoMovieCompilerJobRequest.Resource, count: number = 1): boolean {
    if (!Number.isSafeInteger(count) || count < 0 || count > limits[resource] - spent[resource])
      exceeded ??= resource;
    if (Number.isSafeInteger(count) && count >= 0)
      spent[resource] = Math.min(Number.MAX_SAFE_INTEGER, spent[resource] + count);
    return exceeded === null && !incomplete;
  }

  function dispatch(action: IAutoMovieCompilerJobRequest.Action): void {
    debit("operations");
    ++spent[action];
  }

  function renew(decision: string, evidence: string): "retry" | "fallback" | "stop" {
    debit("operations");
    let seen: Set<string> | null | undefined = decisions.get(decision);
    if (seen === null) return "stop";
    if (debit("renewals") && !seen?.has(evidence)) {
      if (!seen) decisions.set(decision, (seen = new Set()));
      seen.add(evidence);
      return "retry";
    }
    decisions.set(decision, null);
    dispatch("fallbacks");
    return "fallback";
  }

  function observe(kind: IAutoMovieCompilerJobRequest.Peak, bytes: number): void {
    if (!Number.isSafeInteger(bytes) || bytes < 0) {
      exceeded ??= kind;
      return;
    }
    if (children) {
      if (kind === "live") parentLive = Math.max(parentLive, bytes);
      if (kind === "retained") parentRetained = Math.max(parentRetained, bytes);
    }
    if (bytes > limits[kind]) exceeded ??= kind;
    peak[kind] = Math.max(peak[kind], bytes);
  }

  function claim(bytes: number, admission: boolean): () => void {
    if (!Number.isSafeInteger(bytes) || bytes < 0) {
      exceeded ??= "live";
      return () => {};
    }
    if (admission) {
      reserved += bytes;
      if (children) parentReserved = Math.max(parentReserved, reserved);
      peakReserved = Math.max(peakReserved, reserved);
    } else {
      live += bytes;
      observe("live", live + working);
    }
    let released: boolean = false;
    return () => {
      if (released) return;
      released = true;
      if (admission) reserved -= bytes;
      else live -= bytes;
    };
  }

  function hold(buffer: ArrayBufferLike): () => void {
    // Even if the last view is detached before release, return exactly
    // the bytes charged when the first view arrived.
    let found = owners.get(buffer);
    if (!found) {
      const bytes = bufferByteLength(buffer) ?? NaN;
      if (mode === "bounded" && cleanupDepth === 0)
        checkpoint("holding bytes", bytes);
      found = { references: 0, release: claim(bytes, false) };
      owners.set(buffer, found);
    }
    const owner = found;
    ++owner.references;
    let released: boolean = false;
    return () => {
      if (released) return;
      released = true;
      if (--owner.references === 0) {
        owners.delete(buffer);
        owner.release();
      }
    };
  }

  function beginChild(): ReturnType<IAutoMovieCompilerJobRequest.ITrial["beginChild"]> {
    const remaining = { ...limits };
    for (const key of RESOURCES)
      remaining[key] = Math.max(0, limits[key] - spent[key]);
    remaining.live = Math.max(0, limits.live - live - working);
    remaining.retained = Math.max(0, limits.retained - retained);
    if (++children === 1) {
      parentLive = live + working;
      parentRetained = retained;
      parentReserved = reserved;
      childLive = 0;
      childRetained = 0;
      childReserved = 0;
    }
    let finished = false;
    return {
      limits: Object.freeze(remaining),
      finish(usage) {
        if (finished) return;
        finished = true;
        if (!isAccount(usage, remaining, spent)) incomplete = true;
        else {
          // A missing descendant disqualifies the trial, but does not erase observed work.
          if (usage.incomplete) incomplete = true;
          for (const key of Object.keys(spent) as (keyof typeof spent)[])
            spent[key] = Math.min(Number.MAX_SAFE_INTEGER, spent[key] + usage.spent[key]);
          for (const key of RESOURCES) if (spent[key] > limits[key]) exceeded ??= key;
          exceeded ??= usage.exceeded;
          allocated = Math.min(Number.MAX_SAFE_INTEGER, allocated + usage.allocated);
          childLive += usage.peak.live;
          childRetained += usage.peak.retained;
          childReserved += usage.peakReserved;
          observe("rss", usage.peak.rss);
        }
        // A terminal report cannot locate the peak within the interval.
        // Bound overlapping processes by the sum of their high water marks.
        if (--children === 0) {
          observe("retained", parentRetained + childRetained);
          observe("live", parentLive + childLive);
          peakReserved = Math.max(peakReserved, parentReserved + childReserved);
        }
      },
    };
  }

  const created: IAutoMovieCompilerJobRequest.ITrial = {
    beginChild,
    ...(mode === "bounded" && { checkpoint }),
    debit, dispatch, renew, hold,
    reserve(bytes, kind = "allocation") {
      if (kind === "allocation") {
        if (mode === "bounded" && cleanupDepth === 0)
          checkpoint("reserving bytes", bytes);
        if (Number.isSafeInteger(bytes) && bytes >= 0)
          allocated = Math.min(Number.MAX_SAFE_INTEGER, allocated + bytes);
      }
      return claim(bytes, kind === "admission");
    },
    working(owner, bytes) {
      if (!Number.isSafeInteger(bytes) || bytes < 0) {
        exceeded ??= "live";
        return;
      }
      let session = sessions.get(owner);
      if (!session) {
        session = { retained: 0, working: 0 };
        sessions.set(owner, session);
      }
      working += bytes - session.working;
      session.working = bytes;
      observe("live", live + working);
    },
    sample(kind, bytes, owner = sessions, peakBytes = bytes) {
      if (kind === "rss") return observe(kind, bytes);
      if (!Number.isSafeInteger(bytes) || bytes < 0) {
        exceeded ??= "retained";
        return;
      }
      const previous = sessions.get(owner);
      const others = working - (previous?.working ?? 0);
      retained += bytes - (previous?.retained ?? 0);
      working = others + bytes;
      sessions.set(owner, { retained: bytes, working: bytes });
      observe("retained", retained);
      if (!Number.isSafeInteger(peakBytes) || peakBytes < 0) {
        exceeded ??= "live";
        observe("live", live + working);
      } else observe("live", live + others + Math.max(bytes, peakBytes));
    },
    usage: () => ({
      incomplete: incomplete || children !== 0,
      ...(stoppedAt !== undefined && { stoppedAt }),
      limits, exceeded, spent: { ...spent }, peak: { ...peak },
      live, allocated, reserved, peakReserved,
    }),
  };
  Object.defineProperty(created, CLEANUP, {
    enumerable: true,
    value: {
      enter() { ++cleanupDepth; },
      exit() { --cleanupDepth; },
      optional<T>(run: () => T): T {
        const saved = cleanupDepth;
        cleanupDepth = 0;
        try {
          return run();
        } finally {
          cleanupDepth = saved;
        }
      },
      wouldExceedRetained(owner: object | undefined, projectedLocal: number): boolean {
        if (mode !== "bounded") return false;
        const previous = owner ? sessions.get(owner)?.retained : undefined;
        const projected = previous === undefined ? retained + projectedLocal : retained - previous + projectedLocal;
        return projected > limits.retained;
      },
    },
  });
  return created;
}

const RESOURCES: readonly IAutoMovieCompilerJobRequest.Resource[] = [
  "occurrences", "boundaries", "dependencies", "drafts", "retimes",
  "renewals", "attempts", "operations", "traversed",
];

/** Accept only a balanced report for exactly the allowances this invocation received. */
function isAccount(
  value: unknown,
  limits: IAutoMovieCompilerJobRequest.ILimits,
  spent: IAutoMovieCompilerJobRequest.IUsage["spent"],
): value is IAutoMovieCompilerJobRequest.IUsage {
  if (!value || typeof value !== "object") return false;
  const report = value as Partial<IAutoMovieCompilerJobRequest.IUsage>;
  const { peak, spent: counts } = report;
  if (!peak || !counts) return false;
  const valid = (count: unknown): boolean =>
    typeof count === "number" && Number.isSafeInteger(count) && count >= 0;
  return typeof report.incomplete === "boolean" && report.live === 0 && report.reserved === 0 &&
    (report.exceeded === null || (typeof report.exceeded === "string" && Object.hasOwn(limits, report.exceeded))) &&
    valid(report.allocated) && valid(report.peakReserved) &&
    (Object.keys(limits) as (keyof IAutoMovieCompilerJobRequest.ILimits)[]).every((key) => report.limits?.[key] === limits[key]) &&
    (Object.keys(spent) as (keyof typeof spent)[]).every((key) => valid(counts[key])) &&
    valid(peak.live) && valid(peak.retained) && valid(peak.rss) &&
    peak.live >= peak.retained &&
    (report.exceeded !== null || (
      peak.live <= limits.live && peak.retained <= limits.retained &&
      peak.rss <= limits.rss && RESOURCES.every((key) => counts[key] <= limits[key])
    ));
}
