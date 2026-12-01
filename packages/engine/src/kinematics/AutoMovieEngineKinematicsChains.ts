import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTwoBoneArticulation,
  IAutoMovieTwoBoneChainArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";
import { segmentBoxBound } from "../physics/internal/segmentBoxBound";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import { AutoMovieEngineBoneIndex } from "./AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "./AutoMovieEngineKinematics";
import { aimRotationImplementation } from "./internal/aimRotationImplementation";
import type { Gap } from "./internal/curlColliderGap";
import { curlColliderGap } from "./internal/curlColliderGap";
import { indexResolvedBones } from "./internal/indexResolvedBones";

/** Contact-driven chain closure and two-bone articulation. */
export namespace AutoMovieEngineKinematicsChains {
  /** Fixed source geometry ready to answer repeated target queries. */
  export interface ITwoBonePrepared {
    /** Prepare one target point against this fixed chain. */
    target(point: IAutoMovieVector3): ITwoBonePreparedTarget | null;
  }

  /** One target point ready for bend-normal articulation. */
  export interface ITwoBonePreparedTarget {
    /** Solve this target using the requested bend normal. */
    solve(bendNormal?: IAutoMovieVector3): IAutoMovieTwoBoneArticulation;
  }

  /**
   * Execute proximal-first contact closure across the requested chains.
   */
  export function curlChainUntilContact(
    input: IAutoMovieCurlChainUntilContact.IInput,
  ): IAutoMovieCurlChainUntilContact.IResult {
    const step: number = input.step ?? 1;
    if (step <= 0) throw new Error("A curl step must be positive");
    for (const collider of input.colliders) validateCurlChain(collider.shape);
    const distances: Gap[] = input.colliders.map(curlColliderGap);

    // FCL's distance broad phase (`segmentBoxBound`): a collider whose box
    // lies no nearer a phalanx's box than the least gap found so far cannot
    // lower it, so its exact distance is not read, and the nearest box is
    // read first. The gap read is the least of those read, the same value to
    // the bit. A collider with a rest overlap reads a composite of several
    // distances (`curlColliderGap`) and is always read.
    const count: number = input.colliders.length;
    const boxes: (IAutoMoviePhysicalShapeBounds.IResult | null)[] =
      input.colliders.map(
        (
          collider: IAutoMovieCurlChainUntilContact.ICollider,
        ): IAutoMoviePhysicalShapeBounds.IResult | null =>
          collider.restOverlap === undefined ||
          collider.shape.kind !== "capsule"
            ? AutoMovieEnginePhysics.physicalShapeBounds(
                collider.frame,
                collider.shape,
              )
            : null,
      );
    // Each bone's joint, the last record of a repeated bone, and the bones in
    // the order the pose lists them; a curled joint the pose lacks follows.
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    const listed: AutoMovieHumanoidBone[] = [];
    function set(joint: IAutoMovieJointPose): void {
      const index: number = AutoMovieEngineBoneIndex[joint.bone];
      if (joints[index] === undefined) listed.push(joint.bone);
      joints[index] = joint;
    }
    for (const joint of input.pose.joints) set(joint);
    function pose(): IAutoMoviePose {
      return {
        ...input.pose,
        joints: listed.map(
          (bone: AutoMovieHumanoidBone): IAutoMovieJointPose =>
            joints[AutoMovieEngineBoneIndex[bone]]!,
        ),
      };
    }

    // The pose with one joint at a trial flexion.
    function tried(
      bone: AutoMovieHumanoidBone,
      flexion: number,
    ): IAutoMoviePose {
      const previous: IAutoMovieJointPose | undefined =
        joints[AutoMovieEngineBoneIndex[bone]];
      const trial: IAutoMovieJointPose = {
        bone,
        flexion,
        abduction: previous?.abduction ?? 0,
        twist: previous?.twist ?? 0,
      };
      const own: IAutoMovieJointPose[] = pose().joints;
      return {
        ...input.pose,
        joints:
          previous === undefined
            ? [...own, trial]
            : own.map(
                (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
                  joint.bone === bone ? trial : joint,
              ),
      };
    }
    const reports: IAutoMovieCurlChainUntilContact.IChainResult[] = [];

    for (const chain of input.chains) {
      if (
        chain.radii.length !== chain.bones.length ||
        !chain.radii.every((radius: number): boolean => radius > 0)
      )
        throw new Error(
          "A curled chain needs one positive radius for each of its bones",
        );
      const flexion: number[] = [];

      // Admit the first actual trial, after its original overwrite. Earlier
      // admission could expose an initial record that this trial replaces.
      const opening: AutoMovieHumanoidBone | undefined = chain.bones[0];
      const fixed: IAutoMovieSkeletonPoseResolution.IOverlayReader | undefined =
        opening === undefined
          ? undefined
          : input.resolution?.preparePose(
              tried(
                opening,
                joints[AutoMovieEngineBoneIndex[opening]]?.flexion ?? 0,
              ),
              chain.bones,
            );

      // The gap of the phalanges from the k-th onward under the current angles
      // with joint k at a trial flexion, and the farthest point of those
      // phalanges from joint k, metres. Flexing joint k turns them rigidly
      // about it, so that distance is the same at every trial angle.
      function read(k: number, angle: number): ICurlReading {
        const trial: IAutoMoviePose = tried(chain.bones[k]!, angle);
        const resolved: IAutoMovieResolvedBones =
          fixed === undefined
            ? indexResolvedBones(
                AutoMovieEngineKinematics.resolvePose(
                  trial,
                  input.skeleton,
                  input.jointAxes,
                  input.restFrames,
                  input.topology,
                ),
              )
            : fixed.resolveMap(
                trial.joints.filter((joint: IAutoMovieJointPose): boolean =>
                  chain.bones.includes(joint.bone),
                ),
              );
        const bounds: Float64Array = new Float64Array(count);
        let least: number = Infinity;
        let pivot: IAutoMovieVector3 | undefined;
        let far: number = 0;
        for (let i: number = k; i < chain.bones.length; i++) {
          const from: IAutoMovieResolvedBone | undefined =
            resolved[AutoMovieEngineBoneIndex[chain.bones[i]!]];
          if (from === undefined)
            throw new Error(
              `A curled chain needs the resolvable bone ${chain.bones[i]}`,
            );
          const next: AutoMovieHumanoidBone | undefined = chain.bones[i + 1];
          const to: IAutoMovieVector3 =
            next === undefined
              ? AutoMovieEngineVector3.add(
                  from.worldPosition,
                  AutoMovieEngineQuaternion.rotateVector(
                    from.worldRotation,
                    chain.tip,
                  ),
                )
              : (resolved[AutoMovieEngineBoneIndex[next]]?.worldPosition ??
                from.worldPosition);
          // Each phalanx stops at its own capsule's surface.
          const radius: number = chain.radii[i]!;
          const a: IAutoMovieVector3 = from.worldPosition;
          let first: number = -1;
          let nearest: number = Infinity;
          for (let c: number = 0; c < count; c++) {
            const box: IAutoMoviePhysicalShapeBounds.IResult | null = boxes[c]!;
            const bound: number =
              box === null ? -Infinity : segmentBoxBound(box, a, to) - radius;
            bounds[c] = bound;
            if (bound < nearest) {
              nearest = bound;
              first = c;
            }
          }
          if (first >= 0)
            least = Math.min(
              least,
              distances[first]!(chain.bones[i]!, a, to, radius),
            );
          for (let c: number = 0; c < count; c++)
            if (c !== first && bounds[c]! < least)
              least = Math.min(
                least,
                distances[c]!(chain.bones[i]!, a, to, radius),
              );
          if (pivot === undefined) pivot = from.worldPosition;
          far = Math.max(
            far,
            AutoMovieEngineVector3.distance(from.worldPosition, pivot),
            AutoMovieEngineVector3.distance(to, pivot),
          );
        }
        return { gap: least, reach: far };
      }
      function gap(k: number, angle: number): number {
        return read(k, angle).gap;
      }

      for (let k: number = 0; k < chain.bones.length; k++) {
        const bone: AutoMovieHumanoidBone = chain.bones[k]!;
        const current: IAutoMovieJointPose = joints[
          AutoMovieEngineBoneIndex[bone]
        ] ?? {
          bone,
          flexion: 0,
          abduction: 0,
          twist: 0,
        };
        const start: number = current.flexion ?? 0;
        // A bone without a declared range turns at most half a revolution, past
        // which a phalanx would fold back through its own parent.
        const limit: number = Math.min(
          start + 180,
          AutoMovieEngineKinematics.clampJointToSkeleton(
            { ...current, flexion: start + 180 },
            input.skeleton,
          ).flexion ?? start,
        );
        let angle: number = start;
        const started: ICurlReading = read(k, start);
        let open: number = started.gap;
        if (open > 0) {
          let lo: number = start;
          let hi: number | undefined;
          let closed: number = 0;
          // How far a degree of this joint moves its phalanges at most,
          // metres: the joint composes its flexion as one axis factor whose
          // rig angle is the clinical one less its neutral, so a degree turns
          // them about the joint by a degree's radians, and a chord is shorter
          // than its arc.
          const rate: number = (started.reach * Math.PI) / 180;
          // The last step read, and whether `lo` is a step after it.
          let last: number = start;
          let unread: boolean = false;
          for (
            let a: number = Math.min(limit, start + step);
            ;
            a = Math.min(limit, a + step)
          ) {
            // A joint already past its range steps back to it, so the turn
            // is the angle's change either way.
            if (Math.abs(a - last) * rate < open - CURL_CLEARED) {
              lo = a;
              unread = true;
              if (a >= limit) break;
              continue;
            }
            const here: number = gap(k, a);
            if (here <= 0) {
              hi = a;
              closed = here;
              break;
            }
            lo = a;
            open = here;
            last = a;
            unread = false;
            if (a >= limit) break;
          }
          if (hi !== undefined && unread) open = gap(k, lo);
          if (hi !== undefined) {
            // The bracket [lo, hi] holds a positive gap at lo and a
            // non-positive one at hi, and is closed to the width `HALVINGS`
            // bisections would leave. The gap is continuous in the angle, so
            // false position closes it in fewer readings and bisection
            // whatever width that leaves (`bracketedCrossing`); the scan's two
            // end readings are not read again.
            lo = AutoMovieEngineMath.bracketedCrossing({
              f: (a: number): number => gap(k, a),
              past: (here: number): boolean => here <= 0,
              low: lo,
              high: hi,
              known: { low: open, high: closed },
              tolerance: Math.max(
                (hi - lo) * 2 ** -CURL_HALVINGS,
                AutoMovieEngineRomTolerance,
              ),
            }).low;
          }
          angle = lo;
        }
        set({ ...current, bone, flexion: angle });
        flexion.push(angle);
      }
      const final: number = gap(
        0,
        joints[AutoMovieEngineBoneIndex[chain.bones[0]!]]!.flexion ?? 0,
      );
      reports.push({ bones: chain.bones, flexion, gap: final });
    }
    return { pose: pose(), chains: reports };
  }

  /**
   * How far a curled digit's angle may move with the limb that carries it,
   * degrees: a point the limb carries moves by no more than the limb's reach
   * times the joints' tolerance (`AutoMovieEngineRomTolerance`, in radians) when the limb's
   * chain is resolved to it, and a digit that closes on a contact follows the
   * hand by about as far at its tip, which at its lever (the length from the
   * joint to the digit's tip) turns it by this angle. A curl solves its own
   * contact far finer (a step bisected 30 times); this is the change a curled
   * digit shows when the limb's resolution moves the hand, not the curl's
   * precision.
   * @param reach The limb's reach, metres: its two segments' lengths.
   * @param lever The joint's lever, metres: its length to the digit's tip.
   * @returns Degrees.
   */
  export function curlChainContactResolution(
    reach: number,
    lever: number,
  ): number {
    return (AutoMovieEngineRomTolerance * reach) / lever;
  }

  /**
   * Solve the admitted two-bone chain toward its target point.
   */
  export function twoBoneChainArticulation(
    props: IAutoMovieTwoBoneChainArticulation.IProps,
  ): IAutoMovieTwoBoneArticulation | null {
    const source: ITwoBoneSource | null = readTwoBoneSource(props);
    if (source === null) return null;
    const target: ITwoBoneTarget | null = readTwoBoneTarget(source, props);
    return target === null
      ? null
      : articulateTwoBones(source, target, props.bendNormal);
  }

  /**
   * Prepare fixed lengths and rest directions at the first actual geometric
   * solve. The source frames/end must stay unchanged until caller release. Each
   * target prepares its own reach axis and law-of-cosines lift; a root target
   * returns null before scalar triangle admission, as in the direct entry.
   * Source frame inverses/local fore direction are lazy at their original
   * first-use sites and shared only after successful computation. All candidate
   * orientations and clinical decomposition remain actual.
   *
   * Preparation and each new target take constant arithmetic and fixed-size
   * records. A target's repeated solves omit only identical completed geometry;
   * every normal still runs the original plane, aim and quaternion formulas.
   * The caller owns one source reader for a chain operation and each target
   * reader for that target's search, releasing both on completion or failure.
   * No target history, candidate result, global cache or callback is retained.
   */
  export function prepareTwoBoneChainArticulation(
    props: Pick<
      IAutoMovieTwoBoneChainArticulation.IProps,
      "upper" | "lower" | "end"
    >,
  ): ITwoBonePrepared | null {
    const source: ITwoBoneSource | null = readTwoBoneSource(props);
    if (source === null) return null;
    return {
      target: (
        point: IAutoMovieVector3,
      ): AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget | null => {
        const target: ITwoBoneTarget | null = readTwoBoneTarget(source, {
          target: point,
        });
        return target === null
          ? null
          : {
              solve: (
                bendNormal?: IAutoMovieVector3,
              ): IAutoMovieTwoBoneArticulation =>
                articulateTwoBones(source, target, bendNormal, true),
            };
      },
    };
  }
}

/*
 * Refuse a shape whose dimensions cannot give a distance.
 */
function validateCurlChain(shape: IAutoMoviePhysicalShape): void {
  let ok: boolean;
  if (shape.kind === "sphere") ok = shape.radius > 0;
  else if (shape.kind === "capsule")
    ok = shape.radius > 0 && shape.halfLength >= 0;
  else if (shape.kind === "box")
    ok =
      shape.halfExtents.x > 0 &&
      shape.halfExtents.y > 0 &&
      shape.halfExtents.z > 0;
  else if (shape.kind === "hull")
    ok = AutoMovieEnginePhysics.physicalShapeHull(shape).faces.length >= 4;
  else {
    shape satisfies never;
    ok = false;
  }
  if (!ok)
    throw new Error(`A collider ${shape.id} has non-positive dimensions`);
}

/*
 * The bisections whose final bracket width a joint's contact search closes to
 * at the finest; the search stops sooner, at the joint's own resolution
 * (`AutoMovieEngineRomTolerance`, a hundredth of a degree), which moves a
 * digit's pad far less than its give. The positive side kept is clear of the
 * contact by at most that resolution.
 */
const CURL_HALVINGS: number = 30;

/*
 * The least gap, metres, a step skipped unread must keep by the bound: a
 * thousand times the distance readers' own location error (a nanometre of a
 * segment for a box, a billionth of a hull's extent for GJK) and rounding, so
 * a step the bound clears reads a positive gap.
 */
const CURL_CLEARED: number = 1e-6;

/*
 * World-down, the direction the default bend displaces the mid joint toward.
 */
const POLE: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * Bend-plane axis used when the reach axis is parallel to `POLE`.
 */
const POLE_FALLBACK: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Keep length degeneracy before rest directions or any target read, as in the
 * direct solve.
 */
function readTwoBoneSource(
  props: Pick<ITwoBoneProps, "upper" | "lower" | "end">,
): ITwoBoneSource | null {
  const root: IAutoMovieVector3 = props.upper.worldPosition;
  const mid: IAutoMovieVector3 = props.lower.worldPosition;

  const l1: number = AutoMovieEngineVector3.distance(mid, root);
  const l2: number = AutoMovieEngineVector3.distance(props.end, mid);
  if (l1 < 1e-6 || l2 < 1e-6) return null;
  const restUpperDir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(mid, root),
  );
  const restForeDir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(props.end, mid),
  );
  const lowerInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    props.lower.worldRotation,
  );
  const localFore: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    lowerInverse,
    restForeDir,
  );
  return {
    frames: props,
    root,
    l1,
    l2,
    restUpperDir,
    restForeDir,
    upperInverse: AutoMovieEngineQuaternion.inverse(props.upper.worldRotation),
    lowerInverse,
    localFore,
    aimUpper: aimRotationImplementation.prepare(restUpperDir),
    aimLower: aimRotationImplementation.prepare(localFore),
  };
}

