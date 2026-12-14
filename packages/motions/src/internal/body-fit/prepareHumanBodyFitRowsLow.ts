import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import { prepareHumanJacobianVelocityY } from "../arm-trajectory/kinematics/prepareHumanJacobianVelocityY";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { prepareHumanBodyFitRowsScaled } from "./prepareHumanBodyFitRowsScaled";

/**
 * Read a support candidate's vertical derivative.
 *
 * MuJoCo da8449a12f, engine_core_util.c, mj_jac (Apache-2.0) fills only
 * ancestor columns of a zeroed Jacobian. Here the Jacobian supplies the
 * inverse relation, the bones each variable carries. Bind that relation once
 * across contact and clearance rows. The current point selects its owner.
 */
export function prepareHumanBodyFitRowsLow(
  units: readonly number[],
  owners: readonly AutoMovieHumanoidBone[],
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions">,
  c: number,
  active?: readonly number[],
) => number[] {
  const byBone: Map<
    AutoMovieHumanoidBone,
    ReturnType<typeof prepareHumanBodyFitRowsScaled>
  > = new Map();
  const rawByBone: Map<
    AutoMovieHumanoidBone,
    {
      readonly mask: Uint8Array;
      readonly rate: ReturnType<typeof prepareHumanJacobianVelocityY>;
    }
  > = new Map();
  const columns: Map<AutoMovieHumanoidBone, number[]> = new Map();
  for (const bone of owners) columns.set(bone, []);
  for (let i: number = 0; i < moves.length; ++i) {
    const carried: IAutoMovieMotionHumanJacobian.IMotion["moves"] = moves[i]!;
    if (carried === null) for (const active of columns.values()) active.push(i);
    else for (const bone of carried) columns.get(bone)?.push(i);
  }
  for (const [bone, active] of columns) {
    // Every column passed to the velocity reader already moves this bone.
    const rate: ReturnType<typeof prepareHumanJacobianVelocityY> =
      prepareHumanJacobianVelocityY(null, bone);
    byBone.set(
      bone,
      prepareHumanBodyFitRowsScaled(units, active, rate),
    );
    const mask: Uint8Array = new Uint8Array(units.length);
    for (let k: number = 0; k < active.length; ++k) mask[active[k]!] = 1;
    rawByBone.set(bone, { mask, rate });
  }
  return (
    { at, motions }: Pick<IHumanBodyFitRowsStep, "at" | "motions">,
    c: number,
    active?: readonly number[],
  ): number[] => {
    const owner: (typeof at.owners)[number] = at.owners[at.of[c]!]!;
    if (active === undefined)
      return byBone.get(owner)!(motions, at.spots[c]!);
    const entry = rawByBone.get(owner)!;
    const { mask, rate } = entry;
    const spot = at.spots[c]!;
    const out: number[] = new Array<number>(active.length);
    for (let k: number = 0; k < active.length; ++k) {
      const col: number = active[k]!;
      out[k] = mask[col] === 1 ? rate(motions[col]!, spot) * units[col]! : 0;
    }
    return out;
  };
}
