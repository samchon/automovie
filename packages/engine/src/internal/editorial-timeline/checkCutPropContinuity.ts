import type {
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { channelKey } from "../scene-graph/resolve/channelKey";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { compileCutBoundaryDemand } from "./compileCutBoundaryDemand";
import type { CutBoundary } from "./CutBoundary";
import type { CutPropCheck } from "./CutPropCheck";
import type { ICutBoundaryDemand } from "./ICutBoundaryDemand";
import type { ICutPropCompareCheck } from "./ICutPropCompareCheck";
import { prepareCutBoundaryLookup } from "./prepareCutBoundaryLookup";
import { propChannelDistance } from "./propChannelDistance";
import type { PropContinuityRequirement } from "./PropContinuityRequirement";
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
  const boundaryOf = prepareCutBoundaryLookup();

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

  for (const check of checks) {
    if (check.type === "violations") {
      out.items.push(...check.violations);
      continue;
    }
    const { path, requirement, demand }: ICutPropCompareCheck = check;
    const { entry, node, component, tolerance }: PropContinuityRequirement =
      requirement;
    const { outgoing, end, incoming, start }: ICutBoundaryDemand = demand;
    const left: CutBoundary = boundaryOf(outgoing, end, true);
    const right: CutBoundary = boundaryOf(incoming, start, false);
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
