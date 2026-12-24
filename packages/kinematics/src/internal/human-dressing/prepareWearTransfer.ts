import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareGripGoals } from "../human-action/prepareGripGoals";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IArmTrack } from "../human-custody/IArmTrack";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IHold } from "../human-custody/IHold";
import { gripFrame } from "../human-custody/gripFrame";
import { prepareApproach } from "../human-custody/prepareApproach";
import { prepareHeldStages } from "../human-custody/prepareHeldStages";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import type { IArmSwivelKey } from "../human-goals/IArmSwivelKey";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { motionFailure } from "../motion/motionFailure";
import type { IWearRequest } from "./IWearRequest";
import type { IWearTransfer } from "./IWearTransfer";
import { prepareWearPath } from "./prepareWearPath";
import { prepareWearSeat } from "./prepareWearSeat";
import { wearContactPart } from "./wearContactPart";
import { wearDistances } from "./wearDistances";
import { wearFrame } from "./wearFrame";
import { wearSeatTurns } from "./wearSeatTurns";

export function prepareWearTransfer(
  context: IGoalContext,
  row: Reader.IAction,
  part: IWearRequest,
  custody: readonly Reader.ICustody[],
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IWearTransfer, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { side, stages } = part.props;
  const { rigs, props, base, terminal } = context;
  const place = part.type === "custodyPlace" ? part.props : part.props.place;
  const prop = part.type === "custodyPlace"
    ? part.props.prop
    : part.props.target.entity;
  const declaration = prop === undefined
    ? undefined
    : context.declarations.get(prop);
  if (prop === undefined || !declaration || declaration.soft || declaration.tracks?.length ||
      declaration.fixed || declaration.mounted || declaration.mate || place?.target.type !== "wear")
    return motionFailure("motion.dressing", "service", prop ?? null, "a rigid wearable prop",
      "A moving mechanism, fixed attachment or textile cannot use a rigid wear transfer.");
  if (
    place.bond ||
    (place.freedom &&
    place.freedom !== "preferred" &&
    place.freedom.type !== "fixed")
  )
    return motionFailure("motion.dressing", "service", prop, "a rigid seat with no additional constraint",
      place.bond ? "The tie has no continuous slack bound after placement." :
        "The attachment needs an additional orientation solve.");
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = part.props.start === undefined
    ? row.entry
    : times.get(part.props.start);
  const close = part.type === "gripOn" ? times.get(part.props.time) : start;
  const time = part.type === "custodyPlace"
    ? times.get(part.props.time)
    : part.props.release === undefined
      ? undefined
      : times.get(part.props.release);
  const release = part.type === "custodyPlace" && part.props.holdEnd !== undefined
    ? times.get(part.props.holdEnd)
    : time;
  const end = part.type === "custodyPlace"
    ? times.get(part.props.end)
    : part.props.back === undefined
      ? release
      : times.get(part.props.back);
  if (start === undefined || close === undefined || time === undefined || release === undefined || end === undefined ||
      row.interval.start > start || start > close || close >= time || time > release ||
      release > end || end > row.interval.end || end > terminal ||
      (part.type === "gripOn" &&
        (close === start ||
        (part.props.back !== undefined &&
        end === release))))
    return motionFailure("motion.dressing", "timing", prop, "ordered reach, grip, seating, release and return",
      "The dressing clock is incomplete, reversed or outside the action.");
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const matches = custody.filter((item) => item.prop === prop &&
    item.interval.start <= close && item.interval.end > close);
  const previous = matches[0];
  if (!previous || matches.length !== 1 || previous.moving || previous.interval.end !== terminal ||
      custody.some((item) => item !== previous && item.prop === prop && item.interval.end > close))
    return motionFailure("motion.dressing", "conflict", prop, "one continuing rigid attachment",
      "The prop has no unique attachment or another transfer already uses it.");
  const owner = base(performer, { filmSecond: close });
  if (!owner) return motionFailure("motion.dressing", "reference", performer, "a posed hand at pickup",
    "The placing performer has no entry pose.");
  const tracks: IArmTrack[] = [];
  const binding: ICustodyAction = {
    row,
    times,
    arms: tracks,
    props,
    rigs,
    base,
    moving: (target) => target.type !== "world",
    resolve: (target, _entry, _prop, actor, second) =>
      wearFrame(context, actor, { filmSecond: second }, target, previous),
  };
  let pickup: Reader.ICustody | undefined;
  let grip: Reader.IContact | undefined;
  let entry: Frame;
  let local: Frame;
  let back: Frame | undefined;
  if (part.type === "gripOn") {
    const p = part.props;
    const handle = p.target.type === "site" &&
      props.sites.get(prop)?.get(p.target.site);
    if (!handle || p.target.type !== "site" || p.target.along || p.take || p.grip || p.digits ||
        p.offset || p.use || p.elbow || p.beneath || p.recourse?.length || p.carrierRecourse?.length ||
        p.arrive === "moving" || (p.freedom && p.freedom.type !== "fixed") ||
        (p.along !== undefined && p.along !== 0.5))
      return motionFailure("motion.dressing", "service", prop, "a temporary centred grip at a measured handle",
        "The pickup cannot bind a single rigid grip.");
    if (!previous.bone || previous.site !== previous.bone || previous.interval.start > start ||
        custody.some((item) => item.carrier === performer && item.site === socket &&
          item.interval.start < end && item.interval.end > start))
      return motionFailure("motion.dressing", "conflict", prop, "a worn prop and a free hand",
        "The requested pickup is not available throughout the approach.");
    const original = wearFrame(
      context,
      owner,
      { filmSecond: close },
      { type: "worn", prop },
      previous,
    );
    if (!original.success) return original;
    entry = original.value;
    local = handle;
    const approach = prepareApproach(
      binding,
      side,
      start,
      close,
      Rigid.prepareCompose(entry)(local),
    );
    if (!approach.success) return approach;
    back = approach.value;
    pickup = { prop, carrier: performer, site: socket, bone: side === "left" ? "leftHand" : "rightHand",
      moving: false, frame: Rigid.inverse(local), interval: { start: close, end: release } };
    grip = { performer, action, counterpart: prop, part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip", start: close, end: release,
      support: { kind: "prop", subject: prop, point: p.target.site } };
  } else {
    const p = part.props;
    if (
      p.support ||
      p.keep ||
      p.through ||
      p.recourse?.length ||
      p.upright !== undefined ||
      p.attitude !== undefined
    )
      return motionFailure("motion.dressing", "service", prop, "one fixed grip and an independent seat",
        "The placement requires a supporting hand, clearance, recourse or attitude solve.");
    const hand = gripFrame(rigs, owner, side);
    if (
      !hand ||
      previous.carrier !== performer ||
      previous.site !== socket ||
      previous.bone !== side + "Hand"
    )
      return motionFailure("motion.dressing", "reference", prop, "the named hand holding the prop",
        "The requested hand has no measured grip on this prop.");
    const carried = held?.get(prop);
    const path = carried?.paths.at(-1);
    if ((path && path.stop > close) || (carried && carried.grips.length !== 1))
      return motionFailure("motion.dressing", "conflict", prop, "one completed carry",
        "Another trajectory or supporting grip still controls the wearable.");
    entry =
      path ? path.at(close, owner) : Rigid.prepareCompose(hand)(previous.frame);
    local = Rigid.inverse(previous.frame);
  }
  const distances = wearDistances(part);
  if (!distances.success) return distances;
  const [setback, retreat] = distances.value;
  if (retreat > 0 && end === release) return motionFailure("motion.dressing", "timing", prop,
    "positive withdrawal time", "The requested retreat cannot occur at one instant.");
  const path = prepareHeldStages(binding, owner, prop, entry, close, stages);
  if (!path.success) return path;
  const bound = prepareWearSeat(
    context,
    performer,
    previous,
    place.target,
    place.via,
    time,
    release,
  );
  if (!bound.success) return bound;
  let seat = bound.value;
  // Gate wear-seat rotation strictly on declared symmetry (round/half affordance
  // or explicit use.round from the preceding pickup). Directional wearables with
  // symmetry: "none" are never spun.
  const carriedHold = part.type === "custodyPlace"
    ? held?.get(prop)
    : undefined;
  const viaAffordance = place.via === undefined
    ? undefined
    : props.participants?.get(prop)?.affordances?.find(
        (a) => a.id === place.via,
      );
  const wearSymmetry = viaAffordance?.kind === "handle"
    ? viaAffordance.symmetry
    : undefined;
  const roundWear = wearSymmetry === "round" || carriedHold?.round === true;
  const halfWear = wearSymmetry === "half";
  if (part.type === "custodyPlace" && (!place.freedom ||
    place.freedom === "preferred") && (roundWear ||
    halfWear) &&
      place.target.on.type === "site" && !place.target.offset && !place.target.seat) {
    const rig = rigs.get(performer);
    const gripSite = rig?.sites.get(socket);
    const fit = rig?.skeleton && rig.human
      ? prepareLimbFit(rig, `${side}Arm`)
      : null;
    const atSeat = base(performer, { filmSecond: time });
    const middle = atSeat?.bones?.[Index[`${side}LowerArm`]];
    const shoulder = atSeat?.bones?.[Index[`${side}UpperArm`]];
    if (rig?.skeleton && gripSite && fit && atSeat?.bones && middle && shoulder) {
      const parent = Rigid.prepareParent(gripSite.frame);
      const seatPose = atSeat.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const bend = Rigid.preparePoint(atSeat.root)(middle.worldPosition);
      const fitsSeat = (landing: Frame): boolean => {
        const wrist = parent(Rigid.prepareCompose(landing)(local));
        return fit(
          atSeat.root,
          seatPose,
          atSeat.bones!,
          {
            point: wrist.position,
            rotation: wrist.rotation,
            bend,
            reach: "exact",
            contact: gripSite.frame.position,
          },
          action,
        ).success;
      };
      if (!fitsSeat(seat.landing)) {

        const viaSocket = place.via === undefined
          ? undefined
          : props.sites.get(prop)?.get(place.via);
        const wearer = seat.carrier === performer
          ? atSeat
          : base(seat.carrier, { filmSecond: time });
        const anchorBone = wearer?.bones?.[Index[seat.bone]];
        const anchorWorld = wearer &&
          anchorBone &&
          Rigid.prepareCompose(wearer.root)(Rigid.bone(anchorBone));
        if (anchorWorld) {
          const opposedDest: Frame = {
            position: seat.destination.position,
            rotation: Q.multiply(seat.destination.rotation, {
              x: 0,
              y: 0,
              z: 1,
              w: 0,
            }),
          };
          const gripInVia = viaSocket
            ? Rigid.prepareRelative(viaSocket)(local).position
            : local.position;
          const shoulderWorld = Rigid.preparePoint(atSeat.root)(
            shoulder.worldPosition,
          );
          for (
            const spunGoal of
            wearSeatTurns(opposedDest, gripInVia, shoulderWorld, roundWear)
          ) {
            const landing: Frame = viaSocket
              ? Rigid.prepareParent(viaSocket)(spunGoal)
              : spunGoal;
            if (!fitsSeat(landing)) continue;
            const frame = Rigid.prepareRelative(anchorWorld)(landing);
            const boneIndex = Index[seat.bone];
            seat = {
              ...seat, frame, landing,
              at(sample, actor) {
                const wearer = actor.id === seat.carrier ? actor : base(seat.carrier, sample);
                const joint = wearer?.bones?.[boneIndex];
                return wearer && joint && Rigid.prepareCompose(Rigid.prepareCompose(wearer.root)(Rigid.bone(joint)))(frame);
              },
            };
            break;
          }
        }
      }
    }
  }
  const bearingPart = wearContactPart(rigs.get(seat.carrier)!, seat.bone);
  if (!bearingPart || (seat.carrier === performer &&
      (bearingPart === side + "Hand" ||
        bearingPart === side + "LowerArm" ||
        bearingPart === side + "UpperArm")))
    return motionFailure("motion.dressing", "conflict", seat.bone, "an independent wearer contact",
      "The attachment has no independent bearing part.");
  const approach: Vector = part.type === "custodyPlace" && part.props.approach
    ? part.props.approach
    : { x: 0, y: -1, z: 0 };
  if (V.length(approach) !== 1) return motionFailure("motion.dressing", "range", prop,
    "a unit approach in the wear frame", "The approach would change the declared distances.");
  const direction: Vector = Q.rotateVector(seat.destination.rotation, approach);
  const move = prepareWearPath(
    path.value,
    time,
    seat.landing,
    direction,
    setback,
  );
  if (!move.success) return move;
  const exit = time !== release &&
    base(performer, { filmSecond: release, side: "left" });
  const final = time === release
    ? seat.landing
    : exit && seat.at({ filmSecond: release, side: "left" }, exit);
  if (!final) return motionFailure("motion.dressing", "reference", seat.carrier,
    "a posed wearer at release", "The final seat cannot be read.");
  const gripAt = (
    instant: Reader.IInstant,
    actor: Reader.ISubject,
  ): Frame | null => {
    const pose = instant.filmSecond < time
      ? move.value(instant.filmSecond)
      : seat.at(instant, actor);
    return pose ? Rigid.prepareCompose(pose)(local) : null;
  };
  let solvedBend: IArmTrack["bend"];
  let solvedCollar: IArmTrack["collar"];
  const dresserRig = rigs.get(performer);
  const gripSite = dresserRig?.sites.get(socket);
  const fitArm = dresserRig?.skeleton && dresserRig.human
    ? prepareLimbFit(dresserRig, `${side}Arm`)
    : null;
  if (dresserRig?.skeleton && dresserRig.resolve && gripSite && fitArm) {
    const toWrist = Rigid.prepareParent(gripSite.frame);
    const elbowIdx = Index[`${side}LowerArm`];
    const sampleTimes = new Set<number>([time]);
    for (const k of path.value) {
      if (k.time > close && k.time <= release) sampleTimes.add(k.time);
    }
    if (release > time) sampleTimes.add(release);
    const orderedTimes = [...sampleTimes].sort((a, b) => a - b);
    let anyFail = false;
    const swivelKeys: IArmSwivelKey[] = [];
    for (const t of orderedTimes) {
      const instant: Reader.IInstant = t === release && release > time
        ? { filmSecond: t, side: "left" }
        : { filmSecond: t };
      const actor = base(performer, instant) ??
        base(performer, { filmSecond: t });
      if (!actor?.bones?.[elbowIdx]) continue;
      const g = gripAt(instant, actor);
      if (!g) continue;
      const w = toWrist(g);
      const ok = fitArm(
        actor.root,
        actor.motion?.pose ?? { skeleton: dresserRig.skeleton.id, root: null, joints: [] },
        actor.bones,
        {
          point: w.position,
          rotation: w.rotation,
          bend: Rigid.preparePoint(actor.root)(
            actor.bones[elbowIdx]!.worldPosition,
          ),
          reach: "exact",
          contact: gripSite.frame.position,
        },
        action,
      ).success;
      if (!ok) anyFail = true;
      swivelKeys.push({
        instant,
        owner: actor,
        wrist: () => ({ success: true, value: w }),
        contact: gripSite.frame.position,
      });
    }
    if (anyFail && swivelKeys.length > 0) {
      let solved = solveArmSwivelConstraint({
        rig: dresserRig,
        row,
        side,
        keys: swivelKeys,
      });
      const { share } = Sampling.prepareMinimumJerk();
      const firstKey = orderedTimes[0] ?? time;
      const rampEnd = Math.max(close + 1e-6, firstKey);
      const collarScale = (t: number): number => {
        if (t <= close) return 0;
        if (t >= rampEnd) return 1;
        return share((t - close) / (rampEnd - close));
      };
      let collarSolved: { readonly flexion: number; readonly abduction: number } | undefined;
      if (!solved.success) {
        const collarBone = `${side}Shoulder` as const;
        const collarJoint = dresserRig.skeleton.bones.find(
          (item) => item.bone === collarBone,
        );
        const collarRange = collarJoint?.constraint ?? Range[collarBone];
        const skeletonId = dresserRig.skeleton.id;
        const resolve = dresserRig.resolve;
        if (collarJoint && collarRange?.flexion && collarRange.abduction) {
          const scales = new Map<Reader.ISubject, number>();
          for (const k of swivelKeys)
            scales.set(k.owner, collarScale(k.instant.filmSecond));
          const withCollar = solveArmSwivelConstraint({
            rig: dresserRig,
            row,
            side,
            keys: swivelKeys,
            extra: {
              seed: [0, 0],
              project: ([f, a]) => [
                Math.max(
                  collarRange.flexion!.min,
                  Math.min(collarRange.flexion!.max, f!),
                ),
                Math.max(
                  collarRange.abduction!.min,
                  Math.min(collarRange.abduction!.max, a!),
                ),
              ],
              applyPose: (actor, [f, a]) => {
                const s = scales.get(actor) ?? 1;
                const fl = f! * s;
                const ab = a! * s;
                const basePose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
                if (fl === 0 && ab === 0 && actor.bones)
                  return { pose: basePose, bones: actor.bones };
                const adjusted: IAutoMoviePose = {
                  ...basePose,
                  joints: [
                    ...basePose.joints.filter((j) => j.bone !== collarBone),
                    { bone: collarBone, flexion: fl, abduction: ab, twist: 0 },
                  ],
                };
                return { pose: adjusted, bones: resolve(adjusted) };
              },
            },
          });
          if (withCollar.success) {
            solved = withCollar;
            if (withCollar.value.extra.length === 2 &&
                (withCollar.value.extra[0] !== 0 ||
                  withCollar.value.extra[1] !== 0)) {
              collarSolved =
                { flexion: withCollar.value.extra[0]!, abduction: withCollar.value.extra[1]! };
            }
          }
        }
      }
      if (solved.success) {
        const swivelDeg = solved.value.swivelDegrees;
        solvedBend = (_instant, actor, gripFrame) =>
          rotateSwivelPole(actor, side, toWrist(gripFrame).position, swivelDeg);
        if (collarSolved) {
          solvedCollar = (instant) => {
            const s = collarScale(instant.filmSecond);
            return s === 0 ? undefined : { flexion: collarSolved.flexion * s, abduction: collarSolved.abduction * s };
          };
        }
      }
    }
  }
  tracks.push({
    performer,
    action,
    side,
    start: close,
    end: release,
    ...(solvedBend ? { bend: solvedBend } : {}),
    ...(solvedCollar ? { collar: solvedCollar } : {}),
    at: gripAt,
  });
  if (end > release) {
    const from: Frame = Rigid.prepareCompose(final)(local);
    const returned = back && base(performer, { filmSecond: end, side: "left" });
    if (back && !returned) return motionFailure("motion.dressing", "reference", performer,
      "a return pose", "The hand cannot return to the entered posture.");
    const relative = Q.multiply(
      final.rotation,
      Q.inverse(seat.landing.rotation),
    );
    const to: Frame = back && returned
      ? Rigid.prepareCompose(returned.root)(back)
      : {
          position: V.subtract(
            from.position,
            V.scale(Q.rotateVector(relative, direction), retreat),
          ),
          rotation: from.rotation,
        };
    const withdraw = prepareRigidPath([
      { time: release, pose: from },
      { time: end, pose: to },
    ])!;
    tracks.push({
      performer,
      action,
      side,
      start: release,
      end,
      ...(solvedBend ? { bend: solvedBend } : {}),
      ...(solvedCollar ? { collar: solvedCollar } : {}),
      at: (instant) => withdraw(instant.filmSecond),
    });
  }
  const goals = prepareGripGoals(tracks, rigs);
  if (!goals.success) return goals;
  const arms: IGoalTrack[] = goals.value.map((goal): IGoalTrack =>
    goal.start !== close
      ? goal
      : {
          ...goal,
          held: prop,
          at(instant, actor) {
            const result = goal.at(instant, actor);
            return result.success && !result.value
              ? motionFailure(
                  "motion.dressing",
                  "reference",
                  seat.carrier,
                  "a posed wearer throughout the hold",
                  "The attachment lost its carrier.",
                )
              : result;
          },
        },
  );
  const on = place.target.on;
  const region = on.type === "site" && Object.hasOwn(K.HUMANOID_SURFACE_REGION_TABLE, on.site)
    ? on.site as AutoMovieHumanoidRegion
    : undefined;
  return {
    success: true,
    value: {
      previous,
      pickup,
      grip,
      arms,
      worn: {
        prop,
        carrier: seat.carrier,
        site: seat.bone,
        bone: seat.bone,
        moving: false,
        frame: seat.frame,
        interval: { start: release, end: terminal },
      },
      bearing: {
        performer: seat.carrier,
        action,
        counterpart: prop,
        part: bearingPart,
        region,
        start: time,
        end: terminal,
        kind: "bear",
        load: 0,
        support: { kind: "prop", subject: prop, point: place.via },
      },
    },
  };
}