/*
 * Keep root-distance degeneracy before the scalar solver's length/distance
 * validation.
 */
function readTwoBoneTarget(
  source: ITwoBoneSource,
  goal: Pick<ITwoBoneProps, "target">,
): ITwoBoneTarget | null {
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.target,
    source.root,
  );
  const dist: number = AutoMovieEngineVector3.length(reach);
  if (dist < 1e-6) return null;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reach);

  const lift: number = AutoMovieEngineKinematics.solveTwoBoneIK(
    source.l1,
    source.l2,
    dist,
  ).lift;
  return { goal, axis, lift };
}

/*
 * Compute one actual candidate using the same original expression grouping and
 * admission order.
 */
function articulateTwoBones(
  source: ITwoBoneSource,
  target: ITwoBoneTarget,
  bendNormal?: IAutoMovieVector3,
  shareAims: boolean = false,
): IAutoMovieTwoBoneArticulation {
  const axis: IAutoMovieVector3 = target.axis;

  // Bend plane: the caller's explicit normal when it has one, else normal ⟂
  // (reach axis, world-down pole). The upper segment lifts by `lift` off the
  // axis in this plane, displacing the mid joint toward the pole.
  let normal: IAutoMovieVector3 =
    bendNormal ?? AutoMovieEngineVector3.cross(axis, POLE);
  if (AutoMovieEngineVector3.length(normal) < 1e-6)
    normal = AutoMovieEngineVector3.cross(axis, POLE_FALLBACK);
  normal = AutoMovieEngineVector3.normalize(normal);

  const upperDir: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(normal, target.lift),
    axis,
  );
  const midJoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    source.root,
    AutoMovieEngineVector3.scale(upperDir, source.l1),
  );
  const foreDir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(target.goal.target, midJoint),
  );

  // Root joint: world delta taking the rest upper dir onto upperDir, lowered
  // into the bone-local articulation (restWorld⁻¹ · Δ · restWorld).
  const rsu: IAutoMovieQuaternion = source.frames.upper.worldRotation;
  const du: IAutoMovieQuaternion = shareAims
    ? source.aimUpper(upperDir)
    : aimRotationImplementation.run(source.restUpperDir, upperDir);
  const upper: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    source.upperInverse,
    AutoMovieEngineQuaternion.multiply(du, rsu),
  );

  // Mid joint: worldRot(L) = du · Rsl · articL, so the fore segment's local
  // axis (Rsl⁻¹ · restForeDir) must rotate onto (Rsl⁻¹ · du⁻¹ · foreDir).
  const rslInv: IAutoMovieQuaternion = source.lowerInverse;
  const localGoal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rslInv,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(du),
      foreDir,
    ),
  );
  const lower: IAutoMovieQuaternion = shareAims
    ? source.aimLower(localGoal)
    : aimRotationImplementation.run(source.localFore, localGoal);

  return { upper, lower };
}

