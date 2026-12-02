import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieSolveDistalTwist,
  IAutoMovieSwingTwistResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionJointProjection } from "./AutoMovieEngineMotionJointProjection";
import type { IAutoMovieEngineMotionJointProjectionPairReader } from "./IAutoMovieEngineMotionJointProjectionPairReader";
import type { IAutoMovieEngineMotionJointProjectionReader } from "./IAutoMovieEngineMotionJointProjectionReader";
import type { IAutoMovieEngineMotionWristChord } from "./IAutoMovieEngineMotionWristChord";

/**
 * Fixed-source effector readers and one solve's paired candidate/result
 * records.
 */
export namespace AutoMovieEngineMotionDistalTwist {
  /**
   * The twist a distally twisting mid bone (a forearm, which pronates and
   * supinates about its own length beyond the elbow's hinge) takes so its
   * effector (a wrist, which flexes and deviates but cannot twist) can reach a
   * requested rotation.
   *
   * The effector reads its rotation as clinical angles in its own Euler
   * convention, and the share it cannot take is that convention's twist. The
   * mid bone's twist composes last in its own articulation, `A = Abd Flex T(u,
   * r)`, so the effector's local rotation is `rest^-1 T(u, -r) K` with `K`
   * fixed by the pose above and the request. Explicit flexion-abduction-twist
   * likewise keeps the lower twist last and selects the corresponding matrix
   * entries when the effector uses that chart. The effector's rig twist is
   * `atan2(P, Q)` of two components of that rotation applied to its flexion
   * (and, for a distal effector, abduction) axis
   * (`decomposeJointRotationOnBasis`), and each component of a vector turned
   * about `u` by `-r` is `alpha + beta cos r + gamma sin r`. Asking the
   * effector's twist to stand at its clinical zero is therefore one equation,
   * `A + B cos r + C sin r = 0`, solved in closed form: at most two forearm
   * twists, the circle the hand turns on as the forearm twists crossing the
   * rotations the wrist's two angles make. Of those inside the forearm's range,
   * the range's two ends and the start, the one whose effector, clamped to its
   * own range, shows the request most nearly is taken, and between equals the
   * one nearest the start: the current twist plus the swing-twist share
   * (`swingTwist`) of the change from the effector's current rotation to the
   * requested one. So only the residual beyond the current pose moves, a
   * request near the current hand rotation prefers a nearby forearm twist. The
   * bounded candidate law is retained; it does not globally minimize over both
   * joints. Every candidate is ranked through the same effector projection that
   * final orientation uses. A continued solve (`reference`, the twist a fit of
   * a nearby pose chose) starts from that twist itself, clamped to the range,
   * and keeps its basin: the feasible value nearest the previous solution
   * (Tolani, Goswami and Badler 2000, section 3.2.4), the frame-to-frame
   * coherence an animation system's IK keeps (Aristidou et al. 2018, "Inverse
   * kinematics techniques in computer graphics: a survey", Comput. Graph. Forum
   * 37:35, section 7), where the least miss over all candidates jumps between
   * the range's ends as an unreachable request moves. The basin is the
   * effector's twist share `φ` beyond its zero, which the wrist misses by `|φ|`
   * before its own range clamps; `|φ|` peaks where `φ` is a half turn (the
   * equation's other root) and where `φ` turns back from zero (a second
   * first-order equation), so the peaks around the start bound its basin in
   * closed form, and of the start, the basin's root, its turning twist and the
   * range ends inside it establish the best candidate miss. Starting from the
   * preceding twist, take the crossing into that candidate's angular tolerance.
   * The fit hands the forearm in at its hinge's own twist, so the estimate
   * reads the change from that twist, and for a hand turned about half a turn
   * from it (pointing down a vertical sleeve beside the shoulder) it falls on
   * either side of the peak between the two ends, frame by frame.
   *
   * @param props The mid joint's and the effector's current clinical angles;
   *   `above`, the world rotation the mid joint's articulation composes after
   *   (its parent's world rotation and its rest); the mid and effector bases
   *   (normalized) and rest frames; the fixed lower-to-effector rotation,
   *   including unchanged intermediate bones and the effector rest; the
   *   requested effector world rotation; the skeleton whose ranges clamp; and,
   *   from a caller that solves many candidates, the two joints' clamps
   *   resolved once on that skeleton
   *   (`AutoMovieEngineKinematics.prepareClampJointToSkeletonOf`) and optional shared
   *   effector projection prepared for those same axes, frame, domain and
   *   clamp. An optional effectorRestInverse must be Quaternion.inverse of that
   *   exact fixed rest frame; otherwise this solve computes it once for all
   *   trials. Optional articulation readers return this joint's raw
   *   composition, its rig-zero-twist composition and the actual held effector
   *   world-relative composition. They run at the original first-use sites;
   *   callers may share only unchanged joint/basis/frame inputs, never
   *   target-dependent answers. An optional composeLower belongs to this
   *   request on that same admitted lower basis/frame; it shares pure axis
   *   factors with the caller's immediate lower recomposition while still
   *   validating each joint and returning its fresh outer product; a private
   *   matching inner pair may also be shared. Optional preparedEffector borrows
   *   the fixed effector-frame readings from prepare under exactly the same
   *   rest, admitted basis and clinical frame. readHeldInverse may share
   *   Quaternion.inverse of the actual held raw quaternion. Its raw reader and
   *   angle/frame admission still run first, and the inverse callback runs only
   *   at the original inverse-use site. The target, preceding frame and
   *   admitted inputs stay unchanged throughout this synchronous solve,
   *   including while its pure readers/clamps run.
   * @returns The reader of one request, its joints, `above`, rotation and
   *   reference: the mid joint with its twist solved, clamped to the rig's
   *   range.
   */
  export function prepareSolve(
    props: IBody,
  ): (request: IRequest) => IAutoMovieJointPose {
    const solve: (request: IRequest) => ISolution = prepareSolveProjection(
      props,
      false,
    );
    return (request: IRequest): IAutoMovieJointPose => solve(request).joint;
  }

