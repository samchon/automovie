import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { bindPowerDigits } from "../human-power-grip/bindPowerDigits";
import { curlPowerDigit } from "../human-power-grip/curlPowerDigit";
import { motionFailure } from "../motion/motionFailure";
import type { IHandJoinings } from "./IHandJoinings";
import { digitChains } from "./digitChains";
import { handPreset } from "./handPreset";
import { joinHands } from "./joinHands";
import { jointAngles } from "./jointAngles";
import type { prepareHandKeys } from "./prepareHandKeys";

/** Fit in the displayed wrist frame once, then carry only angle curves into playback. */
export function prepareClosure(
  context: IGoalContext,
  row: Reader.IAction,
  part: Extract<IHumanAction.Part, { type: "handClose" }>,
  times: ReadonlyMap<string, number>,
  start: number,
  entered: readonly IAutoMovieJointPose[],
  bound: ReturnType<typeof bindPowerDigits>,
  contacts: Reader.IContact[],
  joinings: IHandJoinings,
): ReturnType<typeof prepareHandKeys> {
  if (!bound.success) return bound;
  const { performer, action } = row;
  const { side, target, open, end, fingers } = part.props;
  const close = times.get(part.props.start), terminal = times.get("end");
  const release = end === undefined ? terminal : times.get(end);
  const aperture = part.approach ?? open;
  if (close === undefined || terminal === undefined || release === undefined || start > close ||
      (aperture &&
        start === close) || close > release || release > terminal || (part.approach &&
        open))
    return motionFailure("motion.hand", "timing", action, "one ordered approach, grasp and release",
      "The closure has incompatible boundaries or apertures.", [action, side]);
  const instant: Reader.IInstant = {
    filmSecond: close,
    side: close === row.interval.end ? "left" : "right",
  };
  const read = context.traceEntry ?? context.base;
  const owner = read(performer, instant);
  if (owner && "success" in owner) return owner;
  const hand = owner?.bones?.[Index[`${side}Hand`]];
  if (!owner || !hand) return motionFailure("motion.hand", "reference", performer,
    "a fitted wrist at closure", "The closing pose is unavailable.", [action, side]);
  const wrist = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
  const id = target.entity ?? performer;
  const rig = context.rigs.get(id);
  const prop = context.props.participants?.get(id);
  const site = prop?.affordances?.find((item) => item.id === target.site);
  const grip = part.props.grip ?? site?.grip ?? "power";
  if (
    grip === "precision" ||
    grip === "lateral" ||
    target.along ||
    context.props.drives?.has(id)
  )
    return motionFailure("motion.hand", "service", target.site, "a rigid power or hook grasp",
      "The grasp requires a different opposition or articulated target.", [action, "target"]);
  const distances: Physics.SegmentDistance[] = [];
  let support: Reader.IContact["support"];
  let met: { readonly performer: string; readonly side: AutoMovieHumanSide; readonly frame: Frame } | undefined;
  if (rig) {
    const other = id === performer ? owner : read(id, instant);
    if (other && "success" in other) return other;
    const carrier = rig.sites.get(target.site)?.bone;
    const bone = carrier && other?.bones?.[Index[carrier]];
    const geometry = rig.geometry ?? rig.segments ?? rig.profile;
    if (
      !carrier ||
      !bone ||
      !other ||
      !geometry ||
      (id === performer &&
      carrier === `${side}Hand`)
    )
      return motionFailure("motion.hand", "reference", target.site, "a separate measured contact segment",
        "The requested partner site has no physical carrier.", [action, "target"]);
    support = { kind: "person", subject: id, type: "bone", bone: carrier };
    const forearm = carrier === "leftHand"
      ? "leftLowerArm"
      : carrier === "rightHand"
        ? "rightLowerArm"
        : undefined;
    if (carrier === "leftHand" || carrier === "rightHand") met = {
      performer: id, side: carrier === "leftHand" ? "left" : "right",
      frame: Rigid.prepareCompose(other.root)(Rigid.bone(bone)),
    };
    const handIndex = Index[`${side}Hand`];
    const addPartnerShapes = (
      otherPose: Reader.ISubject,
      mapFrame: (frame: Frame) => Frame,
    ): void => {
      if (!otherPose.bones) return;
      const otherWorld = Rigid.prepareCompose(otherPose.root);
      for (const segment of geometry.segments) {
        if (segment.bone !== carrier && segment.bone !== forearm) continue;
        const posed = segment.bone === carrier
          ? otherPose.bones[Index[carrier]]
          : forearm
            ? otherPose.bones[Index[forearm]]
            : undefined;
        if (!posed) continue;
        const frame = mapFrame(otherWorld(Rigid.bone(posed)));
        for (const shape of segment.shapes)
          distances.push(Physics.preparePhysicalShapeSegmentDistance(shape)(frame));
      }
    };
    addPartnerShapes(other, (frame) => frame);
    if (release > close) {
      const toCloseWrist = Rigid.prepareCompose(wrist);
      const samples = 8;
      for (let k = 1; k <= samples; ++k) {
        const t = close + (release - close) * (k / samples);
        const sampleInstant: Reader.IInstant = k === samples
          ? { filmSecond: t, side: "left" }
          : { filmSecond: t };
        const ownerAtT = read(performer, sampleInstant);
        if (!ownerAtT || "success" in ownerAtT) continue;
        const handAtT = ownerAtT.bones?.[handIndex];
        if (!handAtT) continue;
        const otherAtT = id === performer ? ownerAtT : read(id, sampleInstant);
        if (!otherAtT || "success" in otherAtT || !otherAtT.bones) continue;
        const wristAtT = Rigid.prepareCompose(ownerAtT.root)(
          Rigid.bone(handAtT),
        );
        const relative = Rigid.prepareRelative(wristAtT);
        addPartnerShapes(otherAtT, (frame) => toCloseWrist(relative(frame)));
      }
    }
  } else {
    const frame = prop?.fixed
      ? prop.frame
      : context.props.carrier?.(id, undefined, instant);
    if (frame && (site || prop?.points[target.site]))
      for (const shape of prop?.shapes ??
        [])
        distances.push(Physics.preparePhysicalShapeSegmentDistance(shape)(frame));
    support = { kind: "prop", subject: id, point: target.site, carries: false };
  }
  if (!distances.length) return motionFailure("motion.hand", "reference", target.site, "placed contact solids",
    "The grasp target has no measured collision shapes.", [action, "target"]);
  const distance: Physics.SegmentDistance = (a, b) => {
    let gap = Infinity;
    for (const read of distances) gap = Math.min(gap, read(a, b));
    return gap;
  };
  if (fingers && !met) return motionFailure("motion.hand", "reference", target.site, "the palm of another hand",
    "Only two hands join their fingers.", [action, "target"]);
  const joining = fingers && met
    ? joinHands({
        action,
        joining: fingers,
        hold: { start: close, end: release },
        hand: { performer, side, frame: wrist },
        other: met,
        thumbed: grip !== "hook",
        distance,
        joinings,
      })
    : undefined;
  if (joining && !joining.success) return joining;
  const joined = joining?.value;
  // Without a shape of its own the opening keeps the room that the joining found.
  const roomy = joined && open && !open.shape;
  type Angles = IAutoMovieMotionHumanPosture["joints"];
  const chain = digitChains(side);
  const opened = part.approach?.joints ?? (roomy ? jointAngles(joined.open)
    : open && handPreset(chain, open.shape ?? "flat"));
  const bones = Object.values(chain).flat();
  if (
    opened &&
    Object.keys(opened).some((name) => !bones.some((bone) => bone === name))
  )
    return motionFailure("motion.hand", "reference", side, "only this hand's digits",
      "The aperture prescribes a different chain.", [action, side, "approach"]);
  const closed: Angles = joined ? jointAngles(joined.closed) : {};
  const oppose = !joined && rig !== undefined && id !== performer &&
    target.site === (side === "left" ? "palmLeft" : "palmRight") && !part.approach && !open?.shape;
  const thumb = `${side}ThumbMetacarpal` as const;
  const skeleton = context.rigs.get(performer)!.skeleton!;
  let nearest = joined?.gap ?? Infinity;
  for (const [digit, links] of bound.value) {
    for (const { record, clamp } of links) {
      const angles = roomy ? undefined : opened?.[record.bone];
      if (!angles) continue;
      const [flexion, abduction, twist] = angles;
      const admitted = clamp({ bone: record.bone, flexion, abduction, twist });
      if (
        admitted.flexion !== flexion ||
        admitted.abduction !== abduction ||
        admitted.twist !== twist
      )
        return motionFailure("motion.hand", "range", record.bone, "an admissible digit aperture",
          "The aperture exceeds a joint limit.", [action, side, "approach", record.bone]);
    }
    if (joined || (grip === "hook" && digit === "Thumb")) continue;
    const fit = curlPowerDigit(
      skeleton.id,
      links,
      wrist,
      distance,
      Film.FILM_REFINEMENT_ANGLE,
      digit === "Thumb" && oppose ? (open ? "clasp" : true) : false,
    );
    if (!fit) return motionFailure("motion.hand", "range", digit, "admissible flexion",
      "No representable closure within this chain's range.", [action, side, digit]);
    nearest = Math.min(nearest, fit.gap);
    for (const joint of fit.joints)
      closed[joint.bone] =
      [joint.flexion, joint.abduction, joint.twist];
  }
  if (Math.abs(nearest) > Film.FILM_SITE) return motionFailure("motion.hand", "reach", nearest, "a grasp within site tolerance",
    nearest < 0 ? "The fingers penetrate the target." : "The fingers cannot reach the target.", [action, side]);
  const instants: Reader.IAnchor[] = [];
  const keys: IAutoMovieMotionHumanPartPoseKeys.IKey<string>[] = [];
  function key(filmSecond: number, joints: Angles): void {
    const time = String(instants.length);
    instants.push({ name: time, filmSecond });
    keys.push({
      time,
      stop: true,
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints,
      },
    });
  }
  if (start < close) key(start, {});
  // Jeannerod 1984, J Mot Behav 16(3):235. Maximum aperture at 60–70%
  // of transport. Preserve the original grip.preshapePeak band centre.
  let parting: number | undefined;
  let fraction: number = 0.65;
  if (opened) {
    let peak: number | undefined;
    for (const item of row.defaults) {
      if (item.key !== "grip.preshapePeak") continue;
      if (item.unit === "" && typeof item.value === "number" && item.value > 0 && item.value < 1 &&
          item.source.type !== "provisional" &&
          (item.source.type === "cited" ? item.source.citation : item.source.formula).trim() &&
          (peak === undefined || item.value === peak)) {
        peak = item.value;
      } else return motionFailure("motion.hand", "range", item.key, "one sourced fraction inside the approach",
        "The peak aperture is not defined unambiguously.", [action, side, item.key]);
    }
    // Open the web before the palms meet and retain it until the fingers
    // separate. Explicitly keyed hand shapes keep their authored aperture.
    fraction = peak ?? fraction;
    if (oppose && closed[thumb]) {
      key(start + (close - start) * fraction, {
        ...opened,
        [thumb]: closed[thumb],
      });
      if (terminal > release)
        parting = terminal - (terminal -
        release) * fraction;
    } else key(start + (close - start) * fraction, opened);
  }
  key(close, closed);
  if (release > close) key(release, closed);
  if (parting !== undefined) key(parting, { [thumb]: closed[thumb]! });
  // Joined fingers part through the opening by which they came between each other.
  if (roomy && opened && terminal > release)
    key(terminal - (terminal - release) * fraction, opened);
  if (terminal > release) key(terminal, {});
  const track = poseKeys(
    { instants },
    { frame: "entry", channels: [`${side}Hand`], keys },
    owner.root,
    entered,
    Object.values(chain).flat(),
    Sampling.prepareMinimumJerk(),
  );
  // Detect division overflow in digit rate computation.
  if (
    !track ||
    [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity)
  )
    return motionFailure("motion.hand", "timing", action, "distinct representable digit keys",
      "The aperture or closure collapses on this clock.", [action, side]);
  if (close < row.interval.end) contacts.push({ performer, action, counterpart: id, start: close,
    end: Math.min(row.interval.end, release), part: `${side}Hand`, kind: "grip", support, load: 0 });
  // The hold has identical stopped endpoints. Keep one immutable sample
  // instead of evaluating every digit curve for each intervening frame.
  const held = track.read(close, false);
  return {
    success: true,
    value: {
      ...track,
      read: (time, left) =>
        close <= time && time <= release ? held : track.read(time, left),
    },
  };
}
