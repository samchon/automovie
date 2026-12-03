import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import { physicalShapeBoundsImplementation } from "./internal/physicalShapeBoundsImplementation";
import { preparePhysicalSupportFootprint } from "./internal/preparePhysicalSupportFootprint";

/** The swing reference's rates near lift-off. */
export namespace AutoMovieEnginePhysicalSwingReference {
  /**
   * A swinging limb's references near its lift-off: each of its chain's joints
   * drawn by a share from the relative rotation it actually stands at toward
   * the one fit to the swing's path, and the chain recomposed outward from its
   * parent's reference, so at share zero every joint's reference is its actual
   * angle and the swing's references are continuous at lift. A swing task's
   * reference starts at the foot's present placement when its contact is
   * removed (TSID, `remove_contact`), and a contact change is ramped rather
   * than switched (Kim, Jorgensen and Sentis 2018).
   *
   * @param joints The chain's joints, proximal first.
   * @returns The reader of the chain's reference poses, world, in the joints'
   *   order, from the reference pose of the first joint's parent, the chain's
   *   and that parent's actual poses and fitted poses, world, and the share in
   *   [0, 1].
   */
  export function prepareCompute(
    joints: readonly IAutoMoviePhysicalJoint[],
  ): (
    moment: AutoMovieEnginePhysicalSwingReference.IInput,
  ) => IAutoMovieRigidTransform[] {
    const children: Record<string, number | undefined> = Object.create(null);
    const links: IComputeLink[] = joints.map(
      (joint: IAutoMoviePhysicalJoint, index: number): IComputeLink => {
        const parent: number = children[joint.parent] ?? -1;
        children[joint.child] = index;
        return {
          parent,
          relative:
            AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation(joint),
          parentFrame: joint.parentFrame,
          childPosition: joint.childFrame.position,
          childInverse: AutoMovieEngineQuaternion.inverse(
            joint.childFrame.rotation,
          ),
        };
      },
    );
    return (
      moment: AutoMovieEnginePhysicalSwingReference.IInput,
    ): IAutoMovieRigidTransform[] => {
      const share: number = Math.max(0, Math.min(1, moment.share));
      const out: IAutoMovieRigidTransform[] = [];
      for (const link of links) {
        const parent: IAutoMovieRigidTransform = out[link.parent] ?? moment.base;
        const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
          link.relative(moment.actual),
          link.relative(moment.fit),
        )(share);
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.multiply(
                  parent.rotation,
                  link.parentFrame.rotation,
                ),
                turn,
              ),
              link.childInverse,
            ),
          );
        const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          parent.position,
          AutoMovieEngineQuaternion.rotateVector(
            parent.rotation,
            link.parentFrame.position,
          ),
        );
        out.push({
          position: AutoMovieEngineVector3.subtract(
            pivot,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              link.childPosition,
            ),
          ),
          rotation,
        });
      }
      return out;
    };
  }

  /** A swing chain's actual and fitted poses and the share between them. */
  export interface IInput {
    /** The reference pose of the first joint's parent, world. */
    base: IAutoMovieRigidTransform;

    /** The chain's and its parent's actual poses by segment, world. */
    actual: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** The chain's and its parent's fitted poses by segment, world. */
    fit: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** The share of the fitted poses, in [0, 1]. */
    share: number;
  }

  /**
   * A lifted swing joint's reference rate: drawn from the joint's actual rate
   * toward the path's over `AutoMovieEnginePhysicalStanceBalance.FADE` after
   * lift-off, as its angle is, so the swing starts from the leg's present
   * state, position and velocity (Khadiv et al. 2017,
   * Section III-B: the swing planned from the foot's present state; TSID
   * `remove_contact`).
   *
   * @param input The joint's actual and path rates, radians per second in one
   *   frame, and the seconds since lift-off.
   * @returns The reference rate, radians per second, in that frame.
   */
  export function rate(input: IRateInput): IAutoMovieVector3 {
    const share: number = Math.max(
      0,
      Math.min(1, input.time / AutoMovieEnginePhysicalStanceBalance.FADE),
    );
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(input.actual, 1 - share),
      AutoMovieEngineVector3.scale(input.path, share),
    );
  }

  /**
   * A lifted swing chain fitted to a full foot pose, its endpoint at the goal
   * and its foot at the planned attitude, as the swing-foot task of whole-body
   * controllers is a pose (TSID `ex_4_walking`, an SE(3) swing task), the
   * height and the orientation specified apart (Pratt et al., M2V2, Section
   * VII-D1), by the analytical inverse kinematics of a leg (Kajita et al.,
   * Introduction to Humanoid Robotics, Section 2.5): the planned foot pose
   * places the ankle's centre; the joints above the ankle reach that point, the
   * knee's angle following from the hip-to-ankle distance alone, unique, the
   * hip's swivel continuing from the seed; and the ankle
   * takes the foot's remaining rotation relative to the shank, admitted to its
   * axes and limits, the turn it cannot take carried by the hip above it. The
   * chain starts from the seed's joint angles on the base's present pose;
   * contact carriers below the foot, a Human's toes, are held at their authored
   * angles to it.
   *
   * @param fixed The profile; the chain, first joint's child to the foot; the
   *   foot's local endpoint, metres; the iteration budget and the metre
   *   tolerance.
   * @returns The reader of the fitted poses of the chain and of the carriers
   *   below it, world, and the residual, metres, from the pose of the chain's
   *   parent, world; the seed poses whose joint angles start the fit; the
   *   authored poses whose joint angles hold the carriers below the foot; the
   *   endpoint goal, world metres; and the planned foot rotation, world.
   */
  export function preparePose(
    fixed: Pick<
      IPoseInput,
      "profile" | "chain" | "localPoint" | "iterations" | "tolerance"
    >,
  ): (
    moment: Omit<
      IPoseInput,
      "profile" | "chain" | "localPoint" | "iterations" | "tolerance"
    >,
  ) => IPoseResult {
    const { profile, chain, localPoint, iterations, tolerance } = fixed;
    const root: string = chain[0]!;
    const foot: string = chain[chain.length - 1]!;
    const first: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
      (joint) => joint.child === root,
    );
    const children: Map<string, IAutoMoviePhysicalJoint[]> = new Map();
    for (const joint of profile.joints) {
      const next: IAutoMoviePhysicalJoint[] | undefined = children.get(
        joint.parent,
      );
      if (next === undefined) children.set(joint.parent, [joint]);
      else next.push(joint);
    }
    const joints: IAutoMoviePhysicalJoint[] = [];
    const seen: Set<string> = new Set([root]);
    if (first !== undefined) joints.push(first);
    // Composition needs the parent pose even when joints are declared out of order.
    const subtree: string[] = [root];
    for (const parent of subtree)
      for (const joint of children.get(parent) ?? []) {
        if (seen.has(joint.child)) continue;
        seen.add(joint.child);
        joints.push(joint);
        subtree.push(joint.child);
      }
    const ankle: IAutoMoviePhysicalJoint | undefined = joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean => joint.child === foot,
    );
    // A chain the profile's joints do not carry is refused when it is fitted.
    if (first === undefined || ankle === undefined)
      return (): IPoseResult => {
      throw new TypeError(
        `Cannot read properties of undefined (reading '${first === undefined ? "parent" : "childFrame"}')`,
      );
    };
    const { parent } = first;
    const chainBones: ReadonlySet<string> = new Set(chain);
    const composeChain: ICompose = prepareCompose(
      joints.filter((joint: IAutoMoviePhysicalJoint): boolean =>
        chainBones.has(joint.child),
      ),
    );
    const composeBelow: ICompose = prepareCompose(
      joints.filter(
        (joint: IAutoMoviePhysicalJoint): boolean =>
          !chainBones.has(joint.child),
      ),
    );
    const ankleOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      AutoMovieEnginePhysics.preparePhysicalSupportPoint(
        ankle.parentFrame.position,
      );
    const hipOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      AutoMovieEnginePhysics.preparePhysicalSupportPoint(
        first.parentFrame.position,
      );
    const tipOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
      AutoMovieEnginePhysics.preparePhysicalSupportPoint(localPoint);
    const project: (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion =
      AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(ankle);
    const ankleInverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(ankle.childFrame.rotation);
    const lacks: ("x" | "y" | "z")[] = (["x", "y", "z"] as const).filter(
      (axis: "x" | "y" | "z"): boolean =>
        !ankle.axes.some((entry): boolean => entry.axis === axis),
    );
    const lacked: "x" | "y" | "z" | undefined =
      lacks.length === 1 ? lacks[0] : undefined;
    const above: string[] = chain.slice(0, -1);
    let solve: ReturnType<
      typeof AutoMovieEnginePhysics.prepareSolvePhysicalArticulationTargets
    >;
    try {
      solve = AutoMovieEnginePhysics.prepareSolvePhysicalArticulationTargets({
        profile,
        bones: above,
      });
    } catch (error) {
      // Report an invalid forest after the pose's earlier reads, as before.
      solve = () => {
        throw error;
      };
    }
    const endpoint: IAutoMovieVector3 = localPoint ?? { x: 0, y: 0, z: 0 };
    return (
      moment: Omit<
        IPoseInput,
        "profile" | "chain" | "localPoint" | "iterations" | "tolerance"
      >,
    ): IPoseResult => {
    // Each joint's world pose from its parent's and a relative rotation: the
    // seed's on the chain, the authored one below the foot.
      const start: Record<string, IAutoMovieRigidTransform> = composeBelow(
        composeChain({ ...moment.seed, [parent]: moment.base }, moment.seed),
        moment.authored,
      );
    // The ankle's centre at the planned foot pose, the foot's endpoint on the
    // goal.
      const footAt: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        moment.goal,
        AutoMovieEngineQuaternion.rotateVector(moment.rotation, endpoint),
      );
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        footAt,
        AutoMovieEngineQuaternion.rotateVector(
          moment.rotation,
          ankle.childFrame.position,
        ),
      );
    // The joints above the ankle bring the shank's ankle anchor to it.
      const solved: IAutoMovieSolvePhysicalArticulationTargets.IResult = solve({
      targets: start,
      measure: (poses): number[] => {
        const anchor: IAutoMovieVector3 = ankleOf(poses[ankle.parent]!);
        return [anchor.x - centre.x, anchor.y - centre.y, anchor.z - centre.z];
      },
      iterations,
      tolerance,
    });
      let out: Record<string, IAutoMovieRigidTransform> = {
        ...solved.targets,
      };
    // The leg's swivel about the hip-to-ankle line leaves the ankle's centre
    // where it is and turns the shank about it: the hip's orientation follows
    // from the foot's (Kajita et al., Section 2.5), so the swivel is the one,
    // nearest the seed's, at which the foot's rotation relative to the shank
    // has no part about an axis the ankle lacks.
      const hip: IAutoMovieVector3 = hipOf(out[parent] ?? moment.base);
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        centre,
        hip,
      );
      const planned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        moment.rotation,
        ankle.childFrame.rotation,
      );
      function wanted(
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): IAutoMovieQuaternion {
        return AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              poses[ankle!.parent]!.rotation,
              ankle!.parentFrame.rotation,
            ),
          ),
          planned,
        );
      }
      if (lacked !== undefined && AutoMovieEngineVector3.length(line) > 1e-9) {
        const reached: Readonly<Record<string, IAutoMovieRigidTransform>> = out;
        const turnOf: (angleDeg: number) => IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.normalize(line),
        );
        function swivel(
        angle: number,
      ): Record<string, IAutoMovieRigidTransform> {
          const turn: IAutoMovieQuaternion = turnOf((angle * 180) / Math.PI);
          const poses: Record<string, IAutoMovieRigidTransform> = {
            ...reached,
          };
          for (const bone of above)
          poses[bone] = {
            position: AutoMovieEngineVector3.add(
              hip,
              AutoMovieEngineQuaternion.rotateVector(
                turn,
                AutoMovieEngineVector3.subtract(reached[bone]!.position, hip),
              ),
            ),
            rotation: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(turn, reached[bone]!.rotation),
            ),
          };
          return poses;
        }
        function missing(angle: number): number {
          const q: IAutoMovieQuaternion = wanted(swivel(angle));
          const sign: number = q.w < 0 ? -1 : 1;
          return sign * q[lacked!];
        }
      // The secant method from the seed's swivel, zero.
        let a: number = 0;
        let b: number = 0.05;
        const seedError: number = missing(a);
        let fa: number = seedError;
        let fb: number = missing(b);
        for (let i: number = 0; i < 12 && Math.abs(fb) > 1e-12; i++) {
          if (Math.abs(fb - fa) <= 1e-15) break;
          const next: number = b - (fb * (b - a)) / (fb - fa);
          [a, fa] = [b, fb];
          b = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, next));
          fb = missing(b);
        }
        if (Math.abs(fb) < Math.abs(seedError)) out = swivel(b);
      }
    // The ankle takes the planned foot's rotation relative to the shank,
    // admitted to its axes and limits; the foot hangs from the anchor.
      const shank: IAutoMovieRigidTransform = out[ankle.parent]!;
      const socket: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        shank.rotation,
        ankle.parentFrame.rotation,
      );
      const relative: IAutoMovieQuaternion = project(wanted(out));
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(socket, relative),
          ankleInverse,
        ),
      );
      const standing: IAutoMovieRigidTransform = {
        position: AutoMovieEngineVector3.subtract(
          ankleOf(shank),
          AutoMovieEngineQuaternion.rotateVector(
            turned,
            ankle.childFrame.position,
          ),
        ),
        rotation: turned,
      };
      out = composeBelow({ ...out, [foot]: standing }, moment.authored);
      const result: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
        subtree.filter((bone) => Object.hasOwn(out, bone)).map((bone) => [
          bone,
          out[bone]!,
        ]),
      );
      const reached: IAutoMovieVector3 = tipOf(out[foot]!);
      return {
        targets: result,
        residual: Math.hypot(
          reached.x - moment.goal.x,
          reached.y - moment.goal.y,
          reached.z - moment.goal.z,
        ),
      };
    };
  }

  /**
   * How much further a swinging limb's lowest contact point hangs below its
   * endpoint at its planned attitude than when planted, metres, never negative:
   * the clearance a planned toe or heel would take, which the endpoint's goal
   * is raised by. The attitude is the plan's, not the foot's own, since a
   * swing's height and its foot's orientation are specified apart (Pratt et
   * al., M2V2, Section VII-D1): a foot pitched off its plan would otherwise
   * raise its own goal and chase it. A level swing foot,
   * planned at its planted attitude, hangs nothing.
   *
   * @param fixed The profile and the limb's contact carriers.
   * @returns The reader of the hang, metres, from the carriers' planned and
   *   planted world poses and the limb's endpoint at each, world metres.
   */
  export function prepareHang(
    fixed: Pick<IHangInput, "profile" | "carriers">,
  ): (moment: Omit<IHangInput, "profile" | "carriers">) => number {
    // Each carrier's shapes' lowest points; none for one that is no segment.
    const carriers: ((pose: IAutoMovieRigidTransform) => number)[][] =
      fixed.carriers.map(
        (
          carrier: string,
        ): ((pose: IAutoMovieRigidTransform) => number)[] => {
          const segment: IAutoMoviePhysicalSegment | undefined =
            fixed.profile.segments.find(
              (candidate: IAutoMoviePhysicalSegment): boolean =>
                candidate.bone === carrier,
            );
          return segment
            ? preparePhysicalSupportFootprint
                .colliders(segment)
                .map(
                  (shape): ((pose: IAutoMovieRigidTransform) => number) =>
                    physicalShapeBoundsImplementation.preparePhysicalShapeBoundsLowest(
                      shape,
                    ),
                )
            : [];
        },
      );
    function below(
      pose: (place: number) => IAutoMovieRigidTransform | undefined,
      endpoint: IAutoMovieVector3,
    ): number {
      let lowest: number = Infinity;
      for (const [place, shapes] of carriers.entries()) {
        const at: IAutoMovieRigidTransform | undefined = pose(place);
        if (!at) continue;
        for (const lowestOf of shapes) lowest = Math.min(lowest, lowestOf(at));
      }
      return lowest === Infinity ? 0 : endpoint.y - lowest;
    }
    return (moment: Omit<IHangInput, "profile" | "carriers">): number =>
      Math.max(
        0,
        below(moment.planned, moment.endpoint) -
          below(moment.planted, moment.rest),
      );
  }

  /** The `input` argument of `rate`. */
  export interface IRateInput {
    /** The joint's actual rate, radians per second. */
    actual: IAutoMovieVector3;

    /** The path's rate, radians per second, in the frame of `actual`. */
    path: IAutoMovieVector3;

    /** The seconds since lift-off. */
    time: number;
  }

  /** The inputs of `preparePose` and its reader. */
  export interface IPoseInput {
    /** The body's physical profile. */
    profile: IAutoMoviePhysicalProfile;

    /** The chain's bones, the first joint's child to the foot. */
    chain: readonly string[];

    /** The pose of the chain's parent, world. */
    base: IAutoMovieRigidTransform;

    /** The seed poses by bone, whose joint angles start the fit. */
    seed: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /**
     * The authored poses by bone, whose joint angles hold the carriers below
     * the foot.
     */
    authored: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** The endpoint goal, world metres. */
    goal: IAutoMovieVector3;

    /** The foot's local endpoint, metres; the foot's origin when omitted. */
    localPoint?: IAutoMovieVector3;

    /** The planned foot rotation, world. */
    rotation: IAutoMovieQuaternion;

    /** The iteration budget. */
    iterations: number;

    /** The residual tolerance, metres. */
    tolerance: number;
  }

  /** The result of `preparePose`'s reader. */
  export interface IPoseResult {
    /** The fitted poses of the chain and of the carriers below it, world. */
    targets: Record<string, IAutoMovieRigidTransform>;

    /** The endpoint's remaining distance from the goal, metres. */
    residual: number;
  }

  /** The inputs of `prepareHang` and its reader. */
  export interface IHangInput {
    /** The body's segments and joints. */
    profile: Pick<IAutoMoviePhysicalProfile, "segments" | "joints">;

    /** The limb's contact carriers. */
    carriers: readonly string[];

    /** A carrier's planned world pose by its place, if it has one. */
    planned: (place: number) => IAutoMovieRigidTransform | undefined;

    /** The limb's endpoint at the planned poses, world metres. */
    endpoint: IAutoMovieVector3;

    /** A carrier's planted world pose by its place, if it has one. */
    planted: (place: number) => IAutoMovieRigidTransform | undefined;

    /** The limb's endpoint at the planted poses, world metres. */
    rest: IAutoMovieVector3;
  }

  /*
   * One joint of a prepared chain: its parent joint's place in the chain, -1 for
   * the chain's parent, its relative rotation's reader and its frames.
   */
  interface IComputeLink {
    parent: number;
    relative: (
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ) => IAutoMovieQuaternion;
    parentFrame: IAutoMovieRigidTransform;
    childPosition: IAutoMovieVector3;
    childInverse: IAutoMovieQuaternion;
  }

  /*
   * The poses with every joint's child composed from its parent's pose by its
   * relative rotation in the source.
   */
  type ICompose = (
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    source: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => Record<string, IAutoMovieRigidTransform>;

  /*
   * Prepare the composing of joints outward from their parents' poses.
   * Parameter joints: The joints, parents first.
   * Returns: The composing. A joint missing a pose is left as it stands.
   */
  function prepareCompose(joints: readonly IAutoMoviePhysicalJoint[]): ICompose {
    const links: IComposeLink[] = joints.map(
      (joint: IAutoMoviePhysicalJoint): IComposeLink => ({
        parent: joint.parent,
        child: joint.child,
        compute: AutoMovieEnginePhysicalSwingReference.prepareCompute([joint]),
      }),
    );
    return (
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
      source: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): Record<string, IAutoMovieRigidTransform> => {
      const out: Record<string, IAutoMovieRigidTransform> = { ...poses };
      for (const { parent, child, compute } of links) {
        const above: IAutoMovieRigidTransform | undefined = out[parent];
        if (!above || !source[parent] || !source[child]) continue;
        out[child] = compute({
          base: above,
          actual: source,
          fit: source,
          share: 0,
        })[0]!;
      }
      return out;
    };
  }

  interface IComposeLink {
    parent: string;
    child: string;
    compute: (moment: IInput) => IAutoMovieRigidTransform[];
  }
}
