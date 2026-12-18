import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePlantChain,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { LimbReach } from "./LimbReach";

/**
 * Place a two-joint limb on a target in closed form, or say why it cannot.
 *
 * The middle joint's angle follows from the target's distance, the root aims
 * the limb at it, and the pole turns the middle joint into its plane
 * (ozz-animation 744eb9d99f, `src/animation/runtime/ik_two_bone_job.cc`,
 * `ComputeMidJoint` and `ComputeStartJoint`). The joint ranges leave arcs of
 * that turn, and the limb takes the admitted turn nearest the pole over every
 * bend branch (Tolani, Goswami and Badler 2000, Graphical Models 62:353,
 * sections 3.2.3 and 3.2.4).
 *
 * A placement counts only after its own end joint is measured. The distance,
 * the joint range and the end's rotation are answered apart, where ozz's
 * `reached` states the first alone.
 *
 * @param workspace The limb prepared under its pose, with the end rotation and
 *   the obstruction the goal asks.
 * @param target Where the end joint belongs, world metres.
 * @returns The placement, or the first requirement that no branch meets.
 */
export function solveLimbReach(
  {
    chain,
    placer,
    effector,
  }: Pick<
    AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
    "chain" | "placer" | "effector"
  >,
  target: IAutoMovieVector3,
): LimbReach {
  const props: IAutoMovieFitChainToTargetProps = { ...chain.props, target };
  const asked: IAutoMovieQuaternion | undefined = props.effectorRotation;
  const branches: AutoMovieCoreMotionKinematics.IHingedChainAdmission[] =
    placer.admitted(props);
  // A target on the root itself leaves no triangle for the hinge to close.
  if (branches.length === 0) return { type: "range", bone: props.chain.lower };
  const within: typeof branches = branches.filter(
    ({
      shortfall,
    }: AutoMovieCoreMotionKinematics.IHingedChainAdmission): boolean =>
      shortfall <= AutoMovieCoreFilmTolerance.REFINEMENT,
  );
  if (within.length === 0)
    return {
      type: "reach",
      missing: Math.min(
        ...branches.map(
          ({
            shortfall,
          }: AutoMovieCoreMotionKinematics.IHingedChainAdmission): number =>
            shortfall,
        ),
      ),
    };

  const candidates: ICandidate[] = within
    .flatMap(
      ({
        pole,
        seeds,
      }: AutoMovieCoreMotionKinematics.IHingedChainAdmission): ICandidate[] =>
        seeds.map(
          (seed: IAutoMovieSwivelSeed): ICandidate => ({
            seed,
            turn: Math.abs(seed.swivel - pole),
          }),
        ),
    )
    .sort((a: ICandidate, b: ICandidate): number => a.turn - b.turn);
  let blocked: boolean = false;
  let refused: AutoMovieHumanoidBone | undefined;
  for (const { seed, turn } of candidates) {
    const placement: AutoMovieCoreMotionKinematics.IHingedChainPlacement | null =
      placer.place(props, seed.swivel, seed.branch);
    if (placement === null) continue;
    const end: IAutoMovieChainBone = effector(placement.pose);
    const distance: number = AutoMovieCoreVector3.distance(
      end.worldPosition,
      target,
    );
    const rotation: number =
      asked === undefined
        ? 0
        : (AutoMovieCoreQuaternion.angle(end.worldRotation, asked) * 180) /
          Math.PI;
    if (distance > AutoMovieCoreFilmTolerance.REFINEMENT)
      refused ??= props.chain.upper;
    else if (rotation > AutoMovieCoreRomTolerance)
      refused ??= props.chain.effector;
    else if (placement.blocked > 0) blocked = true;
    else
      return {
        type: "reached",
        pose: placement.pose,
        seed: twisted(seed, placement.pose.joints, props.chain),
        turn,
        distance,
        rotation,
      };
  }
  return blocked
    ? { type: "clearance" }
    : { type: "range", bone: refused ?? refusedBone(within, props.chain) };
}

/** An admitted swivel and its turn from the pole, degrees. */
interface ICandidate {
  readonly seed: IAutoMovieSwivelSeed;
  readonly turn: number;
}

/** The seed with the twist the placed middle joint took, where it has one. */
function twisted(
  seed: IAutoMovieSwivelSeed,
  joints: readonly IAutoMovieJointPose[],
  { lower }: IAutoMoviePlantChain,
): IAutoMovieSwivelSeed {
  const twist: number | null | undefined = joints.find(
    ({ bone }: IAutoMovieJointPose): boolean => bone === lower,
  )?.twist;
  return typeof twist === "number" ? { ...seed, twist } : seed;
}

/** The joint that leaves the first branch no swivel. */
function refusedBone(
  branches: readonly AutoMovieCoreMotionKinematics.IHingedChainAdmission[],
  chain: IAutoMoviePlantChain,
): AutoMovieHumanoidBone {
  for (const { refused } of branches)
    if (refused !== null) return chain[refused];
  return chain.effector;
}
