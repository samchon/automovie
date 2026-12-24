import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { admitStationary } from "./admitStationary";
import { bearsLoad } from "./bearsLoad";

/** Measure the standing entry once, then transfer only incoming bearings. */
export function enteredSupports(
  { row, parts }: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "entered" | "enteredStanding" | "standingEntry" }>,
  previous: readonly Reader.IContact[],
  station?: (id: string, site?: string) => Frame | undefined,
  initial?: IInitial,
  previousStop?: number,
): IAutoMovieResult<Reader.IContact[], IAutoMovieCompilerFinding, null> {
  const { require: required, releaseArm } = part.props;
  const { entry, performer, action, interval } = row;
  const incoming = previous.filter((contact) => contact.performer === performer &&
    ((contact.start < entry && contact.end >= entry) ||
      (previousStop !== undefined && previousStop <= entry && contact.end === previousStop &&
        contact.kind === "plant" && contact.support.kind === "ground" &&
        (contact.part === "leftFoot" || contact.part === "rightFoot"))) && contact.kind !== "strike" &&
    (contact.kind !== "grip" || contact.support.kind !== "prop" || contact.support.carries === false));
  if (initial && row.entryBase === "standing" && !previous.length) {
    const world = Rigid.preparePoint(initial.root);
    const feet = initial.rig.human
      ? ["left", "right"] as const
      : new Set(required?.planted);
    for (const side of feet) {
      const site = rigSite(
        initial.rig,
        initial.bones,
        side === "left" ? "ballLeft" : "ballRight",
      );
      if (
        site &&
        Math.abs(world(site.position).y - initial.root.position.y) <= Tolerance.FILM_SITE
      )
        incoming.push({ performer, action, start: entry, end: entry, kind: "plant", part: `${side}Foot`,
          counterpart: null, support: { kind: "ground", height: initial.root.position.y } });
    }
  }
  for (const [index, side] of (required?.planted ?? []).entries())
    if (
      !incoming.some((c) => c.part === `${side}Foot` && (c.kind === "plant" || c.kind === "pivot") && bearsLoad(c))
    )
      return motionFailure("motion.entry", "base", side, "a bearing foot on entry",
        "The preceding support does not place weight on this foot.", ["require", "planted", index]);
  for (const [index, bearing] of (required?.bearing ?? []).entries())
    if (
      !incoming.some((c) => c.part === bearing.part && c.kind === bearing.kind && bearsLoad(c))
    )
      return motionFailure("motion.entry", "base", bearing.part, "an entered load-bearing support",
        "The preceding support does not carry this body part.", ["require", "bearing", index]);
  if (required?.stationary) {
    const failure = admitStationary(row, incoming, station);
    if (failure) return failure;
  }
  if (row.overlay !== null || !(interval.start <
    interval.end))
    return { success: true, value: [] };
  if (parts.some((p) => (p.type === "bearPerson" && p.props.role === "borne") ||
      p.type === "support" || p.type === "ride" || p.type === "footwork" ||
      p.type === "footSlide" || p.type === "footPlant" ||
      p.type === "travel" || p.type === "stepClimb" || p.type === "stepOver" || p.type === "stepShuffle" || p.type === "stepLunge" ||
      p.type === "flightFall" || p.type === "flight" || p.type === "flightLand" || p.type === "flightTakeoff"))
    return { success: true, value: [] };
  const contacts: Reader.IContact[] = [];
  for (const contact of incoming) {
    const body = contact.part;
    if (releaseArm && contact.kind !== "grip" && (body === `${releaseArm}Hand` ||
        body === `${releaseArm}LowerArm` || body === `${releaseArm}UpperArm`)) continue;
    // A replacement contact or a new support law publishes its own spans.
    if (parts.some((p) => (p.type === "contact" && p.props.part === body) ||
        (p.type === "limb" && body === p.props.limb.replace("Leg", "Foot").replace("Arm", "Hand")))) continue;
    if (parts.some((p) => {
      if (p.type !== "poseKeys") return false;
      const { channels, keys, frame } = p.props;
      if ((!channels || channels.includes("root")) && (frame !== "entry" ||
          keys.some(({ posture: q }) => q.root.x || q.root.y || q.root.z || q.yaw || q.pitch || q.roll))) return true;
      if (body !== "leftFoot" && body !== "rightFoot") return false;
      const side = body === "leftFoot" ? "left" : "right";
      return (!channels || channels.includes(`${side}Leg`)) && keys.some((
        { posture: q },
      ) =>
        q.joints[`${side}UpperLeg`] || q.joints[`${side}LowerLeg`] || q.joints[body] || q.joints[`${side}Toes`]);
    })) return motionFailure("motion.entry", "service", body, "a fitted bearing through the keyed pose",
      "A pose channel drives the entered support without a replacement contact.");
    let start = interval.start;
    if (
      parts.some((p) => p.type === "footBounce" && body === p.props.side + "Foot")
    )
      continue;
    if (
      contact.kind === "plant" &&
      (body === "leftFoot" ||
      body === "rightFoot")
    ) {
      // The distal toe segment stays level through heel-off. Keep the
      // same material point throughout instead of changing the anchor
      // between the heel, metatarsal pad and toe as their heights cross.
      if (parts.some((p) => p.type === "trunkCrouch" && typeof p.props.depth === "object" &&
          "type" in p.props.depth && p.props.depth.heels === "up")) {
        contacts.push({
          ...contact,
          action,
          start,
          end: interval.end,
          socket: "toe",
        });
        continue;
      }
      // The striking leg leaves its entered carrier at launch. Only an
      // authored recovery restores it, including an exact seam touchdown.
      const limb = body === "leftFoot" ? "leftLeg" : "rightLeg";
      const swings: { from: number; until: number }[] = [];
      for (const p of parts) {
        if (p.type === "reachLeg" && body === p.props.side + "Foot") {
          const from = p.props.start === undefined
            ? row.entry
            : row.instants.find((i) => i.name === p.props.start)?.filmSecond;
          const until = p.props.back === undefined
            ? Infinity
            : row.instants.find((i) => i.name === p.props.back)?.filmSecond;
          if (from === undefined || until === undefined || !(from < until))
            return motionFailure("motion.reachLeg", "timing", limb, "ordered launch and return",
              "The foot cannot leave and restore its plant at these instants.");
          if (from < interval.end) swings.push({ from, until });
          continue;
        }
        if (
          (p.type !== "strike" &&
          p.type !== "reachStrike") ||
          p.props.limb !== limb
        )
          continue;
        const from = row.instants.find(
          (i) => i.name === p.props.start,
        )?.filmSecond;
        const until = p.props.end === undefined
          ? Infinity
          : row.instants.find((i) => i.name === p.props.end)?.filmSecond;
        if (from === undefined || until === undefined || !(from < until))
          return motionFailure("motion.strike", "timing", limb, "ordered leg launch and recovery",
            "The foot cannot leave and restore its plant at these instants.", [p.type, "start"]);
        if (from < interval.end) swings.push({ from, until });
      }
      for (const { from, until } of swings.sort((a, b) => a.from - b.from)) {
        if (start < from)
          contacts.push({ ...contact, action, start, end: from });
        start = Math.max(start, until);
      }
    }
    if (start <= interval.end)
      contacts.push({ ...contact, action, start, end: interval.end });
  }
  return { success: true, value: contacts };
}

interface IInitial {
  rig: IRig;
  root: Frame;
  bones: IAutoMovieResolvedBones;
}
