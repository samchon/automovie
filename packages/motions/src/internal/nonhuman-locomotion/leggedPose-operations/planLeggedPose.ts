import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionChain,
  AutoMovieCoreMotionGroundFit,
  AutoMovieCoreMotionKeyCurve,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreMotionSecondary,
  AutoMovieCoreMotionStride,
  AutoMovieCoreMotionVehicle,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRig,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieGaitTable,
  IAutoMovieJointLimitRotation,
  IAutoMovieLinkBody,
  IAutoMovieMotionChain,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionPose,
  IAutoMovieMotionStride,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_PATH_FINEST } from "../../action-preparation/HUMAN_PATH_FINEST";
import { RADIANS } from "../../angle-units/RADIANS";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { ILeggedRefusal } from "../ILeggedRefusal";
import type { LeggedCarriage } from "../LeggedCarriage";
import { type ILeggedArticulationKey } from "../leggedArticulation-operations/ILeggedArticulationKey";
import { type LeggedArticulationGuide } from "../leggedArticulation-operations/LeggedArticulationGuide";
import { STRAIGHT } from "../leggedArticulation-operations/STRAIGHT";
import { prepareAdvance } from "../leggedArticulation-operations/prepareAdvance";
import { prepareLeggedArticulation } from "../leggedArticulation-operations/prepareLeggedArticulation";
import { prepareLeggedArticulationClosure } from "../leggedArticulation-operations/prepareLeggedArticulationClosure";
import { between } from "../leggedArticulation-operations/prepareLeggedArticulationClosure-operations/between";
import { prepareLeggedArticulationProjection } from "../leggedArticulation-operations/prepareLeggedArticulationProjection";
import { prepareLeggedReachAdjustment } from "../leggedArticulation-operations/prepareLeggedReachAdjustment";
import { prepareLeggedTwoBoneDynamic } from "../leggedArticulation-operations/prepareLeggedTwoBoneDynamic";
import { readLeggedArticulationSide } from "../leggedArticulation-operations/readLeggedArticulationSide";
import type { ILeggedFittedArticulationGoal } from "../leggedFittedArticulation-operations/ILeggedFittedArticulationGoal";
import { readLeggedAttitudeDegrees } from "../leggedFittedArticulation-operations/readLeggedAttitudeDegrees";
import { leggedRange } from "../leggedRange";
import { type ILeggedSwingFoldBound } from "../leggedSwingFold-operations/ILeggedSwingFoldBound";
import { bindLeggedSwingFold } from "../leggedSwingFold-operations/bindLeggedSwingFold";
import { prepareLeggedFoldedSwing } from "../leggedSwingFold-operations/prepareLeggedFoldedSwing";
import { readLeggedTableGait } from "../leggedTable-operations/readLeggedTableGait";
import { readLeggedTableLead } from "../leggedTable-operations/readLeggedTableLead";
import { readLeggedTableRange } from "../leggedTable-operations/readLeggedTableRange";
import { wrapLeggedTablePhase } from "../leggedTable-operations/wrapLeggedTablePhase";
import { prepareLeggedFittedArticulation } from "../prepareLeggedFittedArticulation";
import { prepareLeggedGround } from "../prepareLeggedGround";
import { refuseLeggedPosture } from "../refuseLeggedPosture";
import type { ILeggedPoseArticulationKey } from "./ILeggedPoseArticulationKey";
import type { ILeggedPoseArticulationPlan } from "./ILeggedPoseArticulationPlan";
import type { ILeggedPoseCarried } from "./ILeggedPoseCarried";
import type { ILeggedPoseCarriedBody } from "./ILeggedPoseCarriedBody";
import type { ILeggedPoseExtension } from "./ILeggedPoseExtension";
import type { ILeggedPoseGait } from "./ILeggedPoseGait";
import type { ILeggedPoseGoal } from "./ILeggedPoseGoal";
import type { ILeggedPoseLimb } from "./ILeggedPoseLimb";
import type { ILeggedPosePass } from "./ILeggedPosePass";
import type { ILeggedPoseProps } from "./ILeggedPoseProps";
import type { ILeggedPoseSwingKey } from "./ILeggedPoseSwingKey";
import type { ILeggedPoseSwingKeys } from "./ILeggedPoseSwingKeys";
import type { ILeggedPoseTail } from "./ILeggedPoseTail";
import { LEGGED_POSE_SOFTEN } from "./LEGGED_POSE_SOFTEN";
import { LEGGED_POSE_SOLVER } from "./LEGGED_POSE_SOLVER";
import { LEGGED_POSE_SWING_KEYS } from "./LEGGED_POSE_SWING_KEYS";
import { LEGGED_POSE_TAIL_DAMPING } from "./LEGGED_POSE_TAIL_DAMPING";
import { prepareLeggedCeiling } from "./prepareLeggedCeiling";

/**
 * Plans an entity's pose along its footfall plan and trajectory.
 *
 * Refuses an entity the engine does not admit, a limb without an effector or
 * stance, and a foot path the leg cannot reach.
 */
