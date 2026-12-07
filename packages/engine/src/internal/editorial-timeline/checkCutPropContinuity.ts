import type {
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { channelKey } from "../scene-graph/resolve/channelKey";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import type { CutBoundary } from "./CutBoundary";
import type { CutBoundaryReader } from "./CutBoundaryReader";
import type { CutPropCheck } from "./CutPropCheck";
import type { ICutBoundaryDemand } from "./ICutBoundaryDemand";
import type { ICutBoundaryPlan } from "./ICutBoundaryPlan";
import type { ICutBoundaryRead } from "./ICutBoundaryRead";
import type { ICutPropCompareCheck } from "./ICutPropCompareCheck";
import type { PropContinuityRequirement } from "./PropContinuityRequirement";
import { compileCutBoundaryDemand } from "./compileCutBoundaryDemand";
import { planCutBoundaryReads } from "./planCutBoundaryReads";
import { prepareCutBoundary } from "./prepareCutBoundary";
import { propChannelDistance } from "./propChannelDistance";
import { readCutBoundary } from "./readCutBoundary";

/**
 * Check declared prop channels across adjoining plays of the same staged set.
 * Layout admission must already have checked spans, ids and references. Report
 * missing, unreadable or discontinuous samples and differences beyond the
 * stated tolerance on the requirement's path in plan order. The editor marks
 * which props need to match, as in the [Orlando continuity
 * script](https://www.bfi.org.uk/inside-the-archive/features/continuity-script-sally-potters-orlando).
 */
export function checkCutPropContinuity(
  sequence: IAutoMovieSequence,
  requirements: readonly PropContinuityRequirement[],
  shotById: (id: string) => IAutoMovieShot,
  out: IAutoMovieViolationCollector,
): void {
  const checks: CutPropCheck[] = [];

  // Admit each requirement before sampling its boundary.
  // Queue admission findings so they retain their order among comparison findings.
  for (let index: number = 0; index < requirements.length; index++) {
    const requirement: PropContinuityRequirement = requirements[index]!;
    const path: string = `$input.requiredPropContinuity[${index}]`;
    const findings: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    const demand: ICutBoundaryDemand | undefined = compileCutBoundaryDemand(
      sequence,
      requirement,
      path,
      shotById,
      findings,
    );
    if (demand === undefined)
      checks.push({ type: "violations", violations: findings.items });
    else checks.push({ type: "compare", path, requirement, demand });
  }

  const compares: ICutPropCompareCheck[] = checks.filter(
    (check: CutPropCheck): check is ICutPropCompareCheck =>
      check.type === "compare",
  );
  const plan: ICutBoundaryPlan = planCutBoundaryReads(
    compares.map(
      (check: ICutPropCompareCheck): ICutBoundaryDemand => check.demand,
    ),
  );
  const readers: CutBoundaryReader[] = plan.sources.map(prepareCutBoundary);
  const boundaries: CutBoundary[] = plan.reads.map(
    (read: ICutBoundaryRead): CutBoundary =>
      readers[read.source]!(read.time, read.outgoing),
  );

  let compared: number = 0;
  for (const check of checks) {
    if (check.type === "violations") {
      out.items.push(...check.violations);
      continue;
    }
    const { path, requirement, demand }: ICutPropCompareCheck = check;
    const { entry, node, component, tolerance }: PropContinuityRequirement =
      requirement;
    const { end, start }: ICutBoundaryDemand = demand;
    const left: CutBoundary = boundaries[plan.left[compared]!]!;
    const right: CutBoundary = boundaries[plan.right[compared]!]!;
    ++compared;
    const key: string = channelKey({ kind: "node", node, path: component });
    const leftValue: number[] | undefined = readCutBoundary(
      left,
      key,
      `outgoing entry ${entry - 1} at ${end}s`,
      path,
      out,
    );
    const rightValue: number[] | undefined = readCutBoundary(
      right,
      key,
      `incoming entry ${entry} at ${start}s`,
      path,
      out,
    );
    if (leftValue === undefined || rightValue === undefined) continue;

    const distance: number | undefined = propChannelDistance(
      component,
      leftValue,
      rightValue,
      path,
      out,
    );
    if (distance === undefined) continue;
    if (distance > tolerance)
      out.push(
        "range",
        path,
        `prop "${node}" ${component} changes by ${distance} across entries ${entry - 1} and ${entry}; tolerance is ${tolerance}`,
        distance,
        distance - tolerance,
      );
  }
}