  /**
   * A candidate's exact local demand and raw displayed effector articulation.
   *
   * The local demand and selected articulation belong to the same actual query
   * under fixed basis/rest/domain/clamp dependencies. The joint is copied in
   * clinical degrees and the quaternion remains raw, preserving final display's
   * normalization boundary. No score or approximate key replaces the original
   * demand.
   */
  export interface IProjection {
    /** Normalized local target used by that candidate's actual projector query. */
    local: IAutoMovieQuaternion;

    /**
     * Actual selected effector articulation in clinical degrees, copied for
     * this result.
     */
    joint: IAutoMovieJointPose;

    /** Its selected raw articulation, before the score's normalization. */
    quaternion: IAutoMovieQuaternion;
  }

  /**
   * The selected lower joint paired with its completed effector projection.
   *
   * This joint is the lower articulation; projection.joint is the effector.
   * Both describe the same bounded-search winner. A paired solve always scores
   * its start, so projection is required, and consumers recompute their actual
   * demand from the selected lower clamp before reuse.
   */
  export interface IResult {
    /** Selected clamped mid joint, with the ordinary entry's ownership. */
    joint: IAutoMovieJointPose;

    /** Actual selected-candidate projection, retained from the bounded search. */
    projection: IProjection;
  }

  /**
   * Run the identical bounded candidate law and also return the winning
   * candidate's completed local demand and raw effector projection. A consumer
   * may reuse that projection only for a component-identical local demand under
   * the same unchanged projector dependencies. The final lower joint is the
   * actual clamp and the consumer recomputes its demand; an earlier score never
   * substitutes a different requested rotation.
   *
   * One selected fixed-size reading survives the solve; at most the current and
   * selected readings are retained during it, with no target history. Candidate
   * count, score/tie order and every numerical projection in the solve remain
   * unchanged. Callers release the fresh result after composing the actual
   * displayed world rotation.
   *
   * Ordinary and paired entries share one search, candidate order and TIE.
   * Paired mode only retains the winning query's actual effector joint/raw
   * quaternion and local target, adding fixed-size current/selected readings.
   * Exact matching avoids another projection; a different demand still runs its
   * own query. These readings never cross targets or operations and the
   * selected caller-owned result retains no solver, history or handles.
   */
  export function prepareWithProjection(
    props: IBody,
  ): (request: IRequest) => IResult {
    const solve: (request: IRequest) => ISolution = prepareSolveProjection(
      props,
      true,
    );
    return (request: IRequest): IResult => {
      const result: ISolution = solve(request);
      return { joint: result.joint, projection: result.projection! };
    };
  }