/*
 * Direct source/target inputs in resolved world coordinates (the interface
 * contract).
 */
type ITwoBoneProps = IAutoMovieTwoBoneChainArticulation.IProps;

/*
 * One fixed source, with inverses first completed at their original evaluation
 * sites.
 */
interface ITwoBoneSource {
  /*
   * Original frame owner, retaining each late world-rotation read at its
   * original site.
   */
  frames: Pick<ITwoBoneProps, "upper" | "lower" | "end">;

  /*
   * Source root point in world metres.
   */
  root: IAutoMovieVector3;

  /*
   * Actual root-to-mid segment length.
   */
  l1: number;

  /*
   * Actual mid-to-end segment length.
   */
  l2: number;

  /*
   * Original normalized upper-segment direction.
   */
  restUpperDir: IAutoMovieVector3;

  /*
   * Original normalized fore-segment direction.
   */
  restForeDir: IAutoMovieVector3;

  /*
   * Exact inverse of the source upper world rotation.
   */
  upperInverse: IAutoMovieQuaternion;

  /*
   * Exact inverse of the source lower world rotation.
   */
  lowerInverse: IAutoMovieQuaternion;

  /*
   * Fixed fore direction lowered through that same inverse.
   */
  localFore: IAutoMovieVector3;

  /*
   * Actual aim from the unchanged source upper direction.
   */
  aimUpper: (to: IAutoMovieVector3) => IAutoMovieQuaternion;

  /*
   * Actual aim from the unchanged lowered fore direction.
   */
  aimLower: (to: IAutoMovieVector3) => IAutoMovieQuaternion;
}

/*
 * One fixed target's triangle data, before selecting any bend normal.
 */
interface ITwoBoneTarget {
  /*
   * Original point owner, retaining the second target read at the candidate's
   * fore-direction stage.
   */
  goal: Pick<ITwoBoneProps, "target">;

  /*
   * Original normalized source-root-to-target direction.
   */
  axis: IAutoMovieVector3;

  /*
   * Original solveTwoBoneIK lift, degrees.
   */
  lift: number;
}

/*
 * One trial reading of a curled chain from one of its joints onward, metres.
 */
interface ICurlReading {
  /*
   * The least gap between those phalanges and the colliders.
   */
  gap: number;

  /*
   * The farthest of their points from the joint.
   */
  reach: number;
}
