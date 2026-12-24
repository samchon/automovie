import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import { prepareFloorRise } from "../human-floor/prepareFloorRise";
import { coupledStance } from "../human-stance/coupledStance";
import { prepareStanceTrack } from "../human-stance/prepareStanceTrack";
import { prepareShuffle } from "../human-step-shuffle/prepareShuffle";
import { prepareStepLunge } from "../human-step-shuffle/prepareStepLunge";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { crossedSurface } from "./crossedSurface";
import { prepareBearings } from "./prepareBearings";
import { prepareBracedSteps } from "./prepareBracedSteps";
import { prepareFootBounce } from "./prepareFootBounce";
import { prepareFootwork } from "./prepareFootwork";
import { prepareLegReach } from "./prepareLegReach";
import { prepareSeating } from "./prepareSeating";
import { seatStation } from "./seatStation";

export function prepareSupport(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "support" | "standUp" | "scoot" | "footwork" | "reachLeg" | "footBounce" | "footPlant" | "footSlide" | "stepShuffle" | "stepLunge" }>,
  rig: IRig,
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  contacts: readonly Reader.IContact[],
  station?: (entity: string, site?: string) => Frame | undefined,
  retained?: IRetainedProps,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { performer: id, interval } = row;
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const end = times.get("end");
  if (end === undefined || !(interval.start <= interval.end && interval.end <= end &&
      end - interval.start <= Number.MAX_VALUE))
    return motionFailure("motion.support", "timing", row.action, "a played prefix", "Invalid action interval.");
  if (!rig.resolve || !rig.skeleton)
    return motionFailure("motion.support", "reference", id, "an articulated rig", "Missing entry skeleton.");
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...joints],
  });
  const actor = { id, root, bones, frames: [] };
  const rigs = new Map([[id, rig]]);
  const world = Rigid.prepareCompose(root);
  const coupled = part.type === "support" && coupledStance(part.props);
  const held = part.type === "support"
    ? part.props.contacts?.find((c) => c.effector.type === "held")?.effector
    : undefined;
  const braced = held?.type === "held";
  const aid = braced && retained?.declarations.find((p) => p.id === held.prop);
  let shared: { entity: string; name?: string; frame: Frame } | undefined;
  function surface(
    entity: string,
    name?: string,
  ): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
    if (shared && shared.entity === entity && shared.name === name)
      return { success: true, value: shared.frame };
    const result = locate(entity, name);
    if (!result.success || entity === id) return result;
    const forward = Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 });
    const { position, rotation } = result.value;
    if (rotation.x || rotation.z || !(Math.hypot(forward.x, forward.z) > 0))
      return motionFailure("motion.support", "service", entity, "a horizontal face and an entered heading",
        "The shared surface has no horizontal stance frame.");
    const frame = {
      position,
      rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(V.heading(forward)),
    };
    shared = { entity, name, frame };
    return { success: true, value: frame };
  }
  // Steps offset from the same fixed support share its frame for this action.
  const platform = part.type === "footwork" ? part.props.on : undefined;
  let placement: Frame | undefined;
  function locate(
    entity: string,
    name?: string,
  ): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
    if (
      aid &&
      entity === aid.id &&
      !aid.held &&
      !aid.worn &&
      !aid.mounted &&
      !aid.mate &&
      !aid.tracks?.length
    ) {
      const local = name === undefined
        ? undefined
        : retained?.sites.get(entity)?.get(name);
      if (name === undefined || local)
        return { success: true, value: local ? Rigid.prepareCompose(aid.frame)(local) : aid.frame };
    }
    if (placement && entity === platform && name === undefined)
      return { success: true, value: placement };
    const local = entity === id && name ? rigSite(rig, bones, name) : undefined;
    const frame = entity === id
      ? local
        ? world(local)
        : undefined
      : station?.(entity, name);
    if (local && frame && (name === "soleLeft" || name === "soleRight")) {
      // A planted sole names the ground beneath it. Construct that plane
      // before applying the declared turn and offset, so rounding in the
      // entered FK cannot turn a level step into a slope or a stair, and so
      // direct self-sole targets expose the upward floor normal rather than
      // the downward sole-site frame.
      const normal = Q.rotateVector(frame.rotation, { x: 0, y: -1, z: 0 });
      const forward = Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
      const level = Math.abs(frame.position.y - root.position.y) <= Film.FILM_REFINEMENT &&
        normal.y >= Math.cos(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD);
      if (level)
        return { success: true, value: {
          position: { ...frame.position, y: root.position.y },
          rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(V.heading(forward)),
        } };
      if (braced)
        return motionFailure("motion.support", "reference", name, "a level entered sole",
          "The referenced sole does not bear on the entry plane.");
    }
    if (entity === platform && name === undefined) placement = frame;
    return frame
      ? { success: true, value: frame }
      : motionFailure(
          "motion.support",
          "reference",
          name ?? entity,
          "a fixed contact frame",
          "The support has no retained stationary placement.",
        );
  }
  const obstacle = crossedSurface(part);
  const crossing = obstacle && retained?.participants?.get(obstacle);
  if (obstacle && (!crossing || !crossing.fixed || !crossing.shapes?.length))
    return motionFailure("motion.support", "reference", obstacle, "a fixed top with measured solids",
      "Crossing clearance needs the obstacle's collision geometry.");
  const input: ISupportInput = {
    ...(crossing && { crossing }),
    row, root, bones, joints, times, end, rig,
    entry: (() => {
      // A transfer with no hold still publishes the landing at its end.
      // Keep that point window alongside the supports just releasing.
      const active = contacts.filter((c) => c.performer === id && (c.start < interval.start ||
        (c.start === interval.start && c.end === interval.start && c.action !== row.action)) &&
        c.end >= interval.start && c.kind !== "grip" && c.kind !== "strike");
      if (active.length) return active;
      let latest = -Infinity;
      for (const c of contacts) if (c.performer === id && c.end <= interval.start &&
          c.kind !== "grip" && c.kind !== "strike" && c.end > latest) latest = c.end;
      return latest > -Infinity
        ? contacts.filter((c) => c.performer === id && c.end === latest &&
            c.kind !== "grip" && c.kind !== "strike")
        : [];
    })(),
    station(target) {
      let frame: Frame;
      let support: Reader.IContact["support"] | undefined;
      if ("kind" in target) {
        if (target.kind === "prop") {
          const found = station?.(target.subject, target.point);
          if (!found) return undefined;
          frame = found;
          support = target;
        } else if (target.kind === "point" && target.normal && target.normal.y > 0 &&
            !target.normal.x && !target.normal.z) {
          if (target.frame === "stature" && rig.stature === undefined)
            return undefined;
          const position = target.frame === "stature" ? V.scale(target.at, rig.stature!) : target.at;
          frame = target.frame === "world" ? { position, rotation: Q.identity() }
            : world({ position, rotation: Q.identity() });
        } else return undefined;
      } else {
        if (target.type === "seat")
          return seatStation(target.seat, rig, bones, station, retained, interval.start);
        const result = resolveFrame(actor, target, coupled && target.type === "proportional" ? surface : locate, rigs, retained);
        if (!result.success) return undefined;
        frame = result.value;
        let source: Target = target;
        while (
          source.type === "offset" || source.type === "proportional" || source.type === "surfacePatch"
        ) {
          if (!("type" in source.of)) return undefined;
          source = source.of;
        }
        if (
          (source.type === "root" || source.type === "site") && source.entity && source.entity !== id
        )
          support = { kind: "prop", subject: source.entity, point: source.type === "site" ? source.site : undefined };
      }
      const norm = Math.hypot(frame.rotation.w, frame.rotation.x, frame.rotation.y, frame.rotation.z);
      if (
        !(V.length(frame.position) <= Number.MAX_VALUE && norm > 0 && norm <= Number.MAX_VALUE)
      )
        return undefined;
      const handle = support?.kind === "prop" && support.point !== undefined ?
        (retained?.actorAffordances?.get(support.subject) ?? retained?.participants?.get(support.subject)?.affordances)
          ?.find((site) => site.id === support.point) : undefined;
      return { frame, support: support ?? { kind: "ground", frame },
        round: handle?.kind === "handle" && handle.symmetry === "round" };
    },
  };
  const floorRise = part.type === "support" && part.props.ends === "standing" &&
    action.standingEntry && (row.entryBase === "lying" ||
      row.entryBase === "seated" ||
      row.entryBase === "kneeling") &&
    (part.props.stances ||
      part.props.contacts?.some((c) => c.effector.type === "foot"));
  const seatedSite = part.type === "support" && part.props.ends === "seated" &&
    part.props.contacts?.length === 3 && !part.props.flights?.length && !part.props.selfContacts?.length &&
    part.props.contacts.some(({ effector, target }) =>
      effector.type === "pelvis" && target && "type" in target && target.type === "site");
  const seatedDirect = part.type === "standUp" || part.type === "scoot" || (part.type === "support" &&
    part.props.contacts?.some(({ target }) => target && "type" in target && target.type === "seat" && !target.contacts?.length));
  let result = floorRise
    ? prepareFloorRise(input, part.props, action.standingEntry!)
    : seatedDirect
    ? prepareSeating(input, part)
    : seatedSite
    ? (() => {
        const seated = prepareSeating(input, part);
        if (seated.success || !seated.errors.every((e) => e.kind === "service"))
          return seated;
        return coupled ? prepareStanceTrack(input, part.props, contacts) : prepareBearings(input, part.props);
      })()
    : part.type === "reachLeg" ? prepareLegReach(input, part)
    : part.type === "footBounce" ? prepareFootBounce(input, part)
    : part.type === "footwork" ? prepareFootwork(input, part.props)
    : part.type === "stepShuffle" ? prepareShuffle(input, part.props)
    : part.type === "stepLunge" ? prepareStepLunge(input, part.props)
    : part.type === "footPlant" || part.type === "footSlide"
      ? prepareFootwork(input, { start: part.props.start, end: part.props.end, steps: [] }, part)
    : braced
      ? prepareBracedSteps(input, part.props, action.parts, retained)
    : coupled ? prepareStanceTrack(input, part.props, contacts) : prepareBearings(input, part.props);
  // When an uncoupled static-foot support fails balance at an authored key
  // (e.g. a deep squat whose rigid trunk pitch puts the CoM just behind the
  // heels), engage the coupled equilibrium stance solver over the same contacts.
  if (!result.success && !floorRise && !coupled && !braced && part.type === "support" &&
      part.props.balance !== "free" && !part.props.flights?.length && part.props.keys?.length &&
      part.props.contacts?.length &&
      result.errors.some((e) => e.kind === "balance")) {
    const balanced = prepareStanceTrack(input, part.props, contacts);
    if (balanced.success) result = balanced;
  }
  if (!result.success) return result;
  const track = result.value;
  return { success: true, value: {
    contacts: track.contacts.filter((c) => c.start <= interval.end)
      .map((c) => c.end <= interval.end ? c : { ...c, end: interval.end }),
    footfalls: track.footfalls.filter((f) => f.filmSecond <= interval.end),
    airborne: track.airborne,
    footSpeed: track.footSpeed,
    knots: [...new Set([interval.start, ...track.knots.filter((t) => t <= interval.end), interval.end])]
      .sort((a, b) => a - b),
    at: track.at,
  } };
}
