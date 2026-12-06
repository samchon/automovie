import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import { prepareHumanFitBalanceVelocities } from "./prepareHumanFitBalanceVelocities";
import { prepareHumanJacobianVelocity } from "../../arm-trajectory/kinematics/prepareHumanJacobianVelocity";
import type { ISlopes } from "./prepare-human-fit-balance-slopes/ISlopes";
import type { ISlopesN } from "./prepare-human-fit-balance-slopes/ISlopesN";
import type { ISlopesT } from "./prepare-human-fit-balance-slopes/ISlopesT";

/**
 * Each edge's row slope: how fast each variable moves the centre inside that
 * edge, metres per the variable's unit.
 * Parameter body: The body.
 * Returns: The reader of one slope row per edge, one entry per variable, from the
 * resolved bones the motions were read on, the variables' motions, the balance
 * read on those bones, and the current centre velocities for these same body,
 * bones and ordered motions; computed here when absent.
 */
export function prepareHumanFitBalanceSlopes(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
  reading: IHumanFitBalanceReading,
  columns?: readonly IAutoMovieVector3[],
) => number[][] {
  return (
    bones: IAutoMovieResolvedBones,
    motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
    reading: IHumanFitBalanceReading,
    columns: readonly IAutoMovieVector3[] = prepareHumanFitBalanceVelocities(
      body,
      motions.map(
        (m: IAutoMovieMotionHumanJacobian.IMotion): typeof m.moves => m.moves,
      ),
    )(bones, motions),
  ): number[][] => {
    const riders: IHumanFitBalanceRider[] | undefined = reading.riders;
    const corners: IAutoMovieVector3[][] | undefined = riders?.map(
      (r: IHumanFitBalanceRider): IAutoMovieVector3[] =>
        motions.map(
          (m: IAutoMovieMotionHumanJacobian.IMotion): IAutoMovieVector3 =>
            prepareHumanJacobianVelocity(m.moves, r.bone)(m, r.world),
        ),
    );
    const c: IAutoMovieVector3 = reading.com;
    return reading.anchors.map((_: ISlopes, k: number): number[] => {
      const n: ISlopesN = reading.normals[k]!;
      const through: IHumanFitBalanceBaseThrough | undefined =
        reading.through?.[k];
      if (corners === undefined || through === undefined)
        return columns.map(
          (v: IAutoMovieVector3): number => n.x * v.x + n.z * v.z,
        );
      const p: IAutoMovieVector3 = riders![through.p]!.world;
      const vp: IAutoMovieVector3[] = corners[through.p]!;
      if (through.kind === "point")
        return columns.map(
          (v: IAutoMovieVector3, j: number): number =>
            n.x * (v.x - vp[j]!.x) + n.z * (v.z - vp[j]!.z),
        );
      const q: IAutoMovieVector3 = riders![through.q]!.world;
      const vq: IAutoMovieVector3[] = corners[through.q]!;
      const length: number = Math.hypot(q.x - p.x, q.z - p.z);
      const t: ISlopesT = {
        x: (q.x - p.x) / length,
        z: (q.z - p.z) / length,
      };
      if (through.kind === "cap") {
        // The cap turns with the segment: the centre's offset across it
        // times the segment's own turn.
        const across: number = -t.z * (c.x - p.x) + t.x * (c.z - p.z);
        return columns.map(
          (v: IAutoMovieVector3, j: number): number =>
            t.x * (v.x - vp[j]!.x) +
            t.z * (v.z - vp[j]!.z) +
            (across *
              (-t.z * (vq[j]!.x - vp[j]!.x) + t.x * (vq[j]!.z - vp[j]!.z))) /
              length,
        );
      }

      // A side moves at its corners' velocities blended where the
      // centre projects on it.
      const s: number = (t.x * (c.x - p.x) + t.z * (c.z - p.z)) / length;
      return columns.map(
        (v: IAutoMovieVector3, j: number): number =>
          n.x * (v.x - (1 - s) * vp[j]!.x - s * vq[j]!.x) +
          n.z * (v.z - (1 - s) * vp[j]!.z - s * vq[j]!.z),
      );
    });
  };
}
