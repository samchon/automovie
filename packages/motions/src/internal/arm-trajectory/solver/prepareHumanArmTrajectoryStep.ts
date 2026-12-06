
import type { IHolds as IHumanArmSeedHolds } from "../clearance/human-arm-seed/IHolds";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../human-arm-trajectory-model/prepareInner";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * The iterate after a step of the convex subproblem: each inner waypoint's free
 * coordinates moved by the step, the others kept, then projected onto the hard
 * ranges (`ranged`), which the subproblem meets only to its linearisation and
 * its solver's tolerance.
 * Parameter c: The context.
 * Parameter pinned: Exact positions of the solved hold poses.
 * Returns: The reader of the new iterate, at each arm's coordinates at each
 * waypoint and the subproblem's solution, by waypoint and then arm.
 */
export function prepareHumanArmTrajectoryStep(
  c: StepContext,
  pinned?: IHumanArmSeedHolds,
): (
  x: readonly (readonly number[])[][],
  step: Float64Array,
) => number[][][] {
  const inner: (k: number) => boolean = humanArmTrajectoryModelPrepareInner(c);
  const ranged: readonly ((v: readonly number[]) => number[])[] = c.free.map(
    (_: readonly number[], a: number): ((v: readonly number[]) => number[]) =>
      humanArmTrajectoryModelPrepareRanged(c, a),
  );
  const held: readonly (readonly (readonly number[] | undefined)[])[] =
    c.free.map(
      (_: readonly number[], a: number): (readonly number[] | undefined)[] =>
        c.times.map((_t: number, k: number): readonly number[] | undefined =>
          c.sites[a]![k] === undefined ? undefined : pinned?.[k]?.[a],
        ),
    );
  return (
    x: readonly (readonly number[])[][],
    step: Float64Array,
  ): number[][][] =>
    x.map((arm: readonly (readonly number[])[], a: number): number[][] =>
      arm.map((v: readonly number[], k: number): number[] => {
        if (!inner(k)) return [...v];
        const still: readonly number[] | undefined = held[a]![k];
        if (still !== undefined) return [...still];
        const out: number[] = [...v];
        c.free[a]!.forEach((d: number, f: number): void => {
          out[d] = out[d]! + step[(k - 1) * c.width + c.offset[a]! + f]!;
        });
        return ranged[a]!(out);
      }),
    );
}

/**
 * The knot and chart data needed to apply a step.
 */
type StepContext = Pick<
  IHumanArmTrajectoryModelContext,
  | "n"
  | "open"
  | "times"
  | "sites"
  | "rest"
  | "back"
  | "free"
  | "bounds"
  | "offset"
  | "width"
>;