  /** The interface contract (`IAutoMovieSolveDistalTwist.IZero`). */
  export type IZero = IAutoMovieSolveDistalTwist.IZero;

  /** The interface contract (`IAutoMovieSolveDistalTwist.IPrepared`). */
  export type IPrepared = IAutoMovieSolveDistalTwist.IPrepared;

  /**
   * Borrow one operation's unchanged effector rest, admitted basis and clinical
   * frame. Construction admits no angle or unused frame. Each reader computes
   * its original expression once, where a solve first needs it, then lends the
   * derived record unchanged. Release the object with this operation; a new
   * rest, basis or clinical frame requires a new preparation.
   */
  export function prepare(
    props: Pick<
      IBody,
      "effectorRest" | "effectorBasis" | "effectorFrame"
    >,
  ): IPrepared {
    const rest: IAutoMovieQuaternion = props.effectorRest;
    const basis: IAutoMovieJointAxes = props.effectorBasis;
    const abduction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rest,
      basis.abduction,
    );
    const flexion: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rest,
      basis.flexion,
    );
    const handed: number =
      AutoMovieEngineVector3.dot(
        basis.twist,
        AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
      ) >= 0
        ? 1
        : -1;
    const phi: number =
      (handed *
        (AutoMovieEngineKinematics.prepareToRigAngle(
          props.effectorFrame?.twist,
        )(0) ?? 0) *
        Math.PI) /
      180;
    const zero: IAutoMovieSolveDistalTwist.IZero = {
      cosine: Math.cos(phi),
      sine: Math.sin(phi),
    };
    return {
      abduction: (): IAutoMovieVector3 => abduction,
      flexion: (): IAutoMovieVector3 => flexion,
      zero: (): IAutoMovieSolveDistalTwist.IZero => zero,
    };
  }

  /**
   * What every solve of one chain shares: the interface demand's fixed inputs,
   * with the readers and projectors an operation prepared once for this same
   * chain.
   */
  export interface IBody
    extends Pick<
      IAutoMovieSolveDistalTwist.IProps,
      | "lowerBasis"
      | "lowerFrame"
      | "effectorRest"
      | "effectorBasis"
      | "effectorFrame"
      | "skeleton"
      | "clamps"
    > {
    /** The mid bone. */
    lower: AutoMovieHumanoidBone;

    /** The effector bone. */
    effector: AutoMovieHumanoidBone;

    /**
     * The inverse of `effectorRest`, already computed; absent, the solve
     * inverts it.
     */
    effectorRestInverse?: IAutoMovieQuaternion;

    /**
     * The effector's clinical projection of a raw rotation; absent, the solve
     * prepares it from the effector's basis and frame.
     */
    projectEffector?: IAutoMovieEngineMotionJointProjectionReader;

    /**
     * The same projection paired with its raw quaternion; absent, the prepared
     * projector's own paired reader is used.
     */
    projectEffectorWithQuaternion?: IAutoMovieEngineMotionJointProjectionPairReader;

    /**
     * The mid bone's prepared clinical composition on its basis; absent, the
     * solve prepares it.
     */
    composeLower?: AutoMovieEngineKinematicsJointRotation.IComposer;

    /**
     * The effector's fixed-source readers (`prepare`); absent, the solve
     * prepares them.
     */
    preparedEffector?: IPrepared;
  }

  /** One solve's request: the interface demand's live inputs. */
  export interface IRequest
    extends Pick<
      IAutoMovieSolveDistalTwist.IProps,
      "joint" | "effector" | "above" | "rotation" | "reference"
    > {
    /**
     * The mid bone's articulated rotation at `joint`; absent, it is composed
     * from the joint.
     */
    readArticulated?: () => IAutoMovieQuaternion;

    /**
     * The mid bone's rotation with its twist removed; absent, it is composed
     * from the joint.
     */
    readUntwisted?: () => IAutoMovieQuaternion;

    /**
     * The effector's held world rotation; absent, it is composed from `above`
     * and the mid bone.
     */
    readHeldRotation?: () => IAutoMovieQuaternion;

    /** The inverse of a held rotation; absent, the solve inverts it. */
    readHeldInverse?: (heldRaw: IAutoMovieQuaternion) => IAutoMovieQuaternion;
  }
}

