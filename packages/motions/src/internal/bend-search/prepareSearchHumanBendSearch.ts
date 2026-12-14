import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanArmObstacleBones } from "../arm-clearance/obstacles/readHumanArmObstacleBones";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareArm as autoMovieMotionHumanAuditTanglePrepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import { humanBendSearchStrained } from "./humanBendSearchStrained";
import { prepareHumanBendChain } from "./prepareHumanBendChain";
import { prepareHumanBendSweep } from "./prepareHumanBendSweep";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";

/**
 * Prepare the search `solve` and `strain` share, on one body's arm.
 *
 * @returns The stage of a posture, or its trunk, which prepares the chain. When
 * several wrist goals on it are ranked by strain, prepare their shared sweep
 * there too. The reader takes the wrist's place, the hand's rotation and the
 * ranking of a candidate, given the prepared chain. The ranking's overshoot is
 * positive wherever the candidate's is, so the swivels the upper arm's range
 * refuses are spared; it gives the best candidate, or the reason there is none
 * (no arm chain, a wrist out of reach).
 */
export function prepareSearchHumanBendSearch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
  sharedStrain?: boolean,
) => (
  goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
  rank: (
    chain: IHumanBendChain,
  ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
  cutoff?: number,
) => IHumanBendSearchCandidate | string {
  const trunked: (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  ) => IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(body);
  const chainOf = prepareHumanBendChain(body, side);
  const neutral: IHumanBendSearchAngles | null = body.hanging[side];
  // Prepare body-and-side-invariant tangle audits, collider placers, and the
  // hinged-arm articulation solver once per prepared search instead of once
  // per posture/goal sweep.
  const upperBone: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperArm" : "rightUpperArm";
  const lowerBone: AutoMovieHumanoidBone =
    side === "left" ? "leftLowerArm" : "rightLowerArm";
  const hasTangle: boolean = body.tangle.parts.length > 0;
  const among: IAutoMovieMotionHumanAuditTangle.IAmong = {
    segments: [upperBone, lowerBone],
    obstacles: readHumanArmObstacleBones(),
    allowance: HUMAN_ARM_TRAJECTORY_DEPTH,
  };
  const armBoth: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm> =
    hasTangle
      ? autoMovieMotionHumanAuditTanglePrepareArm(body, side, among)
      : (): number => 0;
  const armUpper: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm> =
    hasTangle
      ? autoMovieMotionHumanAuditTanglePrepareArm(body, side, {
          ...among,
          segments: [upperBone],
        })
      : armBoth;
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = hasTangle
    ? prepareHumanCollidersPlaced(body, among.segments)
    : (): IHumanColliderPlacementPlaced[] => [];
  const shared = {
    armBoth,
    armUpper,
    place,
    solve: AutoMovieEngineKinematics.prepareHingedArmArticulation({}),
  } as const;
  return (
    placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
    sharedStrain: boolean = false,
  ) => {
    const chain: IHumanBendChain | null = chainOf(
      placed.trunk ?? trunked(placed.posture),
    );
    const byStrain: ReturnType<typeof prepareHumanBendSweep> | undefined =
      sharedStrain && chain !== null && neutral !== null
        ? prepareHumanBendSweep(chain, body, side, neutral, true, shared)
        : undefined;
    return (
      goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
      rank: (
        chain: IHumanBendChain,
      ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
      cutoff?: number,
    ): IHumanBendSearchCandidate | string => {
      if (chain === null || neutral === null) return "the rig has no arm chain";
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(goal.point, chain.shoulder),
      );
      if (distance > chain.span)
        return `the wrist is ${distance.toFixed(3)} m from the shoulder and the arm is ${chain.span.toFixed(3)} m long`;
      const ranking: (
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore = rank(chain);
      const strained: boolean = ranking === humanBendSearchStrained;
      const sweep: ReturnType<typeof prepareHumanBendSweep> =
        (strained ? byStrain : undefined) ??
        prepareHumanBendSweep(chain, body, side, neutral, strained, shared);
      const { point, rotation } = goal;
      return (
        sweep(point, rotation, ranking, undefined, cutoff)?.candidate ??
        "the arm chain is degenerate"
      );
    };
  };
}
