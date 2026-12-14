import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineKinematicsTypes,
  AutoMovieEngineMotionDistalTwist,
  AutoMovieEngineMotionJointProjection,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistRange,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHingedArticulation,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResolvedJointAngles,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanArmObstacleBones } from "../arm-clearance/obstacles/readHumanArmObstacleBones";
import type { IHumanBendStrainHand } from "../bend-strain/IHumanBendStrainHand";
import { humanBendStrainHandOf } from "../bend-strain/humanBendStrainHandOf";
import { prepareHumanBendStrain } from "../bend-strain/prepareHumanBendStrain";
import { prepareHumanBendStrainLeast } from "../bend-strain/prepareHumanBendStrainLeast";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareCentre as autoMovieMotionHumanAuditTangleModelPrepareCentre } from "../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";
import { prepareArm as autoMovieMotionHumanAuditTanglePrepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { listResolvedBones } from "../prop-interception/listResolvedBones";
import type { IAutoMovieMotionHumanBendSweepResult } from "./IAutoMovieMotionHumanBendSweepResult";
import type { IFore } from "./IFore";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import type { IMid } from "./IMid";
import type { IPlacement } from "./IPlacement";
import type { ITwist } from "./ITwist";
import type { IWall } from "./IWall";
import { excess } from "./excess";
import { prepareHumanBendBound } from "./prepareHumanBendBound";

/**
 * Rank candidate elbows on a prepared arm's swivel circle.
 *
 * Score joint overshoot, trajectory clearance, and strain. The clearance audit
 * checks the upper arm and forearm against the trunk and legs.
 *
 * @param body The body, for the hand's range and the colliders.
 *
 * @param neutral The hanging arm's shoulder angles; null leaves the shoulder's
 * strain at 0.
 *
 * @param byStrain Whether the ranking is `humanBendSearchStrained`, whose
 * deviation is the strain: a cold sweep is then decided by branch and bound on
 * the strain's certified swivel-interval bound
 * (`AutoMovieMotionHumanBendBound`).
 *
 * @returns The chosen candidate with its true overshoot and its seed, or null
 * for a degenerate chain, at the wrist, world metres, the hand's world
 * rotation, when its turn counts as strain, the ranking of a candidate and the
 * seed of a nearby solve to refine instead of sweeping
 * (`IAutoMovieSwivelNear`).
 */
export function prepareHumanBendSweep(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  neutral: IAutoMovieResolvedJointAngles | null,
  byStrain: boolean = false,
  shared?: {
    readonly armBoth: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm>;
    readonly armUpper: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm>;
    readonly place: (
      bones: IAutoMovieResolvedBones,
    ) => IHumanColliderPlacementPlaced[];
    readonly solve: ReturnType<
      typeof AutoMovieEngineKinematics.prepareHingedArmArticulation
    >;
  },
): (
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion | undefined,
  score: (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
  near?: IAutoMovieSwivelNear,
  cutoff?: number,
) => IAutoMovieMotionHumanBendSweepResult | null {
  const prepared: IHumanBendChain["prepared"] = chain.prepared;
  const upperBone: AutoMovieHumanoidBone = prepared.chain.upper;
  const lowerBone: AutoMovieHumanoidBone = prepared.chain.lower;
  const handBone: AutoMovieHumanoidBone = prepared.chain.effector;
  const left: boolean = side === "left";
  const lowerAxes: IAutoMovieJointAxes | undefined = left
    ? chain.axes.leftLowerArm
    : chain.axes.rightLowerArm;
  if (lowerAxes === undefined) return (): null => null;
  const upperAxes: IAutoMovieJointAxes | undefined = left
    ? chain.axes.leftUpperArm
    : chain.axes.rightUpperArm;
  const handAxes: IAutoMovieJointAxes | undefined = left
    ? chain.axes.leftHand
    : chain.axes.rightHand;
  const upperRange: IAutoMovieJointConstraint | null =
    prepared.upperDomain.constraint;
  const upperBasis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      upperAxes ?? AutoMovieEngineDefaultJointAxes,
      "AutoMovieMotionHumanBendSearch axes",
    );
  const straining: ReturnType<typeof prepareHumanBendStrain> =
    prepareHumanBendStrain(chain, body, side, neutral, lowerAxes);
  const leasts: ReturnType<typeof prepareHumanBendStrainLeast> =
    prepareHumanBendStrainLeast(chain, neutral);

  // The two joints' bases and ranges are the rig's, fixed over the search:
  // admitted and resolved once, as the engine's own candidate scoring
  // reads them, instead of once a candidate.
  const lowerBasis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      lowerAxes,
      "AutoMovieMotionHumanBendSearch axes",
    );
  const upperOvershoot: (joint: IAutoMovieJointPose) => number =
    AutoMovieEngineKinematics.prepareJointRomOvershoot(upperBone, upperRange);
  const lowerOvershoot: (joint: IAutoMovieJointPose) => number =
    AutoMovieEngineKinematics.prepareJointRomOvershoot(
      lowerBone,
      prepared.lowerDomain.constraint,
    );
  const upperAngles: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      upperBasis,
      AutoMovieEngineHumanoidRestFrame[upperBone],
      prepared.upperDomain,
    );
  const lowerAngles: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      lowerBasis,
      AutoMovieEngineHumanoidRestFrame[lowerBone],
      prepared.lowerDomain,
    );
  // The upper arm's frame its swivel refusals read (`excluded`), with the
  // swing region of its gate prepared once for the sweep, as the engine's
  // fit reads its rig's `upperRange`; a joint without a gate refuses none.
  const upperFrame: IAutoMovieJointRotationFrame | undefined =
    AutoMovieEngineSwingTwistRange.of(upperBone);
  const upperJoint: IAutoMovieJointRotationFrame | undefined =
    upperFrame !== undefined &&
    upperRange !== null &&
    upperRange.swingTwist !== undefined &&
    upperRange.swingTwist !== null
      ? AutoMovieEngineSwingTwistRange.prepare(
          upperBone,
          upperFrame,
          upperRange,
        )
      : upperFrame;
  // The upper arm's range refuses swivels its overshoot can only score
  // above zero, which every ranking scores above zero in turn, so the
  // sweep spares them (`boxExcludedSwivels`), read in the frame the
  // overshoot reads it in.
  const excluded: ReturnType<
    typeof AutoMovieEngineKinematics.prepareBoxExcludedSwivels
  > = AutoMovieEngineKinematics.prepareBoxExcludedSwivels({
    basis: upperBasis,
    frame: AutoMovieEngineHumanoidRestFrame[upperBone],
    constraint: upperRange,
    joint: upperJoint,
  });

  // A place is admitted where the arm's trajectory admits it: the tangle audit's
  // reading of the two segments the elbow's place moves, the upper arm and
  // the forearm, against the trunk and the legs, past each probe's reference
  // by no more than the skin the trajectory admits
  // (`HUMAN_ARM_TRAJECTORY_DEPTH`). The reading is made on the chain's
  // placed body with only those two segments placed anew from the
  // candidate's joints, no pose resolved; its own broad phase proves a pair
  // clear from the parts' bounding spheres and reads the probes only of a
  // pair it cannot (`AutoMovieMotionHumanAuditTangle.arm`).
  const obstacles: readonly AutoMovieHumanoidBone[] =
    readHumanArmObstacleBones();
  const among: IAutoMovieMotionHumanAuditTangle.IAmong = {
    segments: [upperBone, lowerBone],
    obstacles,
    allowance: HUMAN_ARM_TRAJECTORY_DEPTH,
  };
  const m: IAutoMovieMotionHumanBody["tangle"] = body.tangle;
  // Body creation solves the hanging arms before it builds the tangle model.
  // The rig can already supply placed colliders at that stage.
  const hasTangle: boolean = m.parts.length > 0;
  const armBoth: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm> =
    shared !== undefined
      ? shared.armBoth
      : hasTangle
        ? autoMovieMotionHumanAuditTanglePrepareArm(body, side, among)
        : (): number => 0;
  const armUpper: ReturnType<
    typeof autoMovieMotionHumanAuditTanglePrepareArm
  > =
    shared !== undefined
      ? shared.armUpper
      : hasTangle
        ? autoMovieMotionHumanAuditTanglePrepareArm(body, side, {
            ...among,
            segments: [upperBone],
          })
        : armBoth;
  const profile: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    hasTangle ? chain.trunk.profile : [];
  // Profile indices owned by the upper arm and forearm, in order.
  const movingSlots: number[] = [];
  for (let i: number = 0; i < profile.length; ++i) {
    const bone: AutoMovieHumanoidBone = profile[i]!.bone;
    if (bone === upperBone || bone === lowerBone) movingSlots.push(i);
  }
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] =
    shared !== undefined
      ? shared.place
      : hasTangle
        ? prepareHumanCollidersPlaced(body, among.segments)
        : (): IHumanColliderPlacementPlaced[] => [];
  // The forearm's twist (`forearm`) is solved only where it can change the
  // reading. The twist turns the forearm about its own length, the line from
  // the elbow to the wrist on the canonical rig (the premise the engine's
  // split states, `AutoMovieEngineMotionChainTwist.split`), so each twisted
  // forearm part's bounding sphere lies inside one sphere about that line:
  // centred at the foot of the part's sphere centre on the line, its radius
  // the part's plus the centre's distance from the line. Where that sphere
  // meets no trunk or leg part's sphere, no twist puts a forearm probe in the
  // body or a body probe in the forearm (`AutoMovieMotionHumanAuditTangle.arm`
  // proves such pairs clear from the same spheres), so the forearm reads
  // clear at every twist and only the upper arm is read; elsewhere the twist
  // is solved and both are read.
  // The trunk's and the legs' spheres, fixed over the search and read only by
  // the twist test of a distally twisting forearm.
  const distal: boolean = lowerAxes.twistPlacement === "distal";
  const walls: readonly IWall[] = profile.flatMap(
    (part: IAutoMovieMotionHumanColliders.IPlaced, j: number): IWall[] =>
      distal && obstacles.some((bone): boolean => bone === part.bone)
        ? [
            {
              index: j,
              centre: autoMovieMotionHumanAuditTangleModelPrepareCentre(
                m.parts[j]!,
              )(part),
              radius: m.parts[j]!.radius,
            },
          ]
        : [],
  );
  const fores: readonly IFore[] = profile.flatMap(
    (part: IAutoMovieMotionHumanColliders.IPlaced, i: number): IFore[] =>
      distal && part.bone === lowerBone
        ? [
            {
              index: i,
              centre: autoMovieMotionHumanAuditTangleModelPrepareCentre(
                m.parts[i]!,
              ),
              radius: m.parts[i]!.radius,
              walls: walls.filter(
                ({ index }: IWall): boolean => !m.related[i]![index]!,
              ),
            },
          ]
        : [],
  );
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const upperIndex: number = AutoMovieEngineBoneIndex[upperBone];
  const lowerIndex: number = AutoMovieEngineBoneIndex[lowerBone];
  // Re-entrancy-guarded overwritten scratch workspace for per-candidate arm
  // collider placement; `armBoth`/`armUpper` return scalars without retaining
  // references to `bones` or `placed` (law-design.md).
  const scratchUpperBone: {
    bone: AutoMovieHumanoidBone;
    localRotation: IAutoMovieQuaternion;
    worldPosition: IAutoMovieVector3;
    worldRotation: IAutoMovieQuaternion;
  } = {
    bone: upperBone,
    localRotation: identity,
    worldPosition: chain.shoulder,
    worldRotation: identity,
  };
  const scratchLowerBone: {
    bone: AutoMovieHumanoidBone;
    localRotation: IAutoMovieQuaternion;
    worldPosition: IAutoMovieVector3;
    worldRotation: IAutoMovieQuaternion;
  } = {
    bone: lowerBone,
    localRotation: identity,
    worldPosition: chain.shoulder,
    worldRotation: identity,
  };
  const scratchBones: (IAutoMovieResolvedBone | undefined)[] = [];
  scratchBones[upperIndex] = scratchUpperBone;
  scratchBones[lowerIndex] = scratchLowerBone;
  const scratchPlaced: IAutoMovieMotionHumanColliders.IPlaced[] =
    profile.slice();
  const scratchPlacement: IPlacement = {
    bones: scratchBones,
    placed: scratchPlaced,
  };
  let scratchBusy: boolean = false;
  function writePlaced(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    lowerWorld: IAutoMovieQuaternion,
    ownScratch: boolean,
  ): IPlacement {
    if (ownScratch) {
      scratchUpperBone.worldRotation = upperWorld;
      scratchLowerBone.worldPosition = elbow;
      scratchLowerBone.worldRotation = lowerWorld;
      const fresh: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        place(scratchBones);
      for (let k: number = 0; k < movingSlots.length; ++k)
        scratchPlaced[movingSlots[k]!] = fresh[k]!;
      return scratchPlacement;
    }
    const bones: IAutoMovieResolvedBones = listResolvedBones([
      {
        bone: upperBone,
        localRotation: identity,
        worldPosition: chain.shoulder,
        worldRotation: upperWorld,
      },
      {
        bone: lowerBone,
        localRotation: identity,
        worldPosition: elbow,
        worldRotation: lowerWorld,
      },
    ]);
    const fresh: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      place(bones);
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] = profile.slice();
    for (let k: number = 0; k < movingSlots.length; ++k)
      placed[movingSlots[k]!] = fresh[k]!;
    return { bones, placed };
  }
  // Whether every forearm part, at any twist about the elbow-to-wrist line,
  // stays out of every trunk and leg part's sphere.
  function twistFree(
    elbow: IAutoMovieVector3,
    hinged: IAutoMovieQuaternion,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): boolean {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(hinged, prepared.effectorOffset),
    );
    return fores.every((fore: IFore): boolean => {
      const centre: IAutoMovieVector3 = fore.centre(placed[fore.index]!);
      const foot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        elbow,
        AutoMovieEngineVector3.scale(
          axis,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(centre, elbow),
            axis,
          ),
        ),
      );
      const reach: number =
        fore.radius + AutoMovieEngineVector3.distance(centre, foot);
      return fore.walls.every(
        (wall: IWall): boolean =>
          AutoMovieEngineVector3.distance(foot, wall.centre) >=
          reach + wall.radius,
      );
    });
  }
  // The arm's clearance where the forearm turns with its hinge alone.
  function clearHinged(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    hinged: IAutoMovieQuaternion,
  ): number {
    const own: boolean = !scratchBusy;
    if (own) scratchBusy = true;
    try {
      const at: IPlacement = writePlaced(elbow, upperWorld, hinged, own);
      return armBoth(at.bones, at.placed);
    } finally {
      if (own) scratchBusy = false;
    }
  }
  // The arm's clearance where the forearm takes its distal twist.
  function clearTwisted(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    hinged: IAutoMovieQuaternion,
    twisted: () => IAutoMovieQuaternion,
  ): number {
    const own: boolean = !scratchBusy;
    if (own) scratchBusy = true;
    try {
      const at: IPlacement = writePlaced(elbow, upperWorld, hinged, own);
      if (twistFree(elbow, hinged, at.placed))
        return armUpper(at.bones, at.placed);
      const exact: IPlacement = writePlaced(elbow, upperWorld, twisted(), own);
      return armBoth(exact.bones, exact.placed);
    } finally {
      if (own) scratchBusy = false;
    }
  }
  // Whether the clearance reads above 0: the same reading as `clear`, each
  // stopped at its first excess (`AutoMovieMotionHumanAuditTangle.arm`'s
  // `exceeded`), the upper arm read before the forearm's twist is solved, so
  // an arm the upper arm already refuses is never twisted.
  function blockedHinged(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    hinged: IAutoMovieQuaternion,
  ): boolean {
    const own: boolean = !scratchBusy;
    if (own) scratchBusy = true;
    try {
      const at: IPlacement = writePlaced(elbow, upperWorld, hinged, own);
      return armBoth(at.bones, at.placed, excess) > 0;
    } finally {
      if (own) scratchBusy = false;
    }
  }
  function blockedTwisted(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    hinged: IAutoMovieQuaternion,
    twisted: () => IAutoMovieQuaternion,
  ): boolean {
    const own: boolean = !scratchBusy;
    if (own) scratchBusy = true;
    try {
      const at: IPlacement = writePlaced(elbow, upperWorld, hinged, own);
      if (armUpper(at.bones, at.placed, excess) > 0) return true;
      if (twistFree(elbow, hinged, at.placed)) return false;
      const exact: IPlacement = writePlaced(elbow, upperWorld, twisted(), own);
      return armBoth(exact.bones, exact.placed, excess) > 0;
    } finally {
      if (own) scratchBusy = false;
    }
  }

  // The forearm is read where the fit puts it. With a hand rotation the fit
  // gives a distally twisting forearm its twist share of that rotation
  // (`AutoMovieEngineMotionChainTwist.split`), and a forearm's collider is
  // not round about its length, so the hinge's rotation alone would read a
  // forearm the fit never places. The engine's own solve is called on the
  // candidate with the inputs the fit hands it: the candidate's lower joint
  // clamped to the rig, the chain pose's hand, the frame above the lower
  // joint, the bases, rest frames and effector rest of the same chain plant,
  // and the nearby solve's twist where the search continues one, as a fit
  // continued from a seed continues its twist.
  const handBasis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      handAxes ?? AutoMovieEngineDefaultJointAxes,
      "AutoMovieMotionHumanBendSearch axes",
    );
  const twist: ITwist | undefined = distal ? prepareTwist() : undefined;
  function prepareTwist(): ITwist {
    const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        lowerBasis,
        AutoMovieEngineHumanoidRestFrame[lowerBone],
      );
    const clamps: {
      lower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
      effector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
    } = {
      lower: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        lowerBone,
        body.skeleton,
      ),
      effector: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        handBone,
        body.skeleton,
      ),
    };
    // The hand's clinical projection, the one the solve prepares for itself
    // when none is handed in (`AutoMovieEngineMotionDistalTwist.solve`):
    // prepared once for every candidate, as the arm planner prepares it
    // (`HumanArmTrajectoryDistal`).
    const projectHand: IAutoMoviePrepareJointRotationProjection.IProjector =
      AutoMovieEngineMotionJointProjection.prepare({
        domain: {
          bone: handBone,
          constraint: AutoMovieEngineKinematics.getConstraint(
            handBone,
            body.skeleton.bones.find(
              (bone: IAutoMovieBone): boolean => bone.bone === handBone,
            )?.constraint ?? null,
          ),
        },
        basis: handBasis,
        frame: AutoMovieEngineHumanoidRestFrame[handBone],
        clamp: clamps.effector,
      });
    return {
      compose: composeLower,
      clamp: clamps.lower,
      solve: AutoMovieEngineMotionDistalTwist.prepareSolve({
        lower: lowerBone,
        effector: handBone,
        lowerBasis,
        lowerFrame: AutoMovieEngineHumanoidRestFrame[lowerBone],
        effectorRest: prepared.effectorBaseRotation,
        effectorRestInverse: AutoMovieEngineQuaternion.inverse(
          prepared.effectorBaseRotation,
        ),
        effectorBasis: handBasis,
        effectorFrame: AutoMovieEngineHumanoidRestFrame[handBone],
        skeleton: body.skeleton,
        clamps,
        composeLower,
        preparedEffector: AutoMovieEngineMotionDistalTwist.prepare({
          effectorRest: prepared.effectorBaseRotation,
          effectorBasis: handBasis,
          effectorFrame: AutoMovieEngineHumanoidRestFrame[handBone],
        }),
        projectEffector: projectHand,
        projectEffectorWithQuaternion: projectHand.withQuaternion,
      }),
    };
  }
  // The chain's geometry and the solver fixed over every target
  // (`AutoMovieEngineHingedArmSwivel.prepare`).
  const swivel: ReturnType<ReturnType<typeof AutoMovieEngineHingedArmSwivel.prepare>> =
    AutoMovieEngineHingedArmSwivel.prepare({
      midOffset: prepared.lowerOffset,
      midRest: prepared.lowerRotation,
      endOffset: prepared.effectorOffset,
      hinge: lowerAxes.flexion,
    })(prepared.upper);
  const solve: ReturnType<typeof AutoMovieEngineKinematics.prepareHingedArmArticulation> =
    shared !== undefined
      ? shared.solve
      : AutoMovieEngineKinematics.prepareHingedArmArticulation({});
  // The lower joint's clinical angles and overshoot of a branch's lower
  // rotation.
  function midOf(lower: IAutoMovieQuaternion): IMid {
    const joint: IAutoMovieJointPose = {
      bone: lowerBone,
      ...lowerAngles(lower),
    };
    return { joint, overshoot: lowerOvershoot(joint) };
  }
  // The strain's certified bound over a bracket of swivels, for a cold sweep
  // ranked by the strain itself.
  const wrist: IHumanBendStrainHand = humanBendStrainHandOf(chain, body, side);
  const handFrame = left
    ? AutoMovieEngineHumanoidRestFrame.leftHand
    : AutoMovieEngineHumanoidRestFrame.rightHand;

  return (
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion | undefined,
    score: (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
    near?: IAutoMovieSwivelNear,
    cutoff?: number,
  ): IAutoMovieMotionHumanBendSweepResult | null => {
    const strained: ReturnType<typeof straining> = straining(rotation);
    const least: ((u: IAutoMovieResolvedJointAngles) => number) | null =
      leasts(rotation);
    function forearm(
      above: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      joint: IAutoMovieJointPose,
    ): IAutoMovieQuaternion {
      if (rotation === undefined || twist === undefined)
        return AutoMovieEngineQuaternion.multiply(above, lower);
      const twisted: IAutoMovieJointPose = twist.solve({
        joint: twist.clamp(joint),
        effector: chain.hand,
        above,
        rotation,
        ...(near?.twist === undefined ? {} : { reference: near.twist }),
      });
      return AutoMovieEngineQuaternion.multiply(above, twist.compose(twisted));
    }
    function read(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      mid: IMid,
      knownOvershoot?: number,
    ): IHumanBendSearchCandidate {
      const u: IAutoMovieResolvedJointAngles = upperAngles(upper);
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        prepared.upper.worldRotation,
        upper,
      );
      const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        chain.shoulder,
        AutoMovieEngineQuaternion.rotateVector(turned, prepared.lowerOffset),
      );
      const joint: IAutoMovieJointPose = mid.joint;
      const above: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        turned,
        prepared.lowerRotation,
      );
      const hinged: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        above,
        lower,
      );
      // With a hand rotation the strain's costly share is the hand's, read only
      // when a comparison asks for it; the shoulder's share bounds it from
      // below meanwhile (`humanBendStrainLeast`).
      // Each of a candidate's costly readings is made once, as the first
      // comparison that asks for it makes it.
      let strainAt: number | undefined;
      function exact(): number {
        return (strainAt ??= strained(u, (): IAutoMovieQuaternion => hinged));
      }
      let forearmAt: IAutoMovieQuaternion | undefined;
      function twisted(): IAutoMovieQuaternion {
        return (forearmAt ??= forearm(above, lower, joint));
      }
      let overshootAt: number | undefined = knownOvershoot;
      let positiveAt: boolean | undefined =
        knownOvershoot === undefined ? undefined : knownOvershoot > 0;
      // The joints' overshoot is cheap and bounds the whole from below; the
      // clearance is read only when a comparison needs the whole
      // (`hingedSwivelAhead`), so a place whose ranking key cannot beat an
      // admitted one is never posed.
      const floor: number =
        upperOvershoot({ bone: upperBone, ...u }) + mid.overshoot;
      const whole: () => number = !hasTangle
        ? (): number => floor
        : rotation === undefined || twist === undefined
          ? (): number =>
              positiveAt === false
                ? 0
                : floor + clearHinged(elbow, turned, hinged)
          : (): number =>
              positiveAt === false
                ? 0
                : floor + clearTwisted(elbow, turned, hinged, twisted);
      // Legality alone, learnt from the joints or the first excess of the
      // clearance; it agrees with `whole() > 0` and is memoized per candidate
      // so repeated comparisons against an incumbent do not re-run tangle.
      const positive: () => boolean = !hasTangle
        ? (): boolean => floor > 0
        : (): boolean =>
            (positiveAt ??=
              floor > 0 ||
              (overshootAt !== undefined
                ? overshootAt > 0
                : rotation === undefined || twist === undefined
                  ? blockedHinged(elbow, turned, hinged)
                  : blockedTwisted(elbow, turned, hinged, twisted)));
      return least === null
        ? {
            elbow,
            angles: u,
            get forearm(): IAutoMovieQuaternion {
              return twisted();
            },
            floor,
            get overshoot(): number {
              return (overshootAt ??= whole());
            },
            positive,
            strain: exact(),
          }
        : {
            elbow,
            angles: u,
            get forearm(): IAutoMovieQuaternion {
              return twisted();
            },
            floor,
            get overshoot(): number {
              return (overshootAt ??= whole());
            },
            positive,
            get strain(): number {
              return exact();
            },
            least: least(u),
          };
    }
    const bound:
      | NonNullable<
          AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]
        >
      | undefined =
      byStrain && near === undefined && neutral !== null
        ? prepareHumanBendBound({
            basis: upperBasis,
            frame: AutoMovieEngineHumanoidRestFrame[upperBone],
            range: upperRange,
            neutral,
            hand:
              rotation === undefined
                ? undefined
                : {
                    parent: prepared.upper.worldRotation,
                    rest: prepared.lowerRotation,
                    rotation,
                    axis: lowerAxes.twist,
                    range: prepared.lowerDomain.constraint?.twist,
                    handAxes: wrist.axes,
                    handFrame,
                    handRange: wrist.range,
                  },
          })
        : undefined;
    const solved: IAutoMovieHingedArticulation | null = solve({
        prepared: swivel.target(point),
        excluded,
        // A branch's candidates share its one lower rotation: its joint's
        // angles and overshoot are read once a branch.
        branch: (posed): IMid => midOf(posed(0).lower),
        score: (
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
          _swivel: number,
          _certified: ((swivel: number) => boolean) | undefined,
          mid: IMid,
        ): IHumanBendSearchScore => score(read(upper, lower, mid)),

        // A solve continued from a nearby one refines that one's swivel on
        // its branch, with no sweep (`IAutoMovieSwivelNear`).
        ...(near === undefined ? {} : { near }),
        ...(bound === undefined ? {} : { bound }),
        ...(cutoff === undefined ? {} : { cutoff }),
      });
    return solved === null
      ? null
      : {
          candidate: read(
            solved.upper,
            solved.lower,
            midOf(solved.lower),
            solved.overshoot,
          ),
          seed: { swivel: solved.swivel, branch: solved.branch },
        };
  };
}
