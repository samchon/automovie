import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmJacobian,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import { HUMAN_ARM_DIMENSIONS } from "../../../posture/internal/HUMAN_ARM_DIMENSIONS";
import { prepareEncodeHumanArm } from "../../../posture/internal/prepareEncodeHumanArm";
import { prepareHumanArmFrame } from "../../../posture/internal/prepareHumanArmFrame";
import { prepareHumanArmSetup } from "../../../posture/internal/prepareHumanArmSetup";
import { prepareResolveHumanArmChain } from "../../../posture/internal/prepareResolveHumanArmChain";
import { prepareHumanArmJacobianColumns } from "./prepareHumanArmJacobianColumns";

/**
 * One arm of a body on a pose, read at an arm moved by an offset in the
 * planner's coordinates: every coordinate's column, and the chain at any
 * coordinates, the forward kinematics the columns differentiate.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The reader, at the pose the arm is read on, its clinical triples,
 * encoded clamped (`encodeHumanArm`), and what is added to each of the nine
 * coordinates, so a coordinate may lie past its range, none when absent, of
 * the coordinates read at, the free ones (a hinge's fixed angle is not), their
 * columns in that order and the chain.
 */
export function prepareReadHumanArmJacobian(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  offset?: readonly number[],
) => IAutoMovieMotionHumanArmJacobian.IReadResult {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(
    body,
    side,
  );
  const frame: ReturnType<typeof prepareHumanArmFrame> = prepareHumanArmFrame(
    setup,
    true,
  );
  const free: number[] = [];
  for (let d: number = 0; d < HUMAN_ARM_DIMENSIONS; ++d)
    if (setup.free[d]!) free.push(d);
  const columns: ReturnType<typeof prepareHumanArmJacobianColumns> = prepareHumanArmJacobianColumns(
    setup,
    free,
  );
  const encode: ReturnType<typeof prepareEncodeHumanArm> =
    prepareEncodeHumanArm(setup);
  const resolve: ReturnType<typeof prepareResolveHumanArmChain> =
    prepareResolveHumanArmChain(setup);
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    offset: readonly number[] = [],
  ): IAutoMovieMotionHumanArmJacobian.IReadResult => {
    const at: IAutoMovieMotionHumanArmGeometry.IFrame = frame({
      pose,
      others: [],
    });
    const c: number[] = encode(arm).map(
      (v: number, d: number): number => v + (offset[d] ?? 0),
    );
    const chain: ReturnType<typeof resolve> = resolve(at);
    return {
      c,
      free,
      columns: columns(at)(c, chain(c)),
      chain: (
        q: readonly number[],
      ): IAutoMovieMotionHumanArmJacobian.IChain => chain(q),
    };
  };
}
