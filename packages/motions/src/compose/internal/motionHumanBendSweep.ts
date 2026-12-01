import {
  AutoMovieEngineDefaultJointAxes,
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
  IAutoMovieResolvedJointAngles,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangle } from "../../audit/internal/AutoMovieMotionHumanAuditTangle";
import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { readHumanArmObstacleBones } from "../../posture/internal/readHumanArmObstacleBones";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareHumanBendBound } from "./prepareHumanBendBound";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import { motionHumanBendStrain } from "./motionHumanBendStrain";
import type { IHumanBendChain } from "./IHumanBendChain";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { poseBones } from "../../posture/internal/poseBones";
import type { IHumanBendStrainHand } from "./IHumanBendStrainHand";
import { humanBendStrainHandOf } from "./humanBendStrainHandOf";
import { humanBendStrainLeast } from "./humanBendStrainLeast";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";

/*
 * The best elbow place of a prepared arm chain for a wrist's place under a
 * ranking: the engine's swivel sweep over the elbow's circle, each place read
 * for its joints' overshoot, the clearance the arm's trajectory admits (the tangle
 * audit's reading of the upper arm and the forearm against the trunk and the
 * legs, up to the trajectory's skin) and its strain
 * (`AutoMovieMotionHumanBendSearch`).
 * Parameter chain: The prepared chain.
 * Parameter body: The body, for the hand's range and the colliders.
 * Parameter side: The arm.
 * Parameter point: The wrist, world metres.
 * Parameter rotation: The hand's world rotation, when its turn counts as strain.
 * Parameter neutral: The hanging arm's shoulder angles; null leaves the shoulder's
 * strain at 0.
 * Parameter score: The ranking of a candidate.
 * Parameter near: The seed of a nearby solve to refine instead of sweeping
 * (`IAutoMovieSwivelNear`).
 * Parameter byStrain: Whether `score` is `humanBendSearchStrained`,
 * whose deviation is the strain: a cold sweep is then decided
 * by branch and bound on the strain's certified swivel-interval bound
 * (`AutoMovieMotionHumanBendBound`).
 * Returns: The chosen candidate with its true overshoot and its seed, or null
 * for a degenerate chain.
 */