/*
 * Prepare the solves of one chain, optionally retaining only the selected
 * candidate's actual projection.
 */
function prepareSolveProjection(
  props: AutoMovieEngineMotionDistalTwist.IBody,
  paired: boolean,
): (request: AutoMovieEngineMotionDistalTwist.IRequest) => ISolution {
  // Each joint's clamp, handed in by a sweep that resolved it once for all
  // its candidates, or prepared once per skeleton and bone.
  const clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    props.clamps?.lower ??
    AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      props.lower,
      props.skeleton,
    );
  const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    props.clamps?.effector ??
    AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      props.effector,
      props.skeleton,
    );
  const preparedProject:
    | IAutoMoviePrepareJointRotationProjection.IProjector
    | undefined =
    props.projectEffector === undefined
      ? AutoMovieEngineMotionJointProjection.prepare({
          domain: {
            bone: props.effector,
            constraint: AutoMovieEngineKinematics.getConstraint(
              props.effector,
              props.skeleton.bones.find(
                (record: IAutoMovieBone): boolean =>
                  record.bone === props.effector,
              )?.constraint ?? null,
            ),
          },
          basis: props.effectorBasis,
          frame: props.effectorFrame,
          clamp: clampEffector,
        })
      : undefined;
  const project: IAutoMovieEngineMotionJointProjectionReader =
    preparedProject ?? props.projectEffector!;
  const projectWithQuaternion: PairReader | undefined =
    props.projectEffectorWithQuaternion ?? preparedProject?.withQuaternion;
  const composeEffector: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      props.effectorBasis,
      props.effectorFrame,
    );
  const effectorRestInverse: IAutoMovieQuaternion =
    props.effectorRestInverse ??
    AutoMovieEngineQuaternion.inverse(props.effectorRest);
  const lowerRotation: AutoMovieEngineKinematicsJointRotation.IComposer =
    props.composeLower ??
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      props.lowerBasis,
      props.lowerFrame,
    );
  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      props.lowerBasis,
      props.lowerFrame,
    );
  const splitTwist: (
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistResult =
    AutoMovieEngineMath.prepareDecomposeSwingTwist(props.lowerBasis.twist);
  const toClinical: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(props.lowerFrame?.twist);
  const restTwist: number | null = toClinical(0);

  // How far the effector, clamped to its range, shows its asked rotation.
  const chord: IAutoMovieEngineMotionWristChord | undefined =
    projectWithQuaternion?.chord;
  const e: IAutoMovieJointAxes = props.effectorBasis;
  const fixed: AutoMovieEngineMotionDistalTwist.IPrepared =
    props.preparedEffector ??
    AutoMovieEngineMotionDistalTwist.prepare({
      effectorRest: props.effectorRest,
      effectorBasis: e,
      effectorFrame: props.effectorFrame,
    });
  const abduction: IAutoMovieVector3 = fixed.abduction();
  const flexion: IAutoMovieVector3 = fixed.flexion();
  const { cosine, sine }: AutoMovieEngineMotionDistalTwist.IZero = fixed.zero();
  const harmonic: (n: IAutoMovieVector3, x: IAutoMovieVector3) => Harmonic =
    prepareHarmonic(props.lowerBasis.twist);
  // Explicit F·A·T reads twist from minus the flexion/abduction matrix
  // entry and the flexion diagonal, as the inverse chart does.
  const charted: boolean = e.rotationOrder === "flexion-abduction-twist";
  const missed: (local: IAutoMovieQuaternion) => IMiss = prepareMissed(
    project,
    projectWithQuaternion,
    composeEffector,
    paired,
  );
  return (request: AutoMovieEngineMotionDistalTwist.IRequest): ISolution => {
    function clampedAt(twist: number): IAutoMovieJointPose {
      return clampLower({ ...request.joint, twist });
    }
    function effectorOf(joint: IAutoMovieJointPose): IAutoMovieQuaternion {
      // The same three coordinates on this fixed basis/frame compose the
      // original articulation, so its already completed needed rotation is exact.
      const unchanged: boolean =
        Object.is(joint.flexion, request.joint.flexion) &&
        Object.is(joint.abduction, request.joint.abduction) &&
        Object.is(joint.twist, request.joint.twist);
      const carried: IAutoMovieQuaternion = unchanged
        ? needed
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineQuaternion.multiply(
                request.above,
                lowerRotation(joint),
              ),
            ),
            request.rotation,
          );
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(effectorRestInverse, carried),
      );
    }

    // The start: the current twist plus the twist, about the mid bone's axis,
    // of the change from the effector's current rotation to the requested one.
    const articulated: IAutoMovieQuaternion =
      request.readArticulated?.() ?? lowerRotation(request.joint);
    const needed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.multiply(request.above, articulated),
      ),
      request.rotation,
    );
    const held: IAutoMovieQuaternion =
      request.readHeldRotation?.() ??
      AutoMovieEngineQuaternion.multiply(
        props.effectorRest,
        composeEffector(request.effector),
      );
    const { twist }: IAutoMovieSwingTwistResult =
      splitTwist(
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            needed,
            request.readHeldInverse?.(held) ??
              AutoMovieEngineQuaternion.inverse(held),
          ),
        ),
      );
    const turned: number =
      decomposeLower(
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(articulated, twist),
        ),
      ).twist ?? 0;
    // A continued solve starts from the twist it continues (Tolani, Goswami
    // and Badler 2000: the feasible value nearest the previous solution), not
    // from the estimate: the fit hands the forearm in at its hinge's own twist,
    // so the estimate reads the change from that twist, and for a hand turned
    // about half a turn from it the estimate falls on either side of the
    // barrier between the range's ends, frame by frame.
    const asked: number = request.reference ?? turned;
    const askedJoint: IAutoMovieJointPose = clampedAt(asked);
    const start: number = askedJoint.twist ?? 0;

    // K: the request seen from the mid bone's articulation before its twist.
    const untwisted: IAutoMovieQuaternion =
      request.readUntwisted?.() ??
      lowerRotation({ ...request.joint, twist: restTwist });
    // Both raw readers still ran. Equal components on this query's unchanged
    // above/request give the same original multiply-inverse-multiply result.
    const sameRawRotation: boolean =
      Object.is(articulated.x, untwisted.x) &&
      Object.is(articulated.y, untwisted.y) &&
      Object.is(articulated.z, untwisted.z) &&
      Object.is(articulated.w, untwisted.w);
    const K: IAutoMovieQuaternion = sameRawRotation
      ? needed
      : AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(request.above, untwisted),
          ),
          request.rotation,
        );
    const x: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      K,
      e.flexion,
    );
    const [P, Q]: Harmonic[] = charted
      ? [
          harmonic(
            flexion,
            AutoMovieEngineQuaternion.rotateVector(K, e.abduction),
          ),
          harmonic(flexion, x),
        ]
      : e.twistPlacement === "distal"
        ? [
            harmonic(abduction, x),
            harmonic(
              abduction,
              AutoMovieEngineQuaternion.rotateVector(K, e.abduction),
            ),
          ]
        : [harmonic(abduction, x), harmonic(flexion, x)];
    const [A, B, C]: number[] = [0, 1, 2].map(
      (i: number): number =>
        (charted ? -P![i]! : P![i]!) * cosine - Q![i]! * sine,
    );

    // The forearm's range, and the clinical twist of each solution inside it.
    const low: number = clampedAt(-1e6).twist ?? 0;
    const high: number = clampedAt(1e6).twist ?? 0;
    const candidates: number[] = [low, high];
    for (const r of sinusoidZeros([A!, B!, C!])) {
      const clinical: number = toClinical((r * 180) / Math.PI) ?? 0;
      // The alias of the solution nearest the range's middle.
      const middle: number = (low + high) / 2;
      candidates.push(clinical - 360 * Math.round((clinical - middle) / 360));
    }

    // The candidate whose clamped effector misses least; between equals, the
    // nearest to the start.
    const startJoint: IAutoMovieJointPose =
      start === asked ? askedJoint : clampedAt(start);
    const startRead: IMiss = missed(effectorOf(startJoint));
    let chosen: number = start;
    let chosenJoint: IAutoMovieJointPose = startJoint;
    let chosenRead: IMiss = startRead;

    // A start the effector shows within TIE can be neither beaten, since no
    // miss is below zero, nor tied by a twist nearer to itself.
    if (startRead.miss <= TIE && startJoint.twist === start)
      return { joint: startJoint, projection: startRead.projection };

    // A continued solve keeps the start's basin (Tolani, Goswami and Badler
    // 2000: the feasible value nearest the previous solution), the basin of
    // the effector's twist share `φ = atan2(E, G)` beyond its clinical zero,
    // `E = R sin φ` the equation above and `G = R cos φ`: the wrist cannot
    // twist, so it misses its request by `|φ|` before its own range clamps.
    // `|φ|` peaks where `φ` is a half turn (the equation's root with `G < 0`)
    // and where `φ` turns back away from zero (`E G' - G E' = 0`, itself
    // first-order in the twist), so those twists bound the start's basin, in
    // closed form. Its least, at its other root, its other turning twist or a
    // range end it meets, sets the tolerance by the actual miss. The
    // least miss over every candidate jumps from one end of the range to the
    // other where an unreachable request's two ends cross, between two frames,
    // and a descent over sparse candidates hops a peak between neighbours;
    // the basin moves with the request instead.
    if (request.reference !== undefined) {
      const G: number[] = [0, 1, 2].map(
        (i: number): number =>
          (charted ? -P![i]! : P![i]!) * sine + Q![i]! * cosine,
      );
      const E: number[] = [A!, B!, C!];
      // E G' - G E' = k0 + k1 cos r + k2 sin r (both first-order sinusoids).
      const turning: number[] = [
        B! * G[2]! - C! * G[1]!,
        A! * G[2]! - G[0]! * C!,
        G[0]! * B! - A! * G[1]!,
      ];
      const peaks: number[] = [];
      const troughs: number[] = [];
      for (const r of sinusoidZeros(E)) {
        const g: number = sinusoidAt(G, r);
        if (g !== 0)
          (g < 0 ? peaks : troughs).push(toClinical((r * 180) / Math.PI) ?? 0);
      }
      for (const r of sinusoidZeros(turning)) {
        // φ' = -(E G' - G E') / R², so φ'' there has the sign of
        // k1 sin r - k2 cos r: a peak of |φ| where it and φ differ in sign.
        const side: number =
          Math.atan2(sinusoidAt(E, r), sinusoidAt(G, r)) *
          (turning[1]! * Math.sin(r) - turning[2]! * Math.cos(r));
        if (side !== 0)
          (side < 0 ? peaks : troughs).push(
            toClinical((r * 180) / Math.PI) ?? 0,
          );
      }
      let below: number = -Infinity;
      let above: number = Infinity;
      for (const peak of peaks) {
        const under: number = peak + 360 * Math.floor((start - peak) / 360);
        below = Math.max(below, under);
        above = Math.min(above, under + 360);
      }
      const from: number = Math.max(low, below);
      const to: number = Math.min(high, above);
      const basin: number[] = [start];
      if (from === low) basin.push(low);
      if (to === high) basin.push(high);
      for (const trough of troughs) {
        const alias: number = trough - 360 * Math.round((trough - start) / 360);
        if (alias >= from && alias <= to) basin.push(alias);
      }
      // A twist listed twice reads the same miss again: it neither beats nor,
      // at its own distance, ties more nearly than it did.
      for (const twist of basin) {
        if (twist === chosen) continue;
        // A candidate the chord bound puts beyond the best miss and a second
        // tie width (the candidates' own rounding reserve below) can neither
        // win nor tie, so its projection is not read.
        const joint: IAutoMovieJointPose = clampedAt(twist);
        const demand: IAutoMovieQuaternion = effectorOf(joint);
        if (chord !== undefined) {
          const outside: number = chosenRead.miss + 2 * TIE;
          if (chord(demand) > outside * outside) continue;
        }
        const read: IMiss = missed(demand);
        if (
          read.miss < chosenRead.miss ||
          (read.miss === chosenRead.miss &&
            Math.abs(twist - start) < Math.abs(chosen - start))
        ) {
          chosen = twist;
          chosenJoint = joint;
          chosenRead = read;
        }
      }
      const ceiling: number = chosenRead.miss + TIE;
      if (startRead.miss <= ceiling)
        return { joint: startJoint, projection: startRead.projection };

      // Project the previous twist onto this branch's error band. At a simple
      // crossing its boundary approaches the start as the excess approaches
      // zero. Switching straight to the best candidate would jump in angle.
      // Dowell and Jarratt (1971) close the bracket from its two known scores.
      const direction: number = Math.sign(chosen - start);
      const travel: number = Math.abs(chosen - start);
      const readAt = (distance: number): IReading => {
        const joint: IAutoMovieJointPose = clampedAt(
          start + direction * distance,
        );
        return { distance, joint, read: missed(effectorOf(joint)) };
      };
      const inside: IReading[] = [];
      const { high: inBand } = AutoMovieEngineMath.bracketedCrossing({
        f: (distance: number): number => {
          const reading: IReading = readAt(distance);
          const error: number = reading.read.miss - ceiling;
          if (error <= 0) inside.push(reading);
          return error;
        },
        past: (error: number): boolean => error <= 0,
        low: 0,
        high: travel,
        known: {
          low: startRead.miss - ceiling,
          high: chosenRead.miss - ceiling,
        },
        tolerance: (TIE * 180) / Math.PI,
      });
      if (inBand === travel)
        return { joint: chosenJoint, projection: chosenRead.projection };
      // A boundary short of the travel is the last distance the crossing read
      // inside the band.
      const last: IReading | undefined = inside[inside.length - 1];
      const { joint, read }: IReading =
        last !== undefined && last.distance === inBand ? last : readAt(inBand);
      return { joint, projection: read.projection };
    }

    // A candidate that clamps to a twist already read is the same pose: the
    // same miss, never strictly nearer, so it is not read again.
    const read: number[] = [startJoint.twist ?? 0];
    for (const twist of candidates) {
      const joint: IAutoMovieJointPose = clampedAt(twist);
      const clamped: number = joint.twist ?? 0;
      if (!read.every((other: number): boolean => other !== clamped)) continue;
      read.push(clamped);
      const demand: IAutoMovieQuaternion = effectorOf(joint);
      if (chord !== undefined) {
        // A candidate beyond even the nearest-start tie cannot win. Reserve
        // a second tie width for the original normalized Hamilton/atan2 score's
        // rounding. The lower bound is squared, so this needs no angle read.
        const outside: number = chosenRead.miss + 2 * TIE;
        if (chord(demand) > outside * outside) continue;
      }
      const missing: IMiss = missed(demand);
      if (
        missing.miss < chosenRead.miss - TIE ||
        (Math.abs(missing.miss - chosenRead.miss) <= TIE &&
          Math.abs(clamped - start) <
            Math.abs((chosenJoint.twist ?? 0) - start))
      ) {
        chosenJoint = joint;
        chosenRead = missing;
      }
    }
    return { joint: chosenJoint, projection: chosenRead.projection };
  };
}