export function planLeggedPose<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: ILeggedPoseProps<Gait, Effector, Link>,
  receive?: (carriage: LeggedCarriage<Link>) => void,
): IAutoMovieMotionEntityPlan<Link> | ILeggedRefusal {
  const { reading, footfalls, trajectory, entity, prepared, neck, ground } = props;
  function boneOf(
    link: Link,
  ): IAutoMovieArticulatedRig.IBone<Link> | undefined {
    return entity.rig.bones.find(
      (bone: IAutoMovieArticulatedRig.IBone<Link>): boolean =>
        bone.bone === link,
    );
  }
  if (neck !== undefined && boneOf(neck)?.joint.type !== "spherical")
    return refuseLeggedPosture(
      "neck",
      neck,
      "name a spherical neck link of the rig",
      "the rig has no such spherical joint",
    );
  const rest: IAutoMovieEntity.IPosed<Link, string> = prepared.pose({
    root: ORIGIN,
    links: {},
    travels: {},
  });
  const from: number = trajectory.knots[0]!;
  const opening: IAutoMovieMotionTrajectory.IState = trajectory.at(from);
  const ending: number = trajectory.knots[trajectory.knots.length - 1]!;
  const closing: IAutoMovieMotionTrajectory.IState = trajectory.at(ending);
  const moving: boolean = closing.speed > 0;
  // The plan runs until the last foot in the air lands after a trajectory that
  // stops; a trajectory that ends moving ends the plan with it, its feet in the
  // air swinging toward the landings past it (`leggedStances`).
  let last: number = ending;
  for (const stance of footfalls.stances) {
    if (!moving) last = Math.max(last, stance.start);
  }

  // The feet's carrier: the trajectory, run on past the end of a trajectory that
  // ends moving at its end velocity along its end heading, where a foot in
  // the air at the end is planted (Cheetah-Software c71c5a1,
  // ConvexMPCLocomotion.cpp, MIT, places a foothold by the body's velocity
  // over the remaining swing).
  function carrier(t: number): IAutoMovieTransform {
    if (t >= from && (!moving || t <= ending)) return trajectory.at(t).placement;
    const edge: IAutoMovieMotionTrajectory.IState = t < from
      ? opening
      : closing;
    const ahead: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      edge.placement.rotation,
      {
        x: 0,
        y: 0,
        z: (edge.reverse ? -1 : 1) * edge.speed * (t - (t < from ? from : ending)),
      },
    );
    return {
      ...edge.placement,
      translation: AutoMovieCoreVector3.add(edge.placement.translation, ahead),
    };
  }

  const limbs: ILeggedPoseLimb<Link>[] = [];
  const phaseTimes: Set<number> = new Set([from, last, ...trajectory.knots]);
  const travel: (((foot: IAutoMovieMotionStride.IFoot) => IAutoMovieVector3) | null)[] = [];
  let traverse: AutoMovieCoreMotionKeyCurve.IPrepared | undefined;
  // The entity checks decoded angles against inclusive bounds. Keep a
  // square-root-epsilon radian inside a stop so a quaternion round trip
  // cannot put a boundary value outside the rig. Preserve neutral and
  // immobile ranges exactly.
  const inset: number = Math.sqrt(Number.EPSILON) / RADIANS;
  function interior(range: IAutoMovieAngleRange | null): IAutoMovieAngleRange | null {
    if (range === null || range.max - range.min <= 2 * inset) return range;
    return {
      min: range.min <= 0 ? Math.min(0, range.min + inset) : range.min + inset,
      max: range.max >= 0 ? Math.max(0, range.max - inset) : range.max - inset,
    };
  }
  for (const limb of reading.table.limbs) {
    const effector: IAutoMovieEffector<Link> | undefined =
      entity.effectors.find(
        (candidate: IAutoMovieEffector<Link>): boolean =>
          candidate.id === limb.effector,
      );
    if (effector === undefined)
      return refuseLeggedPosture(
        "entity.effectors",
        limb.effector,
        "give the entity an effector of each limb's id",
        "the entity has no effector for this limb of the table",
      );
    const chain: IAutoMovieMotionChain.ILink[] = [];
    for (const link of effector.chain) {
      const bone: IAutoMovieArticulatedRig.IBone<Link> = boneOf(link)!;
      if (bone.joint.type !== "spherical")
        return refuseLeggedPosture(
          "entity.rig",
          link,
          "give each link of a limb's chain a spherical joint",
          `the ${limb.effector} chain's ${link} turns on a ${bone.joint.type} joint`,
        );
      const limit: IAutoMovieJointLimitRotation = bone.joint.limit;
      chain.push({
        link,
        rest: {
          position: bone.rest.translation,
          rotation: bone.rest.rotation,
        },
        axes: bone.joint.axes,
        limit: limit.type === "clinical"
          ? {
              type: "clinical",
              constraint: {
                ...limit.constraint,
                flexion: interior(limit.constraint.flexion),
                abduction: interior(limit.constraint.abduction),
                twist: interior(limit.constraint.twist),
              },
            }
          : limit,
      });
    }
    const parent: Link | null = boneOf(effector.chain[0]!)?.parent ?? null;
    if (parent === null)
      return refuseLeggedPosture(
        "entity.rig",
        effector.chain[0],
        "hang each limb's chain from a link of the body",
        `the ${limb.effector} chain has no parent link to hang from`,
      );
    const sole: IAutoMovieVector3 = rest.effectors[effector.id]!.position;
    const own: IAutoMovieMotionLegged.IStance<Effector>[] =
      footfalls.stances.filter(
        (stance: IAutoMovieMotionLegged.IStance<Effector>): boolean =>
          stance.effector === limb.effector,
      );
    const n: number = effector.chain.length;
    const length: number = chain.slice(1).reduce(
      (sum: number, link: IAutoMovieMotionChain.ILink): number =>
        sum + AutoMovieCoreVector3.length(link.rest.position),
      0,
    );
    const reach: number = LEGGED_POSE_SOFTEN * length;
    const range: IAutoMovieMotionStride.IRange | undefined = leggedRange({
      joint: rest.links[effector.chain[0]!].position,
      tip: rest.links[effector.chain[n - 1]!].position,
      sole,
      reach,
    });
    // A leading shoulder blade moves the upper pair's origin. Keep the
    // resting offset where it already lies between those two origins.
    let mount: number = range?.nominal.z ?? sole.z;
    if (range && n === 5) {
      const offset: number = rest.links[effector.chain[1]!].position.z -
        rest.links[effector.chain[0]!].position.z;
      mount += Math.min(Math.max(0, offset), Math.max(Math.min(0, offset), sole.z - mount));
    }
    const windows: IAutoMovieMotionStride.IWindow[] = own.map(
      ({ start, end }) => ({ start, end }),
    );
    // A moving cut can start during a swing. Restore the preceding
    // touchdown and lift on the opening stride's clock so the full
    // swing drives both the travel rate and its height. Keep published
    // footfall events clipped to the requested film.
    const first: IAutoMovieMotionLegged.IStride<Gait, Effector> = footfalls.strides[0]!;
    if (opening.speed > 0 && own[0]?.stride === -1 && windows[0]!.end === from &&
        windows[1] !== undefined && first.end !== Infinity) {
      const period: number = first.end - first.start;
      const start: number = windows[1].start - period;
      const end: number = start + first.footfalls[limbs.length]!.duty * period;
      if (end < from) windows[0] = { start, end };
    }
    const placed: IAutoMovieMotionStride.IResult = AutoMovieCoreMotionStride.preparePlace({
      carrier,
      // For a stance longer than the standing reach interval the stride
      // kernel retains its mount. Center the fore-aft excursion there too:
      // a swept-back rest foot can otherwise pass beyond full extension
      // before its swing catches up with the carrier.
      mount: { x: sole.x, y: 0, z: mount },
      stances: windows,
      lift: 0,
      ...(ground === undefined ? {} : { ground }),
      ...(range === undefined ? {} : { range }),
      start: from,
      end: last,
    });
    if (!placed.success)
      return refuseLeggedPosture(
        "trajectory",
        limb.effector,
        "plan a trajectory the feet can be planted along",
        placed.errors[0]!.reason,
        null,
        placed.errors,
      );
    const stride = placed.value;
    // A minimum-jerk traverse spends most of the first and last eighths
    // near a plant. Over a long step, the moving body can carry the hip
    // past the leg's reach during this dwell. Blend to and from uniform
    // travel with cubic Hermite end segments over those phase intervals.
    const passes: (ILeggedPosePass | null)[] = stride.stances.map((
      stance: IAutoMovieMotionStride.IStance,
      i: number,
    ): ILeggedPosePass | null => {
      const next: IAutoMovieMotionStride.IStance | undefined = stride.stances[i + 1];
      phaseTimes.add(stance.start);
      phaseTimes.add(stance.end);
      if (next && next.start > stance.end)
        for (const ratio of LEGGED_POSE_SWING_KEYS)
          phaseTimes.add(stance.end + ratio * (next.start - stance.end));
      if (next === undefined || range === undefined) return null;
      const a: IAutoMovieVector3 = stance.position;
      const dx: number = next.position.x - a.x;
      const dz: number = next.position.z - a.z;
      const distance: number = Math.hypot(dx, dz);
      if (distance <= 2 * range.deviation.z) return null;
      // The hip and foot are farthest apart where the speeds match. The
      // first cubic's rate in its own phase v is 4v - 3v², mirrored at
      // touchdown. Account for these excursions in the body ceiling.
      const duration: number = next.start - stance.end;
      for (const t of [stance.end, next.start]) {
        if (t < from || t > last) continue;
        const ratio: number = trajectory.at(t).speed * duration / distance;
        if (ratio > 4 / 3) continue;
        const v: number = (2 - Math.sqrt(4 - 3 * ratio)) / 3;
        const delta: number = v * LEGGED_POSE_SWING_KEYS[0]! * duration;
        phaseTimes.add(t === stance.end ? t + delta : t - delta);
      }
      return { a, dx, dz };
    });
    const long: boolean = passes.some(Boolean);
    if (long && traverse === undefined) {
      const ramp: number = LEGGED_POSE_SWING_KEYS[0]!;
      const prepared: ReturnType<typeof AutoMovieCoreMotionKeyCurve.prepare> = AutoMovieCoreMotionKeyCurve.prepare(
        [
          { type: "stop", time: 0, value: 0 },
          { type: "velocity", time: ramp, value: ramp, velocity: 1 },
          { type: "velocity", time: 1 - ramp, value: 1 - ramp, velocity: 1 },
          { type: "stop", time: 1, value: 1 },
        ],
        { peak: false },
      );
      if (!prepared.success)
        return refuseLeggedPosture("entity.effectors", effector.id,
          "Give a monotone swing traversal.", prepared.errors[0]!.reason);
      traverse = prepared.value;
    }
    travel.push(long ? (foot): IAutoMovieVector3 => {
      const pass: ILeggedPosePass | null | undefined = passes[foot.stance];
      if (!pass) return foot.position;
      const phase: number = traverse!.at(foot.swing);
      return {
        x: pass.a.x + pass.dx * phase,
        y: foot.position.y,
        z: pass.a.z + pass.dz * phase,
      };
    } : null);
    let orientation: ILeggedPoseLimb<Link>["orientation"];
    try {
      orientation = prepareLeggedGround(
        ground,
        stride.stances,
        rest.links[effector.link].rotation,
        effector.contact.rotation,
      );
    } catch (error) {
      return refuseLeggedPosture(
        "ground.normal",
        limb.effector,
        "give finite upward normals at the hoof's plants",
        error instanceof Error ? error.message : String(error),
      );
    }
    let fold: ILeggedSwingFoldBound | null = null;
    if (effector.swingFold !== undefined) {
      fold = bindLeggedSwingFold(chain, effector.swingFold);
      if (
        fold === null ||
        effector.chain.some((link: Link): boolean => {
          const joint = boneOf(link)!.joint;
          return (
            joint.type === "spherical" && (joint.locked?.length ?? 0) > 0
          );
        })
      )
        return refuseLeggedPosture(
          "entity.effectors.swingFold",
          effector.id,
          "name a fold on such a chain, or leave it to the sole's path",
          "the fold needs the next-to-last link, with a flexion axis whose declared range holds the rest, of a chain of four or five unlocked spherical joints",
        );
    }
    // The two-link closure turns each link about all three axes, as an
    // unlocked spherical joint does whatever range it declares.
    const exact: boolean =
      chain.length >= 3 &&
      effector.chain.every((link: Link): boolean => {
        const joint = boneOf(link)!.joint;
        return joint.type === "spherical" && (joint.locked?.length ?? 0) === 0;
      });
    const advances: ReturnType<typeof prepareAdvance>[] =
      chain.map(({ rest }) => prepareAdvance(rest));
    limbs.push({
      length,
      reach,
      exact,
      // The rest bend also disambiguates the two branches of a three-link
      // leg with a locked axis. Its projected tip still needs verification.
      side: exact || chain.length === 3 ? readLeggedArticulationSide(chain, advances) : null,
      effector,
      pair: limb.pair,
      chain,
      advances,
      parent,
      point: effector.contact.position,
      reacher: AutoMovieCoreMotionChain.prepareReach({
        chain,
        point: effector.contact.position,
        solver: LEGGED_POSE_SOLVER,
      }),
      orientation,
      fold,
      sole: { x: sole.x, y: sole.y, z: sole.z },
      stride,
      strides: own.map(
        (stance: IAutoMovieMotionLegged.IStance<Effector>): number =>
          Math.max(0, stance.stride),
      ),
      // The fetlock's and the carpus's or hock's heights at rest: the
      // origins of the tip link and the one before it.
      fetlock: rest.links[effector.chain[n - 1]!].position.y,
      carpus:
        n >= 2
          ? rest.links[effector.chain[n - 2]!].position.y
          : rest.links[effector.chain[n - 1]!].position.y,
    });
  }
  // The links the limbs' chains drive; a link two chains share is listed
  // twice, which no membership read below tells from once.
  const limbLinks: readonly Link[] = limbs.flatMap(
    (limb: ILeggedPoseLimb<Link>): readonly Link[] => limb.effector.chain,
  );
  if (neck !== undefined && limbLinks.includes(neck))
    return refuseLeggedPosture(
      "neck",
      neck,
      "name a spherical link outside the limb chains",
      "the neck joint is already driven by a planted limb",
    );
  function sharesAncestor(
    link: Link,
    candidates: readonly Link[],
  ): boolean {
    for (
      let ancestor: Link | null = link;
      ancestor !== null;
      ancestor = boneOf(ancestor)!.parent
    )
      if (candidates.includes(ancestor)) return true;
    return false;
  }

  // The tail: the named link and the links that hang from it one after
  // another, each a segment from its joint to the next joint, the last to
  // its far end, twice its centre of mass out for a uniform rod. Each joint
  // swings at the pendulum frequency `sqrt(3 g / 2 L)` of the uniform rod it
  // carries, its own segment and every segment beyond it, so a one-link tail
  // swings as the whole rod and a chain curls toward its tip.
  let tailed: ILeggedPoseTail<Link> | null = null;
  if (props.tail !== undefined) {
    const bones: IAutoMovieArticulatedRig.IBone<Link>[] = [];
    const project: ((rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion)[] = [];
    let link: Link | null = props.tail;
    while (link !== null) {
      const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined =
        boneOf(link);
      if (
        bone?.joint.type !== "spherical" ||
        bone.parent === null ||
        (bone.joint.locked?.length ?? 0) > 0
      )
        return refuseLeggedPosture(
          "tail",
          props.tail,
          "name an unlocked spherical link that hangs from the body, with unlocked spherical links below it",
          `the rig has no unlocked spherical link ${link} hanging from another`,
        );
      bones.push(bone);
      project.push(
        AutoMovieCoreMotionChain.prepareProjectRotation(
          bone.joint.limit,
          bone.joint.axes,
        ),
      );
      const children: readonly IAutoMovieArticulatedRig.IBone<Link>[] =
        entity.rig.bones.filter(
          (child: IAutoMovieArticulatedRig.IBone<Link>): boolean =>
            child.parent === bone.bone,
        );
      if (children.length > 1)
        return refuseLeggedPosture(
          "tail",
          props.tail,
          "name a tail whose links hang one from another without a fork",
          `the tail link ${bone.bone} carries ${children.length} links`,
        );
      link = children[0]?.bone ?? null;
    }
    const selected: readonly Link[] = bones.map(
      (bone: IAutoMovieArticulatedRig.IBone<Link>): Link => bone.bone,
    );
    if (
      (neck !== undefined && selected.includes(neck)) ||
      sharesAncestor(props.tail, limbLinks) ||
      limbs.some((limb: ILeggedPoseLimb<Link>): boolean =>
        sharesAncestor(limb.parent, selected),
      )
    )
      return refuseLeggedPosture(
        "tail",
        props.tail,
        "name a separate spherical tail branch",
        "the tail also moves a planted limb, hangs from one, or is the neck",
      );
    const last: IAutoMovieArticulatedRig.IBone<Link> = bones[bones.length - 1]!;
    const centre: IAutoMovieVector3 | null =
      entity.bodies.find(
        (body: IAutoMovieLinkBody<Link>): boolean => body.link === last.bone,
      )?.body.centerOfMass ?? null;
    const end: IAutoMovieVector3 | null =
      centre === null ? null : AutoMovieCoreVector3.scale(centre, 2);
    if (end === null || AutoMovieCoreVector3.length(end) === 0)
      return refuseLeggedPosture(
        "tail",
        props.tail,
        `give the tail's last link ${last.bone} a body whose centre of mass lies along it`,
        "the tail's last link has no body centre away from its joint to measure its length by",
      );
    // Each segment's far end in its own link's frame: the next joint, or the
    // last link's far end.
    const reaches: readonly IAutoMovieVector3[] = bones.map(
      (_bone: IAutoMovieArticulatedRig.IBone<Link>, i: number): IAutoMovieVector3 =>
        i + 1 < bones.length ? bones[i + 1]!.rest.translation : end,
    );
    if (
      reaches.some(
        (reach: IAutoMovieVector3): boolean =>
          AutoMovieCoreVector3.length(reach) === 0,
      )
    )
      return refuseLeggedPosture(
        "tail",
        props.tail,
        "put each tail link's joint away from the next",
        "a tail link's joint lies on the next, a segment of no length",
      );
    const rests: IAutoMovieQuaternion[] = [];
    const tips: IAutoMovieVector3[] = [];
    let joint: IAutoMovieVector3 = bones[0]!.rest.translation;
    let turn: IAutoMovieQuaternion = bones[0]!.rest.rotation;
    let rested: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
    bones.forEach(
      (bone: IAutoMovieArticulatedRig.IBone<Link>, i: number): void => {
        if (i !== 0) {
          turn = AutoMovieCoreQuaternion.multiply(turn, bone.rest.rotation);
          rested = AutoMovieCoreQuaternion.multiply(
            rested,
            bone.rest.rotation,
          );
        }
        rests.push(rested);
        joint = AutoMovieCoreVector3.add(
          joint,
          AutoMovieCoreQuaternion.rotateVector(turn, reaches[i]!),
        );
        tips.push(joint);
      },
    );
    // The rod each joint carries, from it to the tail's far end.
    const carries: number[] = new Array<number>(bones.length);
    for (let i = bones.length - 1, beyond = 0; i >= 0; --i) {
      beyond += AutoMovieCoreVector3.length(reaches[i]!);
      carries[i] = beyond;
    }
    tailed = {
      links: selected,
      parent: bones[0]!.parent!,
      root: bones[0]!.rest.translation,
      rests,
      tips,
      project,
      frequencies: carries.map(
        (length: number): number =>
          Math.sqrt((3 * AutoMovieCoreGravity.STANDARD) / (2 * length)) /
          (2 * Math.PI),
      ),
    };
  }
  const tail: ILeggedPoseTail<Link> | null = tailed;
  // The nod's axis, the model's lateral axis in the neck link's own frame.
  const nodAxis: IAutoMovieVector3 | null =
    neck === undefined
      ? null
      : AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(rest.links[neck].rotation),
          { x: 1, y: 0, z: 0 },
        );
  const nodded: ReturnType<
    typeof AutoMovieCoreQuaternion.prepareAxisAngle
  > | null =
    nodAxis === null ? null : AutoMovieCoreQuaternion.prepareAxisAngle(nodAxis);
  // Into a turn the body rolls about its long axis on the ground toward the
  // inside, by the steady-turn balance of its speed and curvature.
  const leaned: {
    angle: ReturnType<typeof AutoMovieCoreMotionVehicle.prepareLean>;
    roll: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle>;
  } | null = props.lean
    ? {
        angle: AutoMovieCoreMotionVehicle.prepareLean(undefined),
        roll: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 }),
      }
    : null;
  // Fit support elevations at the feet's actual plants. A rigid sample
  // under the advancing mount can cross a step in the middle of stance.
  // A transverse pair at each plant separates cross-slope from staggered
  // touchdown heights. Between plants both heights follow the same swing.
  const across: number[][] | undefined = ground === undefined
    ? undefined
    : limbs.map(({ sole, stride }) =>
        stride.stances.map(({ position, heading }): number => {
          const width: number = 2 * sole.x;
          return width === 0
            ? position.y
            : ground.height(
                position.x - width * Math.cos(heading * RADIANS),
                position.z + width * Math.sin(heading * RADIANS),
              );
        }),
      );
  let unevenGround: boolean = false;
  if (ground !== undefined) {
    if (ground.normal !== undefined || ground.sample !== undefined) {
      unevenGround = true;
    } else {
      let refY: number | undefined;
      for (let k: number = 0; k < limbs.length && !unevenGround; ++k) {
        const stances = limbs[k]!.stride.stances;
        const row = across![k]!;
        for (let i: number = 0; i < stances.length; ++i) {
          const y: number = stances[i]!.position.y;
          const acrossY: number = row[i]!;
          if (refY === undefined) refY = y;
          if (y !== refY || acrossY !== refY) {
            unevenGround = true;
            break;
          }
        }
      }
    }
  }
  const fitted: ReturnType<
    typeof AutoMovieCoreMotionGroundFit.preparePlacement
  > | null =
    ground === undefined
      ? null
      : AutoMovieCoreMotionGroundFit.preparePlacement({
          contacts: limbs.flatMap(({ sole }) => [sole, { ...sole, x: -sole.x }]),
        });
  const { share: jerk }: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const base: IAutoMovieQuaternion[][] = limbs.map(
    (limb: ILeggedPoseLimb<Link>): IAutoMovieQuaternion[] =>
      limb.chain.map((): IAutoMovieQuaternion =>
        AutoMovieCoreQuaternion.identity(),
      ),
  );
  // Include explicitly cued gaits that lie outside the table's speed order.
  // Each stride's gait, the strides of one gait sharing it.
  const gaits: ILeggedPoseGait[] = [];
  const byGait: Map<Gait, ILeggedPoseGait> = new Map();
  for (const [place, stride] of footfalls.strides.entries()) {
    const bound: ILeggedPoseGait | undefined = byGait.get(stride.gait);
    if (bound !== undefined) {
      gaits[place] = bound;
      continue;
    }
    const gait: IAutoMovieGaitTable.IGait<Effector, string> = readLeggedTableGait(
      reading,
      stride.gait,
    );
    const beats: number = readLeggedTableLead(reading, stride.gait) ? 1 : 2;
    gaits[place] = {
      minimum: readLeggedTableRange(reading, stride.gait).minimum ?? 0,
      bob: gait.bob,
      bobRate: 2 * Math.PI * beats,
      nodHalf: gait.nod.range / 2,
      nodTiming: gait.nod.timing,
      rises: limbs.map((limb: ILeggedPoseLimb<Link>): number => rise(limb, gait)),
      fold: gait.fold,
    };
    byGait.set(stride.gait, gaits[place]!);
  }
  const fore: Record<IAutoMovieMotionLegged.Lead, number> | null =
    nodded !== null && reading.quadruped
      ? {
          left: reading.table.limbs.findIndex(
            (limb: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
              limb.pair === "fore" && limb.side === "left",
          ),
          right: reading.table.limbs.findIndex(
            (limb: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
              limb.pair === "fore" && limb.side === "right",
          ),
        }
      : null;

  // Each stride's head pitch by the phase of its clock, read against that
  // stride's published footfalls.
  const nods: ((phase: number) => number)[] | null =
    nodded === null
      ? null
      : footfalls.strides.map(
          (
            stride: IAutoMovieMotionLegged.IStride<Gait, Effector>,
            place: number,
          ): ((phase: number) => number) => {
            const gait: ILeggedPoseGait = gaits[place]!;
            let reference: number = 0;
            if (gait.nodTiming === "support")
              reference = stride.footfalls[0]!.duty;
            else if (gait.nodTiming !== "bob")
              reference =
                stride.footfalls[fore?.[stride.lead] ?? 0]!.touchdown;
            return AutoMovieCoreMotionStride.prepareHeadPitch(
              gait.nodTiming,
              gait.nodHalf,
              reference,
            );
          },
        );

  // The index of the stride in progress at a time: the last that has
  // started, the first before any has.
  const strideBy: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      footfalls.strides.length,
      (index: number): number => footfalls.strides[index]!.start,
    );
  function during(t: number): number {
    return Math.max(0, strideBy(t) - 1);
  }
  // The share of a gait's motion the speed calls for: 1 at its slowest.
  function going(minimum: number, speed: number): number {
    return minimum > 0 ? Math.min(1, speed / minimum) : 1;
  }
  // A swing's apex above the line between its plants, metres.
  function rise(
    limb: ILeggedPoseLimb<Link>,
    gait: IAutoMovieGaitTable.IGait<Effector, string>,
  ): number {
    const elevation: number | undefined = gait.elevation?.[limb.pair];
    return elevation === undefined
      ? gait.lift[limb.pair] * props.withers
      : limb.fetlock + elevation * (limb.carpus - limb.fetlock) - limb.sole.y;
  }

  // A swing keeps the gait of the stance the foot left.
  function swingOf(limb: ILeggedPoseLimb<Link>, stance: number): ILeggedPoseGait {
    const left: number = limb.stride.stances[stance]?.index ?? 0;
    const index: number = Math.min(
      limb.strides[left] ?? 0,
      footfalls.strides.length - 1,
    );
    return gaits[index]!;
  }

  // The links a carriage is read at: each limb's first joint (the height
  // cap) and the link it hangs from (its reach), and the tail's parent (its
  // anchor) and its root link (the carriage of the whole chain, whose links
  // keep their rests below it). Only these and their
  // ancestors are posed (`IAutoMovieEntity.IPrepared.links`), each to the
  // frame the whole pose gives it, as ozz's local-to-model job converts
  // only the joints asked for.
  const verifyPath: boolean[] = limbs.map(
    (limb: ILeggedPoseLimb<Link>): boolean => limb.chain.length > 1 &&
      (!limb.exact || limb.side === null || limb.chain.some(({ limit }) => limit.type !== "free")),
  );
  const projections: ReturnType<typeof prepareLeggedArticulationProjection>[] =
    limbs.map((limb, k) =>
      verifyPath[k] || limb.side !== null
        ? prepareLeggedArticulationProjection(limb.chain)
        : [],
    );
  const finishSolvers: ReadonlyMap<
    number,
    ReturnType<typeof prepareLeggedTwoBoneDynamic>
  >[] = limbs.map((limb: ILeggedPoseLimb<Link>, k: number) => {
    const map = new Map<number, ReturnType<typeof prepareLeggedTwoBoneDynamic>>();
    if (!limb.exact && limb.chain.length !== 3) return map;
    const n: number = limb.chain.length;
    for (const i of n >= 4 ? [n - 4, n - 3] : [n - 3]) {
      map.set(
        i,
        prepareLeggedTwoBoneDynamic(
          limb.chain[i]!,
          limb.chain[i + 1]!,
          projections[k]![i],
          projections[k]![i + 1],
          limb.advances[i],
          limb.advances[i + 1],
        ),
      );
    }
    return map;
  });
  // The straight pair above the carpus or hock may violate an extension
  // stop. Use its projected chord for the height cap, leaving the authored
  // ground targets unchanged.
  const extensions: ILeggedPoseExtension[] = limbs.map((
    { chain, reach }: ILeggedPoseLimb<Link>, k: number,
  ): ILeggedPoseExtension => {
    const middle: number = chain.length - 3;
    if (middle < 1 || chain[middle]!.limit.type === "free") return { reach };
    const rest: IAutoMovieRigidTransform = chain[middle]!.rest;
    const upper: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(rest.rotation), rest.position,
    );
    const lower: IAutoMovieVector3 = chain[middle + 1]!.rest.position;
    const a: number = AutoMovieCoreVector3.length(upper);
    const b: number = AutoMovieCoreVector3.length(lower);
    if (a === 0 || b === 0) return { reach };
    const straight: IAutoMovieQuaternion = between(lower, upper);
    const held: IAutoMovieQuaternion = projections[k]![middle]!(straight);
    const chord: number = held === straight ? a + b : AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.add(upper, AutoMovieCoreQuaternion.rotateVector(held, lower)),
    );
    const extension: number = reach - LEGGED_POSE_SOFTEN * (a + b - chord);
    if (middle === 1) return { reach: extension };
    // A leading shoulder blade carries the shoulder out from the spine.
    // Reserve that width once, across the whole limb, instead of treating
    // the lateral offset as additional travel in the sagittal plane.
    const shoulder: IAutoMovieVector3 = chain[1]!.rest.position;
    const blade: IAutoMovieVector3 = { ...shoulder, x: 0 };
    const span: number = extension - LEGGED_POSE_SOFTEN * AutoMovieCoreVector3.length(shoulder);
    const sagittal: number = AutoMovieCoreVector3.length(blade);
    if (sagittal === 0) return { reach: extension };
    return {
      reach: Math.hypot(shoulder.x, span + LEGGED_POSE_SOFTEN * sagittal),
      shoulder: { blade, offset: shoulder, span },
    };
  });
  const carriedLinks: readonly Link[] = [...new Set<Link>([
    ...limbs.flatMap((limb: ILeggedPoseLimb<Link>): Link[] => [
      limb.chain[0]!.link as Link,
      limb.parent,
    ]),
    ...(tail === null ? [] : [tail.parent, tail.links[0]!]),
  ])];
  const carriedAt:
    | ((
        pose: IAutoMovieMotionPose<Link>,
      ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>)
    | undefined = prepared.links?.(carriedLinks);
  function carriedFrames(
    pose: IAutoMovieMotionPose<Link>,
  ): Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> {
    return carriedAt === undefined
      ? prepared.pose(pose).links
      : carriedAt(pose);
  }

  // The body at a second without its limbs and tail posed: its root, its
  // neck's nod and the feet's goals, the height capped by the legs.
  const allGoals: number[] = limbs.map((_, index: number): number => index);
  function unconstrained(
    t: number,
    height?: number,
    requested: readonly number[] = allGoals,
    frames: typeof carriedFrames = carriedFrames,
  ): ILeggedPoseCarried<Link> {
    const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
    const index: number = during(t);
    const gait: ILeggedPoseGait = gaits[index]!;
    const share: number = going(gait.minimum, state.speed);
    const phase: number = gait.bob === 0 && (nods === null || gait.nodHalf === 0)
      ? 0
      : wrapLeggedTablePhase(footfalls.cycle.turns(t));

    // The terrain fit consumes every support height. On level ground a
    // stride is only needed by a requested foot or the live height cap.
    const feet: IAutoMovieMotionStride.IFoot[] | undefined = fitted === null
      ? undefined
      : limbs.map(({ stride }) => stride.sample(t));
    let placement: IAutoMovieTransform = state.placement;
    if (fitted !== null && feet !== undefined) {
      const heights: number[] = [];
      for (const [k, foot] of feet.entries()) {
        const row: number[] = across![k]!;
        const a: number = row[foot.stance]!;
        heights.push(
          foot.position.y,
          foot.planted ? a : a + jerk(foot.swing) * (row[foot.stance + 1]! - a),
        );
      }
      let at: number = 0;
      const fit: ReturnType<typeof fitted> = fitted(placement, {
        height: (): number => heights[at++]!,
      });
      if (fit.success) placement = fit.value.placement;
    }
    if (leaned !== null)
      placement = {
        ...placement,
        rotation: AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(
            placement.rotation,
            leaned.roll(
              -leaned.angle({
                speed: state.speed,
                curvature: state.curvature,
              }),
            ),
          ),
        ),
      };
    const root: IAutoMovieRigidTransform = {
      position: {
        x: placement.translation.x,
        y: Math.min(height ?? Infinity, placement.translation.y -
          ((share * gait.bob * props.withers) / 2) * (1 - Math.cos(gait.bobRate * phase))),
        z: placement.translation.z,
      },
      rotation: placement.rotation,
    };
    const links: Partial<Record<Link, IAutoMovieQuaternion>> = {};
    if (neck !== undefined && nodded !== null && nods !== null)
      links[neck] = nodded(share * nods[index]!(phase));
    // Each foot's target and its sole's attitude.
    const goals: ILeggedPoseCarried<Link>["goals"] = [];
    for (const k of requested) {
      const limb: ILeggedPoseLimb<Link> = limbs[k]!;
      const foot: IAutoMovieMotionStride.IFoot = feet?.[k] ?? limb.stride.sample(t);
      let target: IAutoMovieVector3 = foot.position;
      if (!foot.planted) {
        const swing: ILeggedPoseGait = swingOf(limb, foot.stance);
        target = travel[k]?.(foot) ?? target;
        target = {
          x: target.x,
          y:
            target.y +
            going(swing.minimum, state.speed) *
              swing.rises[k]! *
              Math.sin(Math.PI * foot.swing),
          z: target.z,
        };
      }
      const rotation: IAutoMovieQuaternion = limb.orientation(foot);
      goals[k] = {
        foot,
        target,
        rotation,
        // The tip's joint, where the sole held at its attitude puts it.
        tip: AutoMovieCoreVector3.subtract(
          target,
          AutoMovieCoreQuaternion.rotateVector(rotation, limb.point),
        ),
      };
    }
    const body: ILeggedPoseCarriedBody<Link> = {
      links: frames({ root, links: { ...links }, travels: {} }),
      translated: false,
    };
    const row: ILeggedPoseCarried<Link> = {
      root,
      links,
      body,
      goals,
      speed: state.speed,
    };
    if (height !== undefined) return row;
    // The legs cap the body's height: it sinks as far as the farthest tip
    // needs to lie within its leg's soft reach of the leg's first joint, so
    // no leg is laid flat and every reach keeps its sole's attitude.
    let drop: number = 0;
    limbs.forEach((limb: ILeggedPoseLimb<Link>, k: number): void => {
      const frame: IAutoMovieRigidTransform = body.links[limb.chain[0]!.link as Link]!;
      const joint: IAutoMovieVector3 = frame.position;
      const tip: IAutoMovieVector3 = goals[k]!.tip;
      const across: number = Math.hypot(joint.x - tip.x, joint.z - tip.z);
      const above: number = joint.y - tip.y;
      const limit: ILeggedPoseExtension = extensions[k]!;
      const extension: number = limit.reach;
      const needed: number =
        across >= extension
          ? above
          : above - Math.sqrt(extension * extension - across * across);
      if (needed > drop) drop = needed;
      if (limit.shoulder !== undefined) {
        // A scapula at its stop cannot follow the foreleg farther back.
        // Measure the remaining span from the shoulder it can carry.
        const line: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(frame.rotation),
          AutoMovieCoreVector3.subtract(tip, joint),
        );
        if (line.y === 0 && line.z === 0) return;
        const desired: IAutoMovieQuaternion = between(limit.shoulder.blade, { ...line, x: 0 });
        const held: IAutoMovieQuaternion = projections[k]![0]!(desired);
        if (desired === held) return;
        const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.multiply(frame.rotation, held), limit.shoulder.offset,
        );
        const distance: number = Math.hypot(joint.x + offset.x - tip.x, joint.z + offset.z - tip.z);
        const allowed: number = Math.sqrt(Math.max(0, limit.shoulder.span ** 2 - distance ** 2));
        drop = Math.max(drop, above + offset.y - allowed);
      }
    });
    if (drop > 0) lower(row, root.position.y - drop);
    return row;
  }

  function lower({ root, body }: ILeggedPoseCarried<Link>, y: number): void {
    if (y < root.position.y) {
      const shift: number = y - root.position.y;
      root.position = { ...root.position, y };
      // A world Y translation moves every freshly read frame by the same amount.
      for (const link of carriedLinks) {
        const frame: IAutoMovieRigidTransform = body.links[link]!;
        frame.position = { ...frame.position, y: frame.position.y + shift };
      }
      body.translated = true;
    }
  }

  function reach(
    context: ILeggedPoseCarried<Link>,
    k: number,
  ): readonly IAutoMovieQuaternion[] {
    const limb: ILeggedPoseLimb<Link> = limbs[k]!;
    const goal: ILeggedPoseGoal = context.goals[k]!;
    const parent: IAutoMovieRigidTransform = context.body.links[limb.parent]!;
    const reached: IAutoMovieMotionChain.IReachResult = limb.reacher({
      base: base[k]!,
      parent,
      target: goal.target,
      rotation: goal.rotation,
    });
    return finish(k, limb, parent, reached, goal);
  }

  // Each contact key inherits the chord on its stance side.
  function stanceRates(
    stances: readonly IAutoMovieMotionStride.IStance[],
  ): ReadonlyMap<number, ILeggedPoseArticulationKey["rate"]> {
    const rates: Map<number, ILeggedPoseArticulationKey["rate"]> = new Map();
    for (const stance of stances) {
      rates.set(stance.end, "before");
      rates.set(stance.start, "after");
    }
    return rates;
  }

  // FABRIK stops within its tolerance of the foot. On an unlocked chain of three
  // links or more, close that miss by the two-link closed form (Ozz
  // Animation's IKTwoBoneJob), bent toward the joint FABRIK placed between
  // the two links, then turn the tip back onto the sole's attitude. The pair
  // is the hip and stifle or the shoulder and elbow, carrying FABRIK's hock
  // or carpus rigidly, else the two links before the tip. A pair with no bend
  // plane, or a target beyond its span, leaves FABRIK's posture.
  function finish(
    k: number,
    limb: ILeggedPoseLimb<Link>,
    parent: IAutoMovieRigidTransform,
    reached: IAutoMovieMotionChain.IReachResult,
    goal: ILeggedPoseGoal,
  ): readonly IAutoMovieQuaternion[] {
    // A three-link key can try the same analytic pair even with a locked
    // axis. It remains on the verified path below, where the actual rig
    // projects the key and measures the resulting sole before admission.
    if (!limb.exact && limb.chain.length !== 3) return reached.rotations;
    const chain: readonly IAutoMovieMotionChain.ILink[] = limb.chain;
    const turned: readonly IAutoMovieQuaternion[] = reached.rotations;
    const n: number = chain.length;
    // Each link's world frame up to the one before the tip.
    const frames: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = parent;
    for (let j: number = 0; j < n - 1; ++j) {
      frame = limb.advances[j]!(frame, turned[j]!);
      frames.push(frame);
    }
    for (const i of n >= 4 ? [n - 4, n - 3] : [n - 3]) {
      const root: IAutoMovieVector3 = frames[i]!.position;
      const middle: IAutoMovieVector3 = frames[i + 1]!.position;
      const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        goal.tip,
        root,
      );
      const side: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        middle,
        root,
      );
      const squared: number = AutoMovieCoreVector3.dot(line, line);
      if (
        squared === 0 ||
        AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.subtract(
            side,
            AutoMovieCoreVector3.scale(
              line,
              AutoMovieCoreVector3.dot(side, line) / squared,
            ),
          ),
        ) <=
          STRAIGHT * AutoMovieCoreVector3.length(side)
      )
        continue;
      // The tip's joint in the second link's frame, carried by the links
      // after it as FABRIK turned them.
      let point: IAutoMovieVector3 = chain[n - 1]!.rest.position;
      for (let j: number = n - 2; j > i + 1; --j)
        point = AutoMovieCoreVector3.add(
          chain[j]!.rest.position,
          AutoMovieCoreQuaternion.rotateVector(
            AutoMovieCoreQuaternion.multiply(
              chain[j]!.rest.rotation,
              turned[j]!,
            ),
            point,
          ),
        );
      const base: IAutoMovieRigidTransform =
        i === 0 ? parent : frames[i - 1]!;
      // The pair's point is the tip's joint as FABRIK turned the links after
      // it; reuse the pair's prepared two-bone solver with this live offset.
      const pair: IAutoMovieMotionChain.IReachResult = finishSolvers[k]!.get(i)!(
        {
          base: [turned[i]!, turned[i + 1]!],
          parent: base,
          target: goal.tip,
          point,
          pole: middle,
        },
      );
      // Out of the pair's span the closed form leaves the posture as it was.
      const distance: number = Math.sqrt(squared);
      if (
        pair.span === undefined ||
        distance > pair.span.far ||
        distance < pair.span.near
      )
        continue;
      const rotations: IAutoMovieQuaternion[] = [...turned];
      rotations[i] = pair.rotations[0]!;
      rotations[i + 1] = pair.rotations[1]!;
      let bent: IAutoMovieRigidTransform = base;
      for (let j: number = i; j < n - 1; ++j)
        bent = limb.advances[j]!(bent, rotations[j]!);
      rotations[n - 1] = AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.inverse(
            AutoMovieCoreQuaternion.multiply(
              bent.rotation,
              chain[n - 1]!.rest.rotation,
            ),
          ),
          goal.rotation,
        ),
      );
      return rotations;
    }
    return turned;
  }

  // Each leg's articulation by key time, after towr's phase nodes: the reach
  // solves the leg only at its touchdowns, lift-offs and swing quarters, and a
  // sample reads the prepared polynomials between them and closes the foot
  // in closed form (`leggedArticulation`). Shared times carry the body once;
  // on supplied ground each key time fits the body there, as a sample at
  // that second does. Other multi-link chains are fitted separately below.
  function prepareArticulations(): (LeggedArticulationGuide | null)[] {
    const plans: (ILeggedPoseArticulationPlan | null)[] = limbs.map(
      (limb: ILeggedPoseLimb<Link>): ILeggedPoseArticulationPlan | null => {
        if (limb.side === null) return null;
        const stances: readonly IAutoMovieMotionStride.IStance[] =
          limb.stride.stances;
        // Each swing's interior keys, at its eighths, with the share of the
        // gait's fold each carries: a minimum-jerk rise to the apex and back.
        const swings: ILeggedPoseSwingKeys[] = [];
        for (const [index, stance] of stances.entries()) {
          const land: number = stances[index + 1]?.start ?? Infinity;
          if (
            stance.end === Infinity ||
            land === Infinity ||
            land <= stance.end ||
            stance.end >= last ||
            land <= from
          )
            continue;
          const duration: number = land - stance.end;
          const instants: number[] = LEGGED_POSE_SWING_KEYS.map(
            (ratio: number): number => stance.end + duration * ratio,
          ).filter((time: number): boolean => time > from && time < last);
          // Each truncated end is itself a swing key, at its true phase.
          if (from > stance.end) instants.unshift(from);
          if (last < land && last !== from) instants.push(last);
          swings.push({
            stance: index,
            peak: Math.max(from, Math.min(last, stance.end + duration / 2)),
            keys: instants.map((time: number): ILeggedPoseSwingKey => {
              const u: number = (time - stance.end) / duration;
              return { time, ratio: jerk(2 * Math.min(u, 1 - u)) };
            }),
          });
        }
        const rates: ReadonlyMap<number, ILeggedPoseArticulationKey["rate"]> =
          stanceRates(stances);
        const times: Set<number> = new Set([from, last]);
        for (const swing of swings)
          for (const key of swing.keys) times.add(key.time);
        for (const time of rates.keys())
          if (time >= from && time <= last) times.add(time);
        const keys: ILeggedPoseArticulationKey[] = [...times]
          .sort((a: number, b: number): number => a - b)
          .map(
            (time: number): ILeggedPoseArticulationKey => ({
              time,
              rate: rates.get(time) ?? "both",
            }),
          );
        return { keys, swings };
      },
    );
    return plans.map(
      (plan: ILeggedPoseArticulationPlan | null, k: number): LeggedArticulationGuide | null => {
        if (plan === null) return null;
        const limb: ILeggedPoseLimb<Link> = limbs[k]!;
        const side: IAutoMovieVector3 = limb.side!;
        const { keys, swings }: ILeggedPoseArticulationPlan = plan;
        const fold: ILeggedSwingFoldBound | null = limb.fold ??
          (limb.exact && limb.chain.length >= 4 ? bindLeggedSwingFold(limb.chain, {
            link: limb.chain[limb.chain.length - 2]!.link, direction: 1,
          }) : null);
        // On a 4-link chain (`upper = 0`), `folded` solves all four joints in
        // closed form without reading FABRIK's seed unless it falls back on a
        // degenerate target; skip the unused FABRIK reach on those swing keys.
        const swingDegrees: Map<number, number> | null =
          fold !== null && limb.chain.length === 4 ? new Map() : null;
        const keyAt: ((t: number) => number) | null =
          fold === null
            ? null
            : AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
                keys.length,
                (index: number): number => keys[index]!.time,
              );
        if (swingDegrees !== null && keyAt !== null) {
          for (const swing of swings) {
            const gait: ILeggedPoseGait = swingOf(limb, swing.stance);
            const peak: number = limb.fold === null ? 0 :
              going(gait.minimum, carriedKey(swing.peak).speed) *
              gait.fold[limb.pair];
            for (const key of swing.keys) {
              const at: number = keyAt(key.time);
              if (keys[at]!.rate === "both")
                swingDegrees.set(at, peak * key.ratio);
            }
          }
        }
        const folded: ReturnType<typeof prepareLeggedFoldedSwing> | null =
          fold === null
            ? null
            : prepareLeggedFoldedSwing(fold, limb.chain, limb.advances);
        const solved: (readonly IAutoMovieQuaternion[])[] = keys.map(
          ({ time }: ILeggedPoseArticulationKey, at: number): readonly IAutoMovieQuaternion[] => {
            if (swingDegrees !== null && folded !== null) {
              const degrees: number | undefined = swingDegrees.get(at);
              if (degrees !== undefined) {
                const context: ILeggedPoseCarried<Link> = carriedKey(time);
                const goal: ILeggedPoseGoal = context.goals[k]!;
                const closed: readonly IAutoMovieQuaternion[] = folded(
                  context.body.links[limb.parent]!,
                  base[k]!,
                  goal.tip,
                  goal.rotation,
                  degrees,
                  side,
                );
                if (closed !== base[k]!) return closed;
                return reach(context, k);
              }
            }
            return reach(carriedKey(time), k);
          },
        );
        // The fold shapes each swing key, so a stance's keys and rates never
        // see it.
        // A limb with no requested bend keeps the distal joint at its
        // neutral flexion whenever the same two-link reach admits it.
        if (folded !== null && keyAt !== null && swingDegrees === null) {
          swings.forEach(
            (swing: ILeggedPoseSwingKeys): void => {
              const gait: ILeggedPoseGait = swingOf(limb, swing.stance);
              const peak: number = limb.fold === null ? 0 :
                going(gait.minimum, carriedKey(swing.peak).speed) *
                gait.fold[limb.pair];
              for (const key of swing.keys) {
                const at: number = keyAt(key.time);
                if (keys[at]!.rate !== "both") continue;
                const context: ILeggedPoseCarried<Link> = carriedKey(key.time);
                const goal: ILeggedPoseGoal = context.goals[k]!;
                solved[at] = folded(
                  context.body.links[limb.parent]!,
                  solved[at]!,
                  goal.tip,
                  goal.rotation,
                  peak * key.ratio,
                  side,
                );
              }
            },
          );
        }
        return prepareLeggedArticulation(
          keys.map(
            (key: ILeggedPoseArticulationKey, at: number): ILeggedArticulationKey => ({
              time: key.time,
              rotations: solved[at]!,
              rate: key.rate,
            }),
          ),
        );
      },
    );
  }
  // A key or a preparation witness shared by different limbs carries the
  // body once. The pose reader does not keep this table.
  const rows: Map<number, ILeggedPoseCarried<Link>> = new Map();
  // A supported root cannot accelerate downward faster than gravity.
  // In y + g t^2 / 2 coordinates this is convexity. The lower hull joins
  // only those phase limits that constrain the intervening ballistic arc.
  // A second difference has coefficients (1,-2,1). Reserve the
  // acceleration error of one ulp per height at body scale over the
  // shortest resolvable key interval, leaving the audit bound intact.
  const roundoff: number = 4 * Number.EPSILON * props.withers / HUMAN_PATH_FINEST ** 2;
  const downward: number = Math.max(
    0,
    AutoMovieCoreGravity.STANDARD - roundoff,
  );
  const events: number[] = traverse === undefined
    ? []
    : [...phaseTimes].filter((t) => t >= from && t <= last).sort(
        (a, b) => a - b,
      );
  // A leg can cap the body inside a swing segment. Refine the upper
  // height profile where a ballistic arc misses it by a film unit.
  function witness(t: number): ILeggedPoseCarried<Link> {
    const row: ILeggedPoseCarried<Link> = rows.get(t) ?? unconstrained(t);
    rows.set(t, row);
    return row;
  }
  function section(start: number, end: number): void {
    const a: ILeggedPoseCarried<Link> = witness(start);
    const b: ILeggedPoseCarried<Link> = witness(end);
    const mid: number = start + (end - start) / 2;
    if (mid === start || mid === end) return;
    const height: number = witness(mid).root.position.y;
    const apex: number = downward * (end - start) ** 2 / 8;
    if (Math.abs((a.root.position.y + b.root.position.y) / 2 + apex - height) <=
        AutoMovieCoreFilmTolerance.REFINEMENT) return;
    if (4 * apex <= AutoMovieCoreFilmTolerance.REFINEMENT) return;
    section(start, mid);
    section(mid, end);
  }
  for (const [i, t] of events.entries()) {
    witness(t);
    if (i > 0) section(events[i - 1]!, t);
  }
  const ceiling: ((time: number) => number) | null = rows.size === 0 ? null :
    prepareLeggedCeiling([...rows.keys()].sort((a, b) => a - b), (t: number): number => {
      const row: ILeggedPoseCarried<Link> = rows.get(t)!;
      // Keep the interpolation error of the sampled cap inside the reach.
      return row.root.position.y -
        (row.body.translated ? AutoMovieCoreFilmTolerance.REFINEMENT : 0);
    }, downward);
  // Use the prepared profile itself. Taking another pointwise minimum
  // with a fresh reach cap would reintroduce downward velocity jumps.
  if (ceiling !== null) for (const [t, row] of rows) lower(row, ceiling(t));
  function carried(t: number): ILeggedPoseCarried<Link> {
    return unconstrained(t, ceiling?.(t));
  }
  function carriedKey(t: number): ILeggedPoseCarried<Link> {
    let row: ILeggedPoseCarried<Link> | undefined = rows.get(t);
    if (row === undefined) {
      row = carried(t);
      rows.set(t, row);
    }
    return row;
  }
  const articulations: (LeggedArticulationGuide | null)[] =
    prepareArticulations();
  const closers: (ReturnType<typeof prepareLeggedArticulationClosure> | null)[] =
    limbs.map((limb: ILeggedPoseLimb<Link>, k: number) =>
      articulations[k] === null || limb.side === null
        ? null
        : prepareLeggedArticulationClosure(
            limb.chain,
            limb.side,
            projections[k]!,
            limb.advances,
          ),
    );

  if (verifyPath.some(Boolean)) {
    const times: number[] = [...new Set([
      from,
      last,
      ...trajectory.knots,
      ...footfalls.strides.map((stride) => stride.start),
      ...limbs.flatMap((limb) =>
        limb.stride.stances.flatMap(({ start, end }, index, stances) => {
          const land: number = stances[index + 1]?.start ?? Infinity;
          return end < land && land !== Infinity
            ? [start, end, Math.max(from, Math.min(last, end + (land - end) / 2))]
            : [start, end];
        }),
      ),
    ])].filter((time) => time >= from && time <= last).sort((a, b) => a - b);
    for (const [k, limb] of limbs.entries()) {
      if (!verifyPath[k]) continue;
      const guide: LeggedArticulationGuide | null = articulations[k]!;
      const close: ReturnType<typeof prepareLeggedArticulationClosure> | null = closers[k]!;
      const project: ReturnType<typeof prepareLeggedArticulationProjection> =
        projections[k]!;
      const adjust: ReturnType<typeof prepareLeggedReachAdjustment> =
        prepareLeggedReachAdjustment(
          project,
          limb.advances,
          limb.point,
          limb.length,
          close === null ? undefined : limb.chain,
        );
      // Refine a rigid task at the film's positional resolution.
      const keyTolerance: number = close === null
        ? AutoMovieCoreFilmTolerance.RIGID
        : AutoMovieCoreFilmTolerance.REFINEMENT;
      function hold(turns: readonly IAutoMovieQuaternion[]): IAutoMovieQuaternion[] {
        return turns.map(
          (turn: IAutoMovieQuaternion, j: number): IAutoMovieQuaternion =>
            project[j]!(turn),
        );
      }
      const tipLink: Link = limb.effector.link;
      // The tip from its parent's frame for an exact carriage, and the full read
      // of the tip for a capped one, both bound once for the limb.
      const fromParent: ReturnType<NonNullable<typeof prepared.prepareSphericalPath>> | undefined =
        prepared.prepareSphericalPath?.(limb.parent, limb.effector.chain);
      const display: (pose: IAutoMovieMotionPose<Link>) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
        prepared.links?.([tipLink]) ??
        ((pose: IAutoMovieMotionPose<Link>) => prepared.pose(pose).links);
      function readSole(
        t: number,
        rotations: readonly IAutoMovieQuaternion[],
      ): IAutoMovieRigidTransform {
        const { root, links, body }: ILeggedPoseCarried<Link> = carriedKey(t);
        const held: readonly IAutoMovieQuaternion[] = close === null
          ? hold(rotations)
          : rotations;
        let tip: IAutoMovieRigidTransform | undefined;
        // A capped carriage approximates the recomposed world positions.
        // Only a frame from the ordinary read is exact enough to lend here.
        if (!body.translated)
          tip = fromParent?.(body.links[limb.parent]!, held);
        if (tip === undefined) {
          const driven: Partial<Record<Link, IAutoMovieQuaternion>> = {
            ...links,
          };
          for (const [j, link] of limb.effector.chain.entries())
            driven[link] = held[j]!;
          tip = display({ root, links: driven, travels: {} })[tipLink]!;
        }
        return {
          position: AutoMovieCoreVector3.add(
            tip.position,
            AutoMovieCoreQuaternion.rotateVector(tip.rotation, limb.point),
          ),
          rotation: tip.rotation,
        };
      }
      const fitted: ReturnType<typeof prepareLeggedFittedArticulation> = prepareLeggedFittedArticulation({
        times,
        rates: stanceRates(limb.stride.stances),
        fit: (t: number): readonly IAutoMovieQuaternion[] => {
          const row: ILeggedPoseCarried<Link> = carriedKey(t);
          // Test the closed form against the admitted FK. A binding limit
          // can make that shape infeasible without making the contact itself
          // unreachable. Only key preparation then asks for another fit.
          const goal: ILeggedPoseGoal = row.goals[k]!;
          const parent: IAutoMovieRigidTransform = row.body.links[limb.parent]!;
          const seed: readonly IAutoMovieQuaternion[] = guide === null || close === null ? reach(row, k) : guide(t);
          const candidate: readonly IAutoMovieQuaternion[] = close === null ? seed : close(parent, seed, goal.tip, goal.rotation);
          const supporting: boolean = goal.foot.planted || goal.foot.swing === 0;
          // On uneven terrain, a planted limb can change which elbow
          // branch closes as the opposite foot crosses a step. Use the
          // same neutral reference throughout its support interval.
          if (!unevenGround || !supporting || close === null) {
            const shown: IAutoMovieRigidTransform = readSole(t, candidate);
            if (AutoMovieCoreVector3.distance(shown.position, goal.target) <= keyTolerance &&
                readLeggedAttitudeDegrees(shown.rotation, goal.rotation) <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE)
              return candidate;
          }
          // The closed form cancels perturbations of its guides and can
          // switch branches at a joint stop. Fit the constrained forward
          // chain from independent inputs at this key. A plant has the
          // rig's neutral posture as its reference, a swing its fold.
          const target: IAutoMovieRigidTransform = { position: goal.target, rotation: goal.rotation };
          if (close === null) return adjust(parent, target, candidate);
          const references: (readonly IAutoMovieQuaternion[])[] = supporting
            ? [base[k]!, seed, candidate]
            : [seed, candidate, base[k]!];
          if (!supporting && limb.fold !== null && extensions[k]!.shoulder !== undefined) {
            // The fold specifies only the carpus. If the guide crossed
            // a shoulder stop, keep its projected bend and let the free
            // blade and upper pair fit from their neutral reference.
            const folded: IAutoMovieQuaternion[] = [...base[k]!];
            const carpus: number = folded.length - 2;
            folded[carpus] = candidate[carpus]!;
            references.unshift(folded);
          }
          let best: readonly IAutoMovieQuaternion[] = candidate;
          let error: number = Infinity;
          for (const reference of references) {
            const turns: IAutoMovieQuaternion[] = adjust(parent, target, reference);
            const residual: number = miss(turns);
            if (residual <= keyTolerance) return turns;
            if (residual < error) {
              best = turns;
              error = residual;
            }
          }
          return best;

          function miss(turns: IAutoMovieQuaternion[]): number {
            const frame: IAutoMovieRigidTransform = readSole(
              t, close!(parent, turns, goal.tip, goal.rotation),
            );
            return Math.max(
              AutoMovieCoreVector3.distance(frame.position, goal.target),
              limb.length * RADIANS * readLeggedAttitudeDegrees(frame.rotation, goal.rotation),
            );
          }
        },
        goal: (t: number): ILeggedFittedArticulationGoal => {
          const goal: ILeggedPoseGoal = carriedKey(t).goals[k]!;
          return { ...goal, planted: goal.foot.planted };
        },
        // Reapply the same two-link closure that playback uses. A curve
        // through solved joint rotations alone does not pin a planted sole.
        sample(t: number, rotations: readonly IAutoMovieQuaternion[]): IAutoMovieRigidTransform {
          if (close === null) return readSole(t, rotations);
          const row: ILeggedPoseCarried<Link> = carriedKey(t);
          const goal: ILeggedPoseGoal = row.goals[k]!;
          return readSole(t, close(row.body.links[limb.parent]!, rotations, goal.tip, goal.rotation));
        },
      });
      if (!fitted.success)
        return refuseLeggedPosture(
          "entity.effectors",
          limb.effector.id,
          "Give a reachable foot path and compatible joint limits.",
          fitted.errors[0]!.reason,
          null,
          fitted.errors,
        );
      articulations[k] = close === null
        ? (time: number): readonly IAutoMovieQuaternion[] => hold(fitted.value(time))
        : fitted.value;
    }
  }

  // Once the ceiling owns the height cap, only live reach and closure
  // channels need a foot target and a parent frame. The tail simulation
  // consumes just its anchor. Key fitting above always sees the full body.
  function prepareCarriage(
    requested: readonly number[],
    extra: readonly Link[],
  ): (t: number) => ILeggedPoseCarried<Link> {
    if (ceiling === null) return carried;
    const active: readonly Link[] = [...new Set([
      ...requested.map((k: number): Link => limbs[k]!.parent), ...extra,
    ])];
    const empty: Partial<Record<Link, IAutoMovieRigidTransform>> = {};
    const frames: typeof carriedFrames = active.length === 0
      ? () => empty
      : (prepared.links?.(active) ?? carriedFrames);
    return (t: number): ILeggedPoseCarried<Link> =>
      unconstrained(t, ceiling(t), requested, frames);
  }
  const displayed: (t: number) => ILeggedPoseCarried<Link> = prepareCarriage(
    allGoals.filter(
      (k: number): boolean => articulations[k] === null || closers[k] !== null,
    ),
    tail === null ? [] : [tail.parent, tail.links[0]!],
  );
  const rootCarriage: (t: number) => ILeggedPoseCarried<Link> = prepareCarriage(
    [],
    [],
  );

  // Prepare the tail's whole response before a caller samples the plan.
  // The same carriage supplies its knot frames and the frame at a sample.
  function prepareTail(): IAutoMovieSecondaryChain.IResult | null {
    if (tail === null) return null;
    const anchor: (t: number) => ILeggedPoseCarried<Link> = prepareCarriage(
      [],
      [tail.parent],
    );
    const chained: IAutoMovieSecondaryChain.IResult =
      AutoMovieCoreMotionSecondary.prepare({
        root: tail.root,
        joints: tail.tips.map(
          (tip: IAutoMovieVector3, i: number): IAutoMovieSecondaryChain.IJoint => ({
            tip,
            frequency: tail.frequencies[i]!,
            damping: LEGGED_POSE_TAIL_DAMPING,
            gravity: 0,
            radius: 0,
          }),
        ),
        anchor: (t: number): IAutoMovieTransform =>
          tailAnchor(anchor(t).body.links[tail.parent]!),
        start: from,
        end: last,
      });
    return chained;
  }
  const response: IAutoMovieSecondaryChain.IResult | null = prepareTail();
  if (response?.success === false)
    return refuseLeggedPosture(
      "tail", props.tail, response.errors[0]!.fix, response.errors[0]!.reason, null, response.errors,
    );
  const secondary: IAutoMovieSecondaryChain.IPrepared | null = response?.value ?? null;

  function tailAnchor(frame: IAutoMovieRigidTransform): IAutoMovieTransform {
    return {
      translation: frame.position,
      rotation: frame.rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
  }

  function pose(requested: number): IAutoMovieMotionPose<Link> {
    const t: number = Math.min(last, Math.max(from, requested));
    const context: ILeggedPoseCarried<Link> = displayed(t);
    const { root, links, body, goals }: ILeggedPoseCarried<Link> = context;
    limbs.forEach((limb: ILeggedPoseLimb<Link>, k: number): void => {
      const articulated: LeggedArticulationGuide | null =
        articulations[k]!;
      const closed: ReturnType<
        typeof prepareLeggedArticulationClosure
      > | null = closers[k]!;
      const goal: ILeggedPoseGoal = goals[k]!;
      const rotations: readonly IAutoMovieQuaternion[] =
        articulated === null
          ? reach(context, k)
          : closed === null
            ? articulated(t)
            : closed(
                body.links[limb.parent]!,
                articulated(t),
                goal.tip,
                goal.rotation,
              );
      limb.chain.forEach(
        (link: IAutoMovieMotionChain.ILink, j: number): void => {
          links[link.link as Link] = rotations[j]!;
        },
      );
    });
    if (tail !== null && secondary !== null) {
      // Each segment's swing is a world turn of its rigid carriage, applied
      // after the swing the segment before it already shows; as the link's
      // own joint it is the turn between the two swings seen in the link's
      // carried frame.
      const root: IAutoMovieQuaternion = body.links[tail.links[0]!]!.rotation;
      const segments: readonly IAutoMovieSecondaryChain.ISegment[] =
        secondary.sample(t, tailAnchor(body.links[tail.parent]!)).segments;
      let shown: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
      tail.links.forEach((link: Link, i: number): void => {
        const carriage: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
          root,
          tail.rests[i]!,
        );
        const swing: IAutoMovieQuaternion = segments[i]!.swing;
        const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(carriage);
        const requested: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(
            inverse,
            AutoMovieCoreQuaternion.multiply(
              AutoMovieCoreQuaternion.multiply(
                AutoMovieCoreQuaternion.inverse(shown),
                swing,
              ),
              carriage,
            ),
          ),
        );
        const admitted: IAutoMovieQuaternion = tail.project[i]!(requested);
        links[link] = admitted;
        // The next joint starts from the turn its parent actually reached.
        shown = admitted === requested
          ? swing
          : AutoMovieCoreQuaternion.multiply(
              shown,
              AutoMovieCoreQuaternion.multiply(
                AutoMovieCoreQuaternion.multiply(carriage, admitted),
                inverse,
              ),
            );
      });
    }
    return { root, links, travels: {} };
  }

  function rootOnly(requested: number): IAutoMovieRigidTransform {
    const t: number = Math.min(last, Math.max(from, requested));
    return rootCarriage(t).root;
  }

  // The displayed pose adds limb and tail rotations after fitting the body.
  // A site outside those branches needs the same height cap and neck nod,
  // including the live reach cap when there is no prepared ceiling.
  if (ground === undefined && receive !== undefined)
    receive((site: string): IAutoMovieMotionEntityPlan<Link>["pose"] | undefined => {
      const target: (typeof entity.sites)[number] | undefined = entity.sites.find(
        (own: (typeof entity.sites)[number]): boolean => own.id === site,
      );
      if (target === undefined) return undefined;
      let link: Link | null = target.link;
      while (link !== null) {
        if (limbLinks.includes(link) || tail?.links.includes(link)) return undefined;
        const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined = boneOf(link);
        if (bone === undefined || (bone.joint.type !== "fixed" && bone.joint.type !== "spherical"))
          return undefined;
        link = bone.parent;
      }
      return (requested: number): IAutoMovieMotionPose<Link> => {
        const t: number = Math.min(last, Math.max(from, requested));
        const { root, links }: ILeggedPoseCarried<Link> = rootCarriage(t);
        return { root, links, travels: {} };
      };
    });

  return {
    entity,
    start: from,
    end: last,
    pose,
    root: rootOnly,
    rate: (): null => null,
    cycles: [footfalls.cycle],
    instants: [
      ...trajectory.instants.map(
        (
          instant: IAutoMovieMotionTrajectory.IPlanInstant,
        ): IAutoMovieMotionEntityPlan.IInstant => ({
          name: instant.label,
          time: instant.time,
        }),
      ),
      ...footfalls.instants,
    ].sort(
      (
        a: IAutoMovieMotionEntityPlan.IInstant,
        b: IAutoMovieMotionEntityPlan.IInstant,
      ): number => a.time - b.time,
    ),
  };
}
