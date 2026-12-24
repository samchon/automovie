import {
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { appendPlacementKeys } from "./appendPlacementKeys";
import { handleWraps } from "./handleWraps";
import { heldFrame } from "./heldFrame";
import { prepareApproach } from "./prepareApproach";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";
import { selectLiftGrip } from "./selectLiftGrip";

export function preparePlacement(
  context: ICustodyAction,
  hold: IHold,
  request: Extract<IHumanAction.Part, { type: "custodyPlace" }>["props"],
): IAutoMovieResult<IPlacement, IAutoMovieCompilerFinding, null> {
  const { row, times, props, rigs, base, arms } = context;
  const { prop, target, via, support, side } = request;
  const start = times.get(request.start);
  const time = times.get(request.time);
  const release = times.get(request.holdEnd ?? request.time);
  const end = times.get(request.end);
  if (start !== undefined && time !== undefined && release !== undefined && end !== undefined &&
      row.interval.start <= start && start < time && time <= release && release <= end && end <= row.interval.end) {
    // Ordered placement clock.
  } else return motionFailure("motion.custody", "timing", prop,
    "an ordered approach, settlement, release and withdrawal", "The placement clock is incomplete or reversed.");
  const leadIndex = hold.grips.findIndex(
    (g) => g.side === side && g.start <= start,
  );
  const lead = leadIndex >= 0 ? hold.grips[leadIndex] : undefined;
  const enteredSupport = support && hold.grips.find((g) =>
    g.side === support.side && g.site === support.site && g.start <= start);
  const joiningSupport = support && !enteredSupport && support.side !== side &&
    support.start !== undefined && times.get(support.start) === start && row.entry < start;
  if (
    !lead ||
    (support &&
    (support.side === side ||
    (!enteredSupport &&
    !joiningSupport)))
  )
    return motionFailure("motion.custody", "reference", prop,
      "the named grips before the approach", "The placing hand or supporting handle is absent.");
  const slab = request.freedom && request.freedom !== "preferred" && request.freedom.type === "slab"
    ? request.freedom
    : undefined;
  if (target.type === "wear" || request.bond || request.through || request.keep || request.recourse?.length ||
      request.upright || request.attitude !== undefined ||
      (request.freedom &&
        request.freedom !== "preferred" &&
        request.freedom.type !== "fixed" &&
        !slab) ||
      (slab &&
        (target.type !== "rest" ||
        slab.turn ||
        slab.bias !== undefined ||
        (slab.of &&
        slab.of.type !== "world"))) ||
      (support && (support.freedom.type !== "fixed" ||
        (support.start !== undefined && times.get(support.start) !== start) ||
        (support.end !== undefined && times.get(support.end) !== release))))
    return motionFailure("motion.custody", "service", prop,
      "a rigid placement with simultaneous release", "The destination needs another support or clearance law.");
  if (target.type === "rest" && context.moving(target.on)) return motionFailure("motion.custody", "service", prop,
    "a stationary destination", "The prop would need a moving support after release.");
  const { setback, retreat = setback } = request;
  if (
    typeof setback !== "number" ||
    typeof retreat !== "number" ||
    setback < 0 ||
    retreat < 0
  )
    return motionFailure("motion.custody", "service", prop, "an approach and a retreat in metres, 0 or more",
      "The placement states a proportional or negative distance.");
  const owner = base(row.performer, { filmSecond: start });
  let entry = owner && heldFrame(hold, owner, start, rigs);
  if (!owner || !entry) return motionFailure("motion.custody", "reference", prop,
    "a posed hand before placement", "The held frame cannot be read.");
  let landing: Frame;
  if (target.type === "mount") {
    const carrier = props.declarations.find(
      (item) => item.id === target.entity,
    );
    const socket = props.sites.get(target.entity)?.get(target.site);
    if (!carrier || !socket) return motionFailure("motion.custody", "reference", target.site,
      "an oriented socket on the destination", "The mounting frame is missing.");
    // Earlier and later joint drives need not move the socket during this
    // approach. Bind its actual pose once when the whole window is at rest.
    const drive = props.drives?.has(carrier.id) ? props.drives : undefined;
    const restingMount = carrier.mounted &&
      context.mountRests?.(carrier.id, target.site, start, end);
    if (carrier.id === prop || carrier.held || carrier.worn || carrier.mate ||
        (carrier.mounted && !restingMount) ||
        carrier.tracks?.length || (drive &&
          !drive.rests?.(carrier.id, target.site, { start, end })))
      return motionFailure("motion.custody", "service", carrier.id, "a stationary independent carrier",
        "Seating on a moving support needs a tracked approach.");
    let frame: Frame | undefined;
    if (restingMount) {
      const resolved = context.resolve(
        { type: "site", entity: carrier.id, site: target.site },
        entry,
        prop,
        owner,
        time,
      );
      if (!resolved.success) return resolved;
      frame = resolved.value;
    } else {
      frame = drive ? drive.at(carrier.id, target.site, { filmSecond: time }, carrier.frame)
        : Rigid.prepareCompose(carrier.frame)(socket);
    }
    if (!frame) return motionFailure("motion.custody", "reference", target.site,
      "the socket at settlement", "The driven mount cannot be observed.");
    landing = frame;
  } else {
    const result = context.resolve(target.on, entry, prop, owner, time);
    if (!result.success) return result;
    landing = result.value;
  }
  const site: Frame | undefined = via === undefined
    ? undefined
    : props.sites.get(prop)?.get(via);
  if (via !== undefined && !site) return motionFailure("motion.custody", "reference", via,
    "a measured placement site", "The held prop has no such socket.");
  if (slab) {
    // Project the entered site rotation onto the allowed spins, or apply the
    // coupled slab yaw solved during grasp preparation when present. Keeping
    // the site's position fixed preserves an off-centre contact after yaw.
    const axis = Q.rotateVector(
      slab.of?.type === "world" ? slab.of.transform.rotation : landing.rotation,
      slab.normal,
    );
    const length = V.length(axis);
    // Detect overflow in vector length arithmetic.
    if (length > 0 && length !== Infinity) {
      // Valid nonzero slab normal.
    } else return motionFailure("motion.custody", "parameter", prop, "a nonzero finite slab normal",
      "The resting face has no rotation axis.");
    const coupledYaw = context.solvedSpins?.get(request);
    if (coupledYaw !== undefined) {
      const turnAxis = Q.prepareAxisAngle(V.scale(axis, 1 / length));
      landing =
        { ...landing, rotation: Q.multiply(turnAxis(coupledYaw), landing.rotation) };
    } else {
      const entered = site
        ? Q.multiply(entry.rotation, site.rotation)
        : entry.rotation;
      const spin = Geometry.prepareSwingTwistComponent(axis)(
        Q.multiply(entered, Q.inverse(landing.rotation)),
      );
      if (spin)
        landing = { ...landing, rotation: Q.multiply(spin, landing.rotation) };
    }
  }
  const pose: Frame = site ? Rigid.prepareParent(site)(landing) : landing;
  const direction = Q.rotateVector(
    landing.rotation,
    request.approach ?? { x: 0, y: -1, z: 0 },
  );
  let refinedLocal: Frame | undefined;
  if (!hold.paths.length && hold.grips.length === 1 && !support && !request.stages?.length &&
      props.declarations.find((item) => item.id === prop)?.held !== undefined) {
    const affordance = props.participants?.get(prop)?.affordances?.find(
      (s) => s.id === lead.site,
    );
    const rig = rigs.get(row.performer);
    const gripSite = rig?.sites.get(side === "left" ? "gripLeft" : "gripRight");
    const fit = rig?.skeleton && rig.human
      ? prepareLimbFit(rig, `${side}Arm`)
      : null;
    const atLand = base(row.performer, { filmSecond: time });
    const elbowIndex = Index[`${side}LowerArm`];
    const middle = atLand?.bones?.[elbowIndex];
    if (affordance?.kind === "handle" && affordance.symmetry !== "none" &&
        rig?.skeleton && gripSite && fit && atLand?.bones && middle) {
      const parent = Rigid.prepareParent(gripSite.frame);
      const landPose = atLand.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const bend = Rigid.preparePoint(atLand.root)(middle.worldPosition);
      // Setback and withdrawal are independent. The hand must keep its
      // attachment attitude through the latter even after a direct approach.
      const offset = (distance: number): Frame => ({
        position: V.subtract(pose.position, V.scale(direction, distance)),
        rotation: pose.rotation,
      });
      const shoulderPos = atLand.bones[Index[`${side}UpperArm`]]?.worldPosition;
      const elbowStepLimit = shoulderPos
        ? 0.25 * V.distance(shoulderPos, middle.worldPosition)
        : Infinity;
      // Both spans run on the same line. Sample outwards from the landing
      // and include both endpoints, even when only one span is nonzero.
      const checkPoses: Frame[] = [pose];
      const hand = atLand.bones[Index[`${side}Hand`]];
      const reach = shoulderPos && hand ? V.distance(shoulderPos, middle.worldPosition) +
        V.distance(middle.worldPosition, hand.worldPosition) : 0;
      let previous = 0;
      for (
        const distance of
        [Math.min(setback, retreat), Math.max(setback, retreat)]
      ) {
        if (distance === previous) continue;
        const span = distance - previous;
        const count = elbowStepLimit > 0 && distance <= 2 * reach
          ? Math.max(1, Math.ceil(span / elbowStepLimit))
          : 1;
        for (let i = 1; i < count; ++i)
          checkPoses.push(offset(previous + span * (i / count)));
        checkPoses.push(offset(distance));
        previous = distance;
      }
      const fitsCandidate = (local: Frame): boolean => {
        let prevElbow: Frame["position"] | undefined;
        for (const frame of checkPoses) {
          const wrist = parent(Rigid.prepareCompose(frame)(local));
          const solved = fit(
            atLand.root,
            landPose,
            atLand.bones!,
            {
              point: wrist.position,
              rotation: wrist.rotation,
              bend,
              reach: "exact",
              contact: gripSite.frame.position,
            },
            row.action,
          );
          if (!solved.success) return false;
          const cur = solved.value.bones[elbowIndex]?.worldPosition;
          if (cur) {
            const worldElbow = Rigid.preparePoint(atLand.root)(cur);
            if (prevElbow && V.distance(prevElbow, worldElbow) > elbowStepLimit)
              return false;
            prevElbow = worldElbow;
          }
        }
        return true;
      };
      if (!fitsCandidate(lead.local)) {
        let candidates: Frame[];
        if (affordance.symmetry === "round") {
          const shoulder = atLand.bones[Index[`${side}UpperArm`]];
          const worldHandle = Rigid.prepareCompose(pose)(lead.local);
          const aim = shoulder ? Rigid.prepareRelative(worldHandle)({
            position: Rigid.preparePoint(atLand.root)(shoulder.worldPosition), rotation: atLand.root.rotation,
          }).position : { x: 0, y: 1, z: 0 };
          const baseDeg = Math.atan2(aim.z, aim.y) / Q.DEG2RAD;
          const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
          candidates = [baseDeg, baseDeg + 180, baseDeg + 90, baseDeg - 90].map((
            deg,
          ) => ({
            position: lead.local.position, rotation: Q.multiply(lead.local.rotation, roll(deg)),
          }));
        } else if (affordance.symmetry === "half") {
          candidates = [
            { position: lead.local.position, rotation: Q.multiply(lead.local.rotation, { x: 1, y: 0, z: 0, w: 0 }) },
            ...handleWraps(side, lead.local),
          ];
        } else {
          // An unprofiled station supplies a centre and face, without a
          // shaft to roll around. Oppose that face at the measured centre.
          candidates = handleWraps(side, lead.local, {
            world: Rigid.prepareCompose(pose)(lead.local), elbow: bend,
          });
        }
        for (const candidate of candidates) {
          if (fitsCandidate(candidate)) {
            hold.grips[leadIndex] = { ...lead, local: candidate };
            refinedLocal = candidate;
            entry = heldFrame(hold, owner, start, rigs) ?? entry;
            break;
          }
        }
      }
    }
  }
  const stages = prepareHeldStages(
    context,
    owner,
    prop,
    entry,
    start,
    request.stages,
  );
  if (!stages.success) return stages;
  const path = appendPlacementKeys(
    "motion.custody",
    stages.value,
    time,
    pose,
    direction,
    setback,
  );
  if (!path.success) return path;
  if (release > time) stages.value.push({ time: release, pose });
  if (joiningSupport && support) {
    const raw = props.sites.get(prop)?.get(support.site);
    const rig = rigs.get(row.performer);
    const supportSocket = rig?.sites.get(
      support.side === "left" ? "gripLeft" : "gripRight",
    );
    if (
      !raw ||
      !rig ||
      !supportSocket ||
      supportSocket.bone !== `${support.side}Hand`
    )
      return motionFailure("motion.custody", "reference", support.site,
        "an oriented supporting handle on the prop", "The supporting handle or grip socket is missing.");
    const affordance = props.participants?.get(prop)?.affordances?.find(
      (s) => s.id === support.site,
    );
    const opposed = affordance?.kind === "handle" &&
      affordance.symmetry === "none";
    const choice = opposed
      ? selectLiftGrip(
          context,
          rig,
          support.side,
          owner,
          supportSocket.frame,
          raw,
          stages.value,
          false,
          undefined,
          true,
        )
      : undefined;
    if (
      choice?.status === "missingEvidence" &&
      rig.human &&
      rig.skeleton &&
      rig.resolve
    )
      return motionFailure("motion.custody", "reference", choice.target, "complete bones for supporting grip",
        choice.reason, ["support", "site"]);
    if (
      choice?.status === "undecided" &&
      rig.human &&
      rig.skeleton &&
      rig.resolve
    )
      return motionFailure("motion.custody", "reach", support.site, "a supporting grip throughout placement",
        `No opposed grip reaches the supporting handle (${choice.reason}).`, ["support", "site"]);
    const supportHandle = choice?.status === "admitted" ? choice.handle : raw;
    const approached = prepareApproach(
      context,
      support.side,
      row.entry,
      start,
      Rigid.prepareCompose(entry)(supportHandle),
      owner,
      choice?.status === "admitted" ? choice.poses[0] : undefined,
    );
    if (!approached.success) return approached;
    hold.grips.push({
      side: support.side,
      site: support.site,
      local: supportHandle,
      start,
      end: release,
    });
  }
  let carry: IHold["paths"][number]["carry"];
  if (
    !hold.paths.length &&
    !request.stages?.length &&
    !support &&
    hold.grips.length === 1 &&
    setback > 0 &&
    stages.value.length >= 3
  ) {
    const rig = rigs.get(row.performer);
    const gripSite = rig?.sites.get(side === "left" ? "gripLeft" : "gripRight");
    const fit = rig?.skeleton && rig.human
      ? prepareLimbFit(rig, `${side}Arm`)
      : null;
    const setbackKey = stages.value[1]!;
    const atSetback = base(row.performer, { filmSecond: setbackKey.time });
    const middle = atSetback?.bones?.[Index[`${side}LowerArm`]];
    const activeLead = hold.grips[leadIndex]!;
    if (
      rig?.skeleton &&
      gripSite &&
      fit &&
      atSetback?.bones &&
      middle &&
      setbackKey.time > start
    ) {
      const wrist = Rigid.prepareParent(gripSite.frame)(
        Rigid.prepareCompose(setbackKey.pose)(activeLead.local),
      );
      const solved = fit(
        atSetback.root,
        atSetback.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
        atSetback.bones,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          bend: Rigid.preparePoint(atSetback.root)(middle.worldPosition),
          reach: "exact",
          contact: gripSite.frame.position,
        },
        row.action,
      );
      if (solved.success)
        carry = {
          start, end: setbackKey.time,
          opening: owner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
          closure: solved.value.pose,
        };
    }
  }
  const moved = prepareHoldPath(hold, row, stages.value, false, base, carry);
  if (!moved.success) return moved;
  if (retreat > 0 && release === end) return motionFailure("motion.custody", "timing", request.end,
    "positive time to withdraw", "The hand cannot retreat instantaneously.");
  if (end > release) {
    for (const grip of hold.grips) {
      const from: Frame = Rigid.prepareCompose(pose)(grip.local);
      const to: Frame = {
        position: V.subtract(from.position, V.scale(direction, retreat)),
        rotation: from.rotation,
      };
      const read = prepareRigidPath([
        { time: release, pose: from },
        { time: end, pose: to },
      ])!;
      arms.push({
        performer: row.performer,
        side: grip.side,
        action: row.action,
        start: release,
        end,
        at: (instant) => read(instant.filmSecond),
      });
    }
  }
  const mount = target.type === "mount"
    ? {
        carrier: target.entity,
        site: target.site,
        frame: Rigid.prepareRelative(landing)(pose),
      }
    : undefined;
  return { success: true, value: { time: release, pose, mount, refinedLocal } };
}

interface IPlacement extends IFrameKey {
  readonly mount?: { carrier: string; site: string; frame: Frame };
  readonly refinedLocal?: Frame;
}