/*
 * A paired effector projection, which may carry its wrist chord bound.
 */
type PairReader = IAutoMovieEngineMotionJointProjectionPairReader &
  AutoMovieEngineMotionJointProjection.IChorded;

/*
 * Prepare how far the effector, clamped to its range, shows a local demand, and
 * in paired mode the projection it shows.
 */
function prepareMissed(
  project: IAutoMovieEngineMotionJointProjectionReader,
  projectWithQuaternion: PairReader | undefined,
  composeEffector: AutoMovieEngineKinematicsJointRotation.IComposer,
  paired: boolean,
): (local: IAutoMovieQuaternion) => IMiss {
  const projection: (
    local: IAutoMovieQuaternion,
  ) => IAutoMoviePrepareJointRotationProjection.IProjection =
    projectWithQuaternion ??
    ((
      local: IAutoMovieQuaternion,
    ): IAutoMoviePrepareJointRotationProjection.IProjection => {
      const joint: IAutoMovieJointPose = project(local);
      return { joint, quaternion: composeEffector(joint) };
    });
  return (local: IAutoMovieQuaternion): IMiss => {
    const {
      joint,
      quaternion,
    }: IAutoMoviePrepareJointRotationProjection.IProjection = projection(local);
    return {
      miss: AutoMovieEngineQuaternion.angleAfterNormalize(quaternion, local),
      projection: paired
        ? {
            local,
            joint: {
              bone: joint.bone,
              flexion: joint.flexion,
              abduction: joint.abduction,
              twist: joint.twist,
            },
            quaternion: {
              x: quaternion.x,
              y: quaternion.y,
              z: quaternion.z,
              w: quaternion.w,
            },
          }
        : undefined,
    };
  };
}

