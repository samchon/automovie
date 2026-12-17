import type { solve } from "../human-arm-trajectory/solve";
import { sameArmTrial } from "./sameArmTrial";

/**
 * Keep the two rejected routes the elbow alternatives can ask for again.
 * All live target and partner reads have already run. A new grid, mutable
 * material, shared grasp, warm path or duration handover requires a solve.
 */
export function prepareArmRetry() {
  type Result = ReturnType<typeof solve>;
  const seen: {
    body: object;
    inputs: unknown;
    failure: Extract<Result, { success: false }>;
    flip: boolean;
  }[] = [];
  return (fresh: typeof solve, args: Parameters<typeof solve>): Result => {
    const [build, times, laid, warm, stretches, told] = args;
    if (laid === undefined || warm !== undefined || told === undefined)
      return fresh(...args);
    const { problem, context, pace, mirrored, evaluation, x, rates } = laid.read;
    if (pace === undefined || evaluation === undefined || problem.material !== undefined ||
        context.material !== undefined || times !== problem.times || times !== context.times ||
        problem.arms.length !== 1 || problem.arms[0]!.grasp !== undefined)
      return fresh(...args);
    const inputs = {
      times,
      stretches,
      pace,
      mirrored,
      x,
      rates,
      bases: problem.bases,
      arms: problem.arms,
      refused: laid.refused,
      placement: evaluation.placement,
      worst: evaluation.worst,
      steps: evaluation.steps,
      failing: evaluation.failing,
    };
    for (const prior of seen) {
      if (prior.body === problem.body && sameArmTrial(prior.inputs, inputs)) {
        told.flip = prior.flip;
        return structuredClone(prior.failure);
      }
    }
    let snapshot: typeof inputs;
    try {
      snapshot = structuredClone(inputs);
    } catch {
      return fresh(...args);
    }
    let refined = false;
    const result = fresh(
      (grid) => {
        refined = true;
        return build(grid);
      },
      times,
      laid,
      warm,
      stretches,
      told,
    );
    if (!refined && !result.success && told.state === undefined) {
      try {
        const entry = {
          body: problem.body,
          inputs: snapshot,
          failure: structuredClone(result),
          flip: told.flip,
        };
        if (seen.length === 2) seen.pop();
        seen.push(entry);
      } catch {
        // A custom diagnostic may carry an opaque value.
        return result;
      }
    }
    return result;
  };
}