export function motionHumanBendSweep(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion | undefined,
  neutral: IAutoMovieResolvedJointAngles | null,
  score: (
    candidate: IHumanBendSearchCandidate,
  ) => IHumanBendSearchScore,
  near?: IAutoMovieSwivelNear,
  byStrain: boolean = false,
): IAutoMovieMotionHumanBendSweepResult | null {
  const prepared: IHumanBendChain["prepared"] = chain.prepared;
  const upperBone: AutoMovieHumanoidBone = prepared.chain.upper;
  const lowerBone: AutoMovieHumanoidBone = prepared.chain.lower;
  const declaredLowerAxes: IAutoMovieJointAxes | undefined =
    chain.axes[lowerBone];
  if (declaredLowerAxes === undefined) return null;
  // Bound after narrowing: the hoisted `solve` below reads it.
  const lowerAxes: IAutoMovieJointAxes = declaredLowerAxes;
  const upperRange: IAutoMovieJointConstraint | null =
    prepared.upperDomain.constraint;
  const upperBasis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      chain.axes[upperBone] ?? AutoMovieEngineDefaultJointAxes,
      "AutoMovieMotionHumanBendSearch axes",
    );
  const strained: (
    u: IAutoMovieResolvedJointAngles,
    lowerWorld: () => IAutoMovieQuaternion,
  ) => number = motionHumanBendStrain(
    chain,
    body,
    side,
    rotation,
    neutral,
    lowerAxes,
  );

  const least: ((u: IAutoMovieResolvedJointAngles) => number) | null =
    humanBendStrainLeast(chain, rotation, neutral);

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

  // A place is admitted where the arm's trajectory admits it: the tangle audit's
  // reading of the two segments the elbow's place moves, the upper arm and
  // the forearm, against the trunk and the legs, past each probe's reference
  // by no more than the skin the trajectory admits
  // (`HUMAN_ARM_TRAJECTORY_DEPTH`). The reading is made on the chain's
  // placed body with only those two segments placed anew from the
  // candidate's joints, no pose resolved; its own broad phase proves a pair
  // clear from the parts' bounding spheres and reads the probes only of a
  // pair it cannot (`AutoMovieMotionHumanAuditTangle.arm`).
  const among: IAutoMovieMotionHumanAuditTangle.IAmong = {
    segments: new Set<AutoMovieHumanoidBone>([upperBone, lowerBone]),
    obstacles: readHumanArmObstacleBones(),
    allowance: HUMAN_ARM_TRAJECTORY_DEPTH,
  };
  const profile: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, poseBones(body, chain.pose));
  const moved: number[] = [];
  profile.forEach(
    (part: IAutoMovieMotionHumanColliders.IPlaced, i: number): void => {
      if (among.segments.has(part.bone)) moved.push(i);
    },
  );
  const place: ((
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
) => IHumanColliderPlacementPlaced[]) =
    prepareHumanCollidersPlaced(body, among.segments);
  // The trunk's prepared depths are kept from candidate to candidate; the
  // moved segments' are dropped with each placement (`M.beyond`).
  const targets: NonNullable<
    Parameters<typeof AutoMovieMotionHumanAuditTangle.arm>[4]
  > = [];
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
  const m: IAutoMovieMotionHumanBody["tangle"] = body.tangle;
  const upperOnly: IAutoMovieMotionHumanAuditTangle.IAmong = {
    ...among,
    segments: new Set<AutoMovieHumanoidBone>([upperBone]),
  };
  const fores: number[] = moved.filter(
    (index: number): boolean => profile[index]!.bone === lowerBone,
  );
  // The trunk's and the legs' spheres, fixed over the search, read on the
  // first twist test.
  let walls: IAutoMovieMotionHumanBendSweepWall[] | undefined;
  function wallsOf(): IAutoMovieMotionHumanBendSweepWall[] {
    if (walls !== undefined) return walls;
    walls = [];
    profile.forEach(
      (part: IAutoMovieMotionHumanColliders.IPlaced, j: number): void => {
        if (!among.obstacles.has(part.bone)) return;
        walls!.push({
          index: j,
          centre: AutoMovieMotionHumanAuditTangleModel.centre(
            part,
            m.parts[j]!,
          ),
          radius: m.parts[j]!.radius,
        });
      },
    );
    return walls;
  }
  function placedAt(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    lowerWorld: IAutoMovieQuaternion,
  ): {
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
    placed: IAutoMovieMotionHumanColliders.IPlaced[];
  } {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map([
      [
        upperBone,
        {
          bone: upperBone,
          localRotation: AutoMovieEngineQuaternion.identity(),
          worldPosition: chain.shoulder,
          worldRotation: upperWorld,
        },
      ],
      [
        lowerBone,
        {
          bone: lowerBone,
          localRotation: AutoMovieEngineQuaternion.identity(),
          worldPosition: elbow,
          worldRotation: lowerWorld,
        },
      ],
    ]);
    const fresh: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      place(bones);
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] = [...profile];
    moved.forEach((index: number, k: number): void => {
      placed[index] = fresh[k]!;
      targets[index] = undefined;
    });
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
    return fores.every((i: number): boolean => {
      const centre: IAutoMovieVector3 =
        AutoMovieMotionHumanAuditTangleModel.centre(placed[i]!, m.parts[i]!);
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
        m.parts[i]!.radius + AutoMovieEngineVector3.distance(centre, foot);
      return wallsOf().every(
        (wall: IAutoMovieMotionHumanBendSweepWall): boolean =>
          m.related[i]![wall.index]! ||
          AutoMovieEngineVector3.distance(foot, wall.centre) >=
            reach + wall.radius,
      );
    });
  }
  function clear(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    hinged: IAutoMovieQuaternion,
    twisted: () => IAutoMovieQuaternion,
  ): number {
    const at: {
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
    placed: IAutoMovieMotionHumanColliders.IPlaced[];
  } = placedAt(elbow, upperWorld, hinged);
    if (!distal || twistFree(elbow, hinged, at.placed))
      return AutoMovieMotionHumanAuditTangle.arm(
        body,
        at.bones,
        side,
        at.placed,
        targets,
        undefined,
        distal ? upperOnly : among,
      );
    const exact: {
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
    placed: IAutoMovieMotionHumanColliders.IPlaced[];
  } = placedAt(
      elbow,
      upperWorld,
      twisted(),
    );
    return AutoMovieMotionHumanAuditTangle.arm(
      body,
      exact.bones,
      side,
      exact.placed,
      targets,
      undefined,
      among,
    );
  }
  // Whether the clearance reads above 0: the same reading as `clear`, each
  // stopped at its first excess (`AutoMovieMotionHumanAuditTangle.arm`'s
  // `exceeded`), the upper arm read before the forearm's twist is solved, so
  // an arm the upper arm already refuses is never twisted.
  function blocked(
    elbow: IAutoMovieVector3,
    upperWorld: IAutoMovieQuaternion,
    hinged: IAutoMovieQuaternion,
    twisted: () => IAutoMovieQuaternion,
  ): boolean {
    const excess: (degrees: number) => boolean = (degrees: number): boolean =>
      degrees > 0;
    const at: {
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
    placed: IAutoMovieMotionHumanColliders.IPlaced[];
  } = placedAt(elbow, upperWorld, hinged);
    if (!distal)
      return (
        AutoMovieMotionHumanAuditTangle.arm(
          body,
          at.bones,
          side,
          at.placed,
          targets,
          excess,
          among,
        ) > 0
      );
    if (
      AutoMovieMotionHumanAuditTangle.arm(
        body,
        at.bones,
        side,
        at.placed,
        targets,
        excess,
        upperOnly,
      ) > 0
    )
      return true;
    if (twistFree(elbow, hinged, at.placed)) return false;
    const exact: {
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
    placed: IAutoMovieMotionHumanColliders.IPlaced[];
  } = placedAt(
      elbow,
      upperWorld,
      twisted(),
    );
    return (
      AutoMovieMotionHumanAuditTangle.arm(
        body,
        exact.bones,
        side,
        exact.placed,
        targets,
        excess,
        among,
      ) > 0
    );
  }

  // A branch's candidates share one lower rotation, the same record, and
  // differ only in the swivel of the upper arm, so the lower joint's
  // clinical angles and overshoot are read once per record: the same
  // values, read once.
  let mid: IAutoMovieMotionHumanBendSweepMid | undefined;
  function midOf(
    lower: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanBendSweepMid {
    if (mid !== undefined && mid.rotation === lower) return mid;
    const joint: IAutoMovieJointPose = {
      bone: lowerBone,
      ...AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        lower,
        lowerBasis,
        AutoMovieEngineHumanoidRestFrame[lowerBone],
        prepared.lowerDomain,
      ),
    };
    mid = { rotation: lower, joint, overshoot: lowerOvershoot(joint) };
    return mid;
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
  const distal: boolean =
    rotation !== undefined && lowerAxes.twistPlacement === "distal";
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer = AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
    lowerBasis,
    AutoMovieEngineHumanoidRestFrame[lowerBone],
  );
  const handBone: AutoMovieHumanoidBone = prepared.chain.effector;
  const handBasis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      chain.axes[handBone] ?? AutoMovieEngineDefaultJointAxes,
      "AutoMovieMotionHumanBendSearch axes",
    );
  const clamps: { lower: Clamp; effector: Clamp } | undefined = distal
    ? {
        lower: AutoMovieEngineKinematics.clampJointToSkeletonOf(
          lowerBone,
          body.skeleton,
        ),
        effector: AutoMovieEngineKinematics.clampJointToSkeletonOf(
          handBone,
          body.skeleton,
        ),
      }
    : undefined;
  const preparedHand: AutoMovieEngineMotionDistalTwist.IPrepared | undefined =
    distal
      ? AutoMovieEngineMotionDistalTwist.prepare({
          effectorRest: prepared.effectorBaseRotation,
          effectorBasis: handBasis,
          effectorFrame: AutoMovieEngineHumanoidRestFrame[handBone],
        })
      : undefined;
  const handRestInverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(prepared.effectorBaseRotation);
  // The hand's clinical projection, the one the solve prepares for itself
  // when none is handed in (`AutoMovieEngineMotionDistalTwist.solve`):
  // prepared once for every candidate, as the arm planner prepares it
  // (`HumanArmTrajectoryDistal`).
  const projectHand:
    | IAutoMoviePrepareJointRotationProjection.IProjector
    | undefined = distal
    ? AutoMovieEngineMotionJointProjection.prepare({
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
        clamp: clamps!.effector,
      })
    : undefined;
  function forearm(
    turned: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    const above: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      turned,
      prepared.lowerRotation,
    );
    if (!distal) return AutoMovieEngineQuaternion.multiply(above, lower);
    const twisted: IAutoMovieJointPose = AutoMovieEngineMotionDistalTwist.solve(
      {
        joint: clamps!.lower(midOf(lower).joint),
        effector: chain.hand,
        above,
        lowerBasis,
        lowerFrame: AutoMovieEngineHumanoidRestFrame[lowerBone],
        effectorRest: prepared.effectorBaseRotation,
        effectorRestInverse: handRestInverse,
        effectorBasis: handBasis,
        effectorFrame: AutoMovieEngineHumanoidRestFrame[handBone],
        rotation: rotation!,
        skeleton: body.skeleton,
        ...(near?.twist === undefined ? {} : { reference: near.twist }),
        clamps: clamps!,
        composeLower,
        preparedEffector: preparedHand!,
        projectEffector: projectHand!,
        projectEffectorWithQuaternion: projectHand!.withQuaternion,
      },
    );
    return AutoMovieEngineQuaternion.multiply(above, composeLower(twisted));
  }
  function read(
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ): IHumanBendSearchCandidate {
    const u: IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        upper,
        upperBasis,
        AutoMovieEngineHumanoidRestFrame[upperBone],
        prepared.upperDomain,
      );
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      prepared.upper.worldRotation,
      upper,
    );
    const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      chain.shoulder,
      AutoMovieEngineQuaternion.rotateVector(turned, prepared.lowerOffset),
    );
    // With a hand rotation the strain's costly share is the hand's, read only
    // when a comparison asks for it; the shoulder's share bounds it from
    // below meanwhile (`humanBendStrainLeast`).
    let strain: number | undefined;
    function exact(): number {
      return (strain ??= strained(
        u,
        (): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(turned, prepared.lowerRotation),
            lower,
          ),
      ));
    }
    let fore: IAutoMovieQuaternion | undefined;
    function twisted(): IAutoMovieQuaternion {
      return (fore ??= forearm(turned, lower));
    }
    // The joints' overshoot is cheap and bounds the whole from below; the
    // clearance is read only when a comparison needs the whole
    // (`hingedSwivelAhead`), so a place whose ranking key cannot beat an
    // admitted one is never posed.
    const floor: number =
      upperOvershoot({ bone: upperBone, ...u }) + midOf(lower).overshoot;
    const hinged: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(turned, prepared.lowerRotation),
      lower,
    );
    let overshoot: number | undefined;
    function whole(): number {
      return (overshoot ??= floor + clear(elbow, turned, hinged, twisted));
    }
    // Legality alone, learnt from the joints or the first excess of the
    // clearance where the whole is not yet read; it agrees with `whole() > 0`.
    let refused: boolean | undefined;
    function positive(): boolean {
      if (overshoot !== undefined) return overshoot > 0;
      return (refused ??= floor > 0 || blocked(elbow, turned, hinged, twisted));
    }
    return least === null
      ? {
          elbow,
          angles: u,
          get forearm(): IAutoMovieQuaternion {
            return twisted();
          },
          floor,
          get overshoot(): number {
            return whole();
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
            return whole();
          },
          positive,
          get strain(): number {
            return exact();
          },
          least: least(u),
        };
  }
  // The strain's certified bound over a bracket of swivels, for a cold sweep
  // ranked by the strain itself.
  const wrist: IHumanBendStrainHand = humanBendStrainHandOf(
    chain,
    body,
    side,
  );
  const bound:
    | NonNullable<AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]>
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
                  handFrame: AutoMovieEngineHumanoidRestFrame[`${side}Hand`],
                  handRange: wrist.range,
                },
        })
      : undefined;
  function solve() {
    return AutoMovieEngineKinematics.hingedArmArticulation({
      upper: prepared.upper,
      midOffset: prepared.lowerOffset,
      midRest: prepared.lowerRotation,
      endOffset: prepared.effectorOffset,
      hinge: lowerAxes.flexion,
      target: point,
      // The upper arm's range refuses swivels its overshoot can only score
      // above zero, which every ranking scores above zero in turn, so the
      // sweep spares them (`boxExcludedSwivels`), read in the frame the
      // overshoot reads it in.
      excluded: (
        upper: (swivel: number) => IAutoMovieQuaternion,
      ): ((low: number, high: number) => boolean) =>
        AutoMovieEngineKinematics.boxExcludedSwivels({
          basis: upperBasis,
          frame: AutoMovieEngineHumanoidRestFrame[upperBone],
          constraint: upperRange,
          joint: upperJoint,
          rotation: upper,
        }),
      score: (
        upper: IAutoMovieQuaternion,
        lower: IAutoMovieQuaternion,
      ): IHumanBendSearchScore => {
        return score(read(upper, lower));
      },

      // A solve continued from a nearby one refines that one's swivel on
      // its branch, with no sweep (`IAutoMovieSwivelNear`).
      ...(near === undefined ? {} : { near }),
      ...(bound === undefined ? {} : { bound }),
    });
  }
  function complete() {
    const solved: IAutoMovieHingedArticulation | null = solve();
    return solved === null
      ? null
      : {
          candidate: read(solved.upper, solved.lower),
          seed: { swivel: solved.swivel, branch: solved.branch },
        };
  }
  return complete();
}

/*
 * A trunk or leg part the forearm's twist test reads: its index in the
 * placement, its bounding sphere's centre, world metres, and its radius,
 * metres.
 */
type IAutoMovieMotionHumanBendSweepWall = {
  index: number;
  centre: IAutoMovieVector3;
  radius: number;
};

/*
 * A rig clamp of one joint's clinical angles
 * (`AutoMovieEngineKinematics.clampJointToSkeletonOf`).
 */
type Clamp = (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

/*
 * The record of `IAutoMovieMotionHumanBendSweepMid`'s site: a branch's lower
 * rotation, its clinical joint and that joint's overshoot.
 */
type IAutoMovieMotionHumanBendSweepMid = {
  rotation: IAutoMovieQuaternion;
  joint: IAutoMovieJointPose;
  overshoot: number;
};

type IAutoMovieMotionHumanBendSweepResult = {
  candidate: IHumanBendSearchCandidate;
  seed: IAutoMovieSwivelSeed;
};
