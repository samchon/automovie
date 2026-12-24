import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame,
  AutoMovieHumanDefaultHumanoidRom as Rom,
} from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareStanceTrack } from "../human-stance/prepareStanceTrack";
import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportPosture } from "../human-support/supportPosture";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { prepareFloorTransfer } from "./prepareFloorTransfer";

const up = { x: 0, y: 1, z: 0 };

export function prepareFloorRise(
  input: ISupportInput, props: Support<string>["props"], standing: Frame,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, times, rig, joints, root } = input;
  const fail = (reason: string) => motionFailure(
    "motion.getUp",
    "base",
    row.action,
    "a measured rise from ground through authored stances",
    reason,
    ["props", "stances"],
  );
  if (!rig.resolve || !rig.skeleton)
    return fail("The rise requires an articulated rig.");
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const { keys } = props;
  let stances = props.stances;
  if (props.contacts) {
    // A window changes the bearing set only at an authored endpoint. A
    // clasp, gaze or other cue on this clock cannot create a squat.
    const boundaries = new Map<number, string>();
    const windows: { a: number; b: number; contact: Support.IStance<string>["contacts"][number] }[] = [];
    for (const { start, end, ...contact } of props.contacts) {
      const a = start === undefined ? row.interval.start : times.get(start);
      const b = end === undefined ? input.end : times.get(end);
      if (
        a === undefined ||
        b === undefined ||
        !(row.interval.start <= a &&
        a < b &&
        b <= input.end)
      )
        return fail("A bearing needs resolved, ordered endpoints on the rising action.");
      if (start !== undefined) boundaries.set(a, start);
      if (end !== undefined && b < input.end) boundaries.set(b, end);
      windows.push({ a, b, contact });
    }
    stances = [...boundaries].sort(([a], [b]) => a - b).map(([second, time]) => ({
      time, contacts: windows.filter(({ a, b }) => a <= second && second < b).map((
        { contact },
      ) => contact),
    }));
    if (stances.some((stance) => !stance.contacts.length))
      return fail("A gap between contact windows leaves the rise unsupported.");
  }
  const first = stances?.[0], key = keys?.[1];
  const start = first && times.get(first.time);
  if (!first || !key || !keys || !stances ||
      keys[0]?.posture !== "entered" || first.time !== key.time || start === undefined ||
      !(row.interval.start < start && start < input.end))
    return fail("The transfer must precede a distinct first stance.");
  const hips = rigSite(rig, bones, "hips");
  if (!hips) return fail("Missing pelvis.");
  const sites = new Map(rig.sites);
  if (first.contacts.some(({ effector }) => effector.type === "pelvis")) {
    // The seat rolls back as the hips fold. Place the bearing at the
    // supporting feature of the actual pelvis, in the flexion left
    // between the authored sit and the common anatomical hip limit.
    const seat = sites.get("seat");
    const shapes = (rig.geometry ?? rig.segments)?.segments.find(
      (s) => s.bone === "hips",
    )?.shapes;
    const posture = supportPosture(key, new Map(), rig.parents, rig);
    if (!seat || seat.bone !== "hips" || !shapes?.length || !posture)
      return fail("A seated transfer requires the measured pelvic surface.");
    const flexion = Math.min(...(["leftUpperLeg", "rightUpperLeg"] as const).map((
      bone,
    ) => {
      const hip = rig.skeleton!.bones.find((b) => b.bone === bone);
      const limit = (hip?.constraint ?? Rom[bone])?.flexion?.max;
      return (limit ?? NaN) - (posture.joints[bone]?.[0] ?? 0);
    }));
    if (!(flexion >= 0 &&
      flexion < 90))
      return fail("The hips cannot reach the seated fold.");
    const rotation = Q.multiply(
      Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(flexion),
      seat.frame.rotation,
    );
    const normal = Q.rotateVector(rotation, up);
    let max = -Infinity;
    let position: Vector | undefined;
    for (const shape of shapes) {
      const { points, radius } = Physics.modelSolidCore(shape);
      for (const p of points) {
        const distance = V.dot(normal, p) + radius;
        if (distance > max) {
          max = distance;
          position = V.addScaled(p, normal, radius);
        }
      }
    }
    if (!position) return fail("No pelvic bearing.");
    sites.set("seat", { ...seat, frame: { position, rotation } });
  }
  const world = Rigid.preparePoint(standing);
  const feet = new Map<string, Vector>();
  for (const side of ["left", "right"]) {
    const sole = rigSite(
      rig,
      bones,
      side === "left" ? "soleLeft" : "soleRight",
    );
    if (!sole) return fail("Missing standing sole.");
    feet.set(side, world(sole.position));
  }
  const boundStances = stances.map((stance) => ({
    ...stance,
    contacts: stance.contacts.map((contact) => {
      const { effector } = contact;
      if (
        contact.target || effector.type !== "foot" || (effector.point && effector.point !== "sole")
      )
        return contact;
      return {
        ...contact,
        target: {
          kind: "point" as const,
          frame: "world" as const,
          at: feet.get(effector.side)!,
          normal: up,
        },
      };
    }),
  }));
  type Effector = NonNullable<Support<string>["props"]["stances"]>[number]["contacts"][number]["effector"];
  const bodyKey = (effector: Effector): string =>
    effector.type === "foot"
      ? `${effector.side}Foot`
      : effector.type === "hand"
        ? `${effector.side}Hand`
        : effector.type === "knee"
          ? `${effector.side}LowerLeg`
          : effector.type;
  const siteKey = (effector: Effector): string =>
    `${bodyKey(effector)}:${"point" in effector ? (effector.point ?? "sole")
      : "surface" in effector ? (effector.surface ?? "palm") : ""}`;
  function compatible(
    a: typeof boundStances[number],
    b: typeof boundStances[number],
  ): boolean {
    const byPart = new Map(
      a.contacts.map((c) => [bodyKey(c.effector), siteKey(c.effector)]),
    );
    let shared = false;
    for (const c of b.contacts) {
      const prior = byPart.get(bodyKey(c.effector));
      if (prior === undefined) continue;
      if (prior !== siteKey(c.effector)) return false;
      shared = true;
    }
    return shared;
  }
  const stageKeys = keys.slice(1);
  const runs: { from: number; to: number }[] = [];
  for (let i = 0; i < boundStances.length; ) {
    let j = i;
    while (
      j + 1 < boundStances.length &&
      compatible(boundStances[j]!, boundStances[j + 1]!)
    )
      ++j;
    runs.push({ from: i, to: j });
    i = j + 1;
  }
  const clearedBones = new Map(joints.map((joint) => {
    const rest = AutoMovieHumanoidRestFrame[joint.bone];
    return [joint.bone, {
      bone: joint.bone,
      flexion: rest?.flexion?.neutral ?? 0,
      abduction: rest?.abduction?.neutral ?? 0,
      twist: rest?.twist?.neutral ?? 0,
    }] as const;
  }));
  const neutralLegs = joints.map(
    (joint) => clearedBones.get(joint.bone) ?? joint,
  );
  function withCleared(
    pose: ReturnType<ISupportTrack["at"]>,
  ): ReturnType<ISupportTrack["at"]> {
    if (!clearedBones.size) return pose;
    const present = new Set(pose.joints.map((j) => j.bone));
    const missing = [...clearedBones.values()].filter(
      (j) => !present.has(j.bone),
    );
    return missing.length
      ? { ...pose, joints: [...pose.joints, ...missing] }
      : pose;
  }
  const segments: { start: number; end: number; track: ISupportTrack }[] = [];
  for (const [runIndex, { from, to }] of runs.entries()) {
    const segStart = times.get(boundStances[from]!.time);
    const stanceEnd = times.get(boundStances[to]!.time);
    const segEnd = runIndex === runs.length - 1 ? input.end : stanceEnd;
    if (segStart === undefined || stanceEnd === undefined || segEnd === undefined ||
        segStart > stanceEnd || stanceEnd > segEnd)
      return fail("Stance instants must strictly increase.");
    const segKeys = stageKeys.filter((k) => {
      const t = times.get(k.time);
      return t !== undefined && t >= segStart && t <= segEnd;
    });
    const { contacts: _contacts, stances: _stances, ...restProps } = props;
    const runStances = boundStances.slice(from, to + 1);
    // Contacts continuing into the next rise stage stay pinned across the span;
    // contacts absent from the next stage pin the departure stance and release
    // immediately so the body reaches the next stance unpinned at its boundary.
    const runContacts: NonNullable<Support<string>["props"]["contacts"]>[number][] = [];
    for (let k = 0; k < runStances.length; ++k) {
      const current = runStances[k]!;
      const next = runStances[k + 1];
      const nextKeys = next
        ? new Set(next.contacts.map((c) => siteKey(c.effector)))
        : undefined;
      for (const contact of current.contacts) {
        const endTime = !next
          ? undefined
          : nextKeys!.has(siteKey(contact.effector))
            ? next.time
            : current.time;
        runContacts.push({
          ...contact,
          start: current.time,
          ...(endTime === undefined ? {} : { end: endTime }),
        });
      }
    }
    const seg = prepareStanceTrack(
      {
        ...input,
        rig: { ...rig, sites },
        bones,
        root: standing,
        entry: [],
        joints: neutralLegs,
        end: segEnd,
        row: { ...row, interval: { start: segStart, end: segEnd } },
      },
      { ...restProps, contacts: runContacts, keys: segKeys, stances: undefined },
      [],
      true,
    );
    if (!seg.success) return seg;
    segments.push({ start: segStart, end: segEnd, track: seg.value });
  }
  const clearance = { rig, floor: standing.position.y };
  const firstSegment = segments[0]!;
  const rise = prepareFloorTransfer(
    row.interval.start,
    start,
    {
      root,
      joints,
      velocity: null,
      angularVelocity: { x: 0, y: 0, z: 0 },
      limbs: {},
    },
    withCleared(firstSegment.track.at(start, false)),
    hips.position,
    clearance,
  );
  const bridges = segments.slice(0, -1).map((prev, i) => {
    const next = segments[i + 1]!;
    return prepareFloorTransfer(
      prev.end,
      next.start,
      withCleared(prev.track.at(prev.end, true)),
      withCleared(next.track.at(next.start, false)),
      hips.position,
      clearance,
    );
  });
  const transfer = input.entry.map((contact) => ({
    ...contact,
    action: row.action,
    start: row.interval.start,
    end: start,
  }));
  const contacts = [...transfer, ...segments.flatMap((s) => s.track.contacts)];
  const footfalls = segments.flatMap((s) => s.track.footfalls);
  const knots = [...new Set([row.interval.start, ...segments.flatMap((s) => s.track.knots)])].sort(
    (a, b) => a - b,
  );
  return { success: true, value: {
    contacts, footfalls, knots,
    at(second, left) {
      if (second < start) return rise(second);
      for (let i = 0; i < segments.length; ++i) {
        const seg = segments[i]!;
        if (second < seg.start) return bridges[i - 1]!(second);
        if (second <= seg.end || i + 1 === segments.length)
          return withCleared(seg.track.at(second, left));
      }
      return withCleared(firstSegment.track.at(second, left));
    },
  } };
}