/*
 * Prepare `n . T(u, -r) x = alpha + beta cos r + gamma sin r` (Rodrigues).
 */
function prepareHarmonic(
  u: IAutoMovieVector3,
): (n: IAutoMovieVector3, x: IAutoMovieVector3) => Harmonic {
  return (n: IAutoMovieVector3, x: IAutoMovieVector3): Harmonic => {
    const along: number =
      AutoMovieEngineVector3.dot(n, u) * AutoMovieEngineVector3.dot(u, x);
    const across: number = AutoMovieEngineVector3.dot(n, x) - along;
    return [
      along,
      across,
      -AutoMovieEngineVector3.dot(n, AutoMovieEngineVector3.cross(u, x)),
    ];
  };
}

/*
 * The mean, cosine and sine coefficients of a first-order sinusoid.
 */
type Harmonic = [number, number, number];

/*
 * A twist's effector miss, radians, and in paired mode the projection it shows.
 */
interface IMiss {
  miss: number;
  projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
}

/*
 * A distance from the start toward the chosen twist, degrees, with the mid
 * articulation clamped there and its effector miss.
 */
interface IReading {
  distance: number;
  joint: IAutoMovieJointPose;
  read: IMiss;
}

/*
 * Existing distal-candidate angular tie policy, radians; this is not a
 * numerical-roundoff bound or a reached-target threshold.
 */
const TIE: number = 1e-6;

/*
 * `h[0] + h[1] cos r + h[2] sin r`, `r` radians.
 */
function sinusoidAt(h: readonly number[], r: number): number {
  return h[0]! + h[1]! * Math.cos(r) + h[2]! * Math.sin(r);
}

/*
 * The at most two angles, radians, where `h[0] + h[1] cos r + h[2] sin r` is
 * zero: `atan2(h[2], h[1]) ± acos(-h[0] / R)`, `R` the harmonic's amplitude;
 * none where it never reaches zero or has no amplitude.
 */
function sinusoidZeros(h: readonly number[]): number[] {
  const radius: number = Math.hypot(h[1]!, h[2]!);
  if (radius <= 1e-12 || Math.abs(h[0]!) > radius) return [];
  const centre: number = Math.atan2(h[2]!, h[1]!);
  const spread: number = Math.acos(Math.max(-1, Math.min(1, -h[0]! / radius)));
  return [centre + spread, centre - spread];
}

/*
 * Internal joint-only and paired modes share one candidate search.
 */
interface ISolution {
  /*
   * Selected actual clamped mid articulation.
   */
  joint: IAutoMovieJointPose;

  /*
   * Retained only in paired mode, after at least the start was scored.
   */
  projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
}
