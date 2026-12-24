import {
  AutoMovieGeometryMath,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame as Rest,
  AutoMovieHumanDefaultHumanoidRom as Rom,
} from "@automovie/human";
import type {
  AutoMovieSolverTermination,
  IAutoMovieMotionHumanArmWrestle as Contest,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieSolverWitness,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { handSite } from "./handSite";
import { meetingPalm } from "./meetingPalm";

/** Hold the elbow centres on the pad plane and turn both wrists about
 * their common line. See aae68a6b2c^ prepareTabletopArmWrestle.place
 * for the wrist-centred forearm circle and prepareArmWrestleRole.turnHand.
 */
export function prepareBracedMeeting(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachArm" }>["props"],
  pending: Map<string, Map<string, IGoalTrack>>,
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { brace, side } = props;
  const target = brace?.goal.target;
  const fail = (
    reason: string,
    detail?: { readonly termination?: AutoMovieSolverTermination; readonly witness?: IAutoMovieSolverWitness },
  ) => motionFailure(
    "motion.meeting",
    "reach",
    row.performer,
    "two reachable hands over planted elbows",
    reason,
    [row.action, "brace"],
    detail,
  );
  if (!brace || brace.goal.effector.type !== "elbow" || brace.goal.effector.side !== side ||
      target?.type !== "meeting" || target.contact !== "elbow" || !("elbows" in
        target.meeting))
    return fail("The brace must identify the reaching arm's own elbow.");
  const meeting = target.meeting;
  const [first, second] = meeting.roles;
  const role = meeting.roles.find((item) => item.name === target.role);
  if (!first || !second || meeting.roles.length !== 2 || first.subject === second.subject || first.name === second.name ||
      !role || role.subject !== row.performer || role.side !== side)
    return fail("The braced meeting requires two distinct bound arms.");
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const arrival = times.get(brace.start);
  const release = times.get(brace.end);
  const end = props.back ? times.get(props.back) : row.interval.end;
  if (arrival === undefined || release === undefined || end === undefined ||
      row.entry > arrival || arrival >= release || release > end)
    return fail("The elbow must stay planted throughout the shared turn.");
  const keys: { time: number; degrees: number }[] = [];
  for (const stage of props.stages) {
    if (stage.type !== "goal" || !stage.touch || stage.goal.effector.type !== "hand" ||
        stage.goal.effector.side !== side || (stage.goal.effector.surface ??
          "palm") !== "palm" ||
        stage.goal.offset || stage.goal.align !== "frame")
      return fail("The braced arm must drive its own palm.");
    const goal = stage.goal.target;
    const base = goal.type === "turn" ? goal.of : goal;
    if (base.type !== "meeting" || base.role !== role.name || base.contact === "elbow" ||
        !("elbows" in
          base.meeting) || !sameBracedMeeting(base.meeting, meeting))
      return fail("Each stage must preserve the same clasp.");
    if (goal.type === "turn" && (goal.from.type !== "meeting" || goal.to.type !== "meeting" ||
        goal.from.contact !== "elbow" || goal.to.contact !== "elbow" ||
        !("elbows" in
          goal.from.meeting) || !sameBracedMeeting(goal.from.meeting, meeting) ||
        !("elbows" in
          goal.to.meeting) || !sameBracedMeeting(goal.to.meeting, meeting) ||
        goal.from.role !== first.name || goal.to.role !== second.name))
      return fail("A turn must follow the directed line between the two planted elbows.");
    const degrees: number = goal.type === "turn" ? goal.degrees : 0;
    const time = times.get(stage.start);
    const stop = stage.end === undefined ? time : times.get(stage.end);
    if (time === undefined || stop === undefined ||
        time < (keys.at(-1)?.time ?? arrival) || time > stop || stop > release)
      return fail("The braced turn needs ordered stages and representable angles.");
    keys.push({ time, degrees });
    if (stop > time) keys.push({ time: stop, degrees });
  }
  if (keys[0]?.time !== arrival || keys.at(-1)?.time !== release)
    return fail("The hand stages must cover the entire brace.");
  const key: string = bracedMeetingKey(meeting, arrival, release, keys);
  const awaiting = pending.get(key);
  if (awaiting) {
    const counterpart = awaiting.get(row.performer);
    if (!counterpart)
      return fail("The same performer claimed both sides of the brace.");
    pending.delete(key);
    return {
      success: true,
      value: {
        ...counterpart,
        action: row.action,
        start: row.entry,
        end,
      },
    };
  }
  const instant: Reader.IInstant = { filmSecond: arrival };
  const up: Vector = { x: 0, y: 1, z: 0 };
  function pad({ prop, point }: Contest.IParamsPad) {
    const placed = context.declarations.get(prop);
    const local = context.props.sites.get(prop)?.get(point);
    const site = context.props.participants?.get(prop)?.affordances?.find(
      (item) => item.id === point,
    );
    if (
      !placed?.fixed ||
      !local ||
      context.props.drives?.has(prop) ||
      site?.kind !== "surface"
    )
      return;
    const { width, depth } = site;
    if (!width || !depth || width <= 0 || depth <= 0) return;
    const halfWidth: number = width / 2;
    const halfDepth: number = depth / 2;
    const frame = Rigid.prepareCompose(placed.frame)(local);
    // The shoulder section is horizontal. A tilted or inverted face
    // cannot carry the elbow at the height used by that section.
    if (frame.rotation.x !== 0 || frame.rotation.z !== 0) return;
    const read = Rigid.prepareLocalPoint(frame);
    const contains = (world: Vector, radius: number): boolean => {
      const p = read(world);
      return Math.abs(p.x) + radius <= halfWidth && Math.abs(p.z) + radius <= halfDepth &&
        p.y + Film.FILM_SITE >= radius;
    };
    return { frame, read, contains, width, depth };
  }
  const table = pad(meeting.surface);
  if (!table)
    return fail(`The receiving face ${meeting.surface.prop}.${meeting.surface.point} must be fixed, horizontal and finite.`);
  function arm(
    subject: string,
    hand: typeof side,
    support: Contest.IParamsPad,
  ) {
    const rig = context.rigs.get(subject);
    const palm = rig?.sites.get(handSite(hand));
    const actor = context.base(subject, instant);
    const shoulder = actor?.bones?.[Index[`${hand}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${hand}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${hand}Hand`]];
    const face = support.prop === meeting.surface.prop && support.point === meeting.surface.point
      ? table
      : pad(support);
    const radius = rig?.measures?.get("forearmRadius");
    if (!actor || !rig || !palm || !shoulder || !elbow || !wrist || !face ||
        radius === undefined || radius <= 0) return;
    const world = Rigid.preparePoint(actor.root);
    const origin = world(shoulder.worldPosition);
    const y: number = face.frame.position.y + radius;
    const upper: number = V.distance(
      shoulder.worldPosition,
      elbow.worldPosition,
    );
    const lower: number = V.distance(elbow.worldPosition, wrist.worldPosition);
    const resolve = rig.resolve;
    const skeleton = rig.skeleton;
    const entered = actor.bones;
    if (!resolve || !skeleton || !entered) return;
    const base: IAutoMoviePose = actor.motion?.pose ??
      { skeleton: skeleton.id, joints: [], root: null };
    const hinges = (["spine", "chest"] as const).flatMap((bone) => {
      const joint = skeleton.bones.find((item) => item.bone === bone);
      const limit = joint && (joint.constraint ?? Rom[bone])?.flexion?.max;
      const initial = base.joints.find((item) => item.bone === bone) ??
        { bone, flexion: null, abduction: null, twist: null };
      const angle: number = initial.flexion ?? Rest[bone]?.flexion?.neutral ?? 0;
      return limit !== undefined && limit > angle
        ? [{ initial, angle, travel: limit - angle }] : [];
    });
    const keep = base.joints.filter(
      (joint) => !hinges.some(({ initial }) => initial.bone === joint.bone),
    );
    const lean = (share: number) => {
      const joints = hinges.map(({ initial, angle, travel }) =>
        ({ ...initial, flexion: angle + share * travel }));
      const pose: IAutoMoviePose = share === 0
        ? base
        : { ...base, joints: [...keep, ...joints] };
      const bones = share === 0 ? entered : resolve(pose);
      const point = world(bones[Index[`${hand}UpperArm`]]!.worldPosition);
      const reach: number = Math.sqrt(upper ** 2 - (y - point.y) ** 2);
      return { origin: { ...point, y }, reach, fitted: { pose, bones } };
    };
    const travel: number = hinges.reduce((sum, hinge) => sum + hinge.travel, 0);
    return { origin, lean, travel, lower, rig, hand, palm, face, radius };
  }
  if (typeof first.side !== "string" || typeof second.side !== "string")
    return fail("Both contact hands must be bound.");
  const a = arm(first.subject, first.side, meeting.elbows.first);
  const b = arm(second.subject, second.side, meeting.elbows.second);
  if (!a || !b)
    return fail(`The elbow pad, palm or arm measurements for ${a ? second.subject : first.subject} are missing.`);
  const line: Vector = { ...V.subtract(b.origin, a.origin), y: 0 };
  if (V.length(line) <= 0)
    return fail("The shoulders define no approach direction.");
  const normal: Vector = V.scale(
    V.normalize(V.cross(up, line)),
    a.hand === "right" ? 1 : -1,
  );
  const facing = Rotation.aimPlane(up, { x: 0, y: 0, z: 1 }, normal, up, 0);
  const sweep: number = keys.reduce(
    (max, item) => Math.max(max, Math.abs(item.degrees)),
    0,
  );
  const rise: number = Math.sin(Math.min(90, sweep) * Q.DEG2RAD);
  const tableFloor: number = table.frame.position.y - meeting.over.y;

  const cosRise: number = Math.sqrt(1 - rise * rise);
  const wristA = Rigid.prepareParent(a.palm.frame)({
    position: meeting.over,
    rotation: meetingPalm(facing, false, a.hand, a.rig),
  });
  const wristB = Rigid.prepareParent(b.palm.frame)({
    position: meeting.over,
    rotation: meetingPalm(facing, true, b.hand, b.rig),
  });
  const runA: number = a.lower * cosRise;
  const runB: number = b.lower * cosRise;

  function evaluateSection(
    limb: NonNullable<typeof a>,
    wrist: typeof wristA,
    run: number,
    share: number,
  ) {
    const posture = limb.lean(share);
    const delta = V.subtract(wrist.position, posture.origin);
    const horizontal: Vector = { ...delta, y: 0 };
    const d: number = V.length(horizontal);
    const r: number = posture.reach;
    const reachMiss: number = Math.max(0, Math.abs(d - r) - run);
    // A horizontal elbow circle intersects the wrist-centred sphere iff
    // the projected forearm spans between |d-r| and d+r.
    const low: number = Math.max(
      limb.lower * rise,
      Math.sqrt(Math.max(0, limb.lower ** 2 - (d + r) ** 2)),
    ) - delta.y;
    const high: number = Math.sqrt(Math.max(0, limb.lower ** 2 - (d - r) ** 2)) -
      delta.y;
    function plant(lift: number): Vector {
      const projected: number = limb.lower ** 2 - (delta.y + lift) ** 2;
      // At the upper endpoint the circles are tangent. Avoid amplifying
      // roundoff in the vanishing perpendicular component.
      const along: number = lift === high
        ? r
        : (r * r + d * d - projected) / (2 * d);
      const toward: Vector = V.scale(horizontal, 1 / d);
      const out: Vector = V.cross(toward, up);
      const cross: number = Math.sqrt(Math.max(0, r * r - along * along));
      return V.addScaled(
        V.addScaled(posture.origin, toward, along),
        out,
        limb.hand === "right" ? cross : -cross,
      );
    }
    return { wrist, low, high, plant, d, reachMiss, fitted: posture.fitted };
  }

  function evaluatePair(shareA: number, shareB: number) {
    const left = evaluateSection(a!, wristA, runA, shareA);
    const right = evaluateSection(b!, wristB, runB, shareB);
    const lowerBound: number = Math.max(left.low, right.low, tableFloor);
    const upperBound: number = Math.min(left.high, right.high);
    const liftGap: number = Math.max(0, lowerBound - upperBound);
    const ok: boolean =
      left.reachMiss === 0 &&
      right.reachMiss === 0 &&
      left.d > 0 &&
      right.d > 0 &&
      !AutoMovieGeometryMath.overflowsBinary64(upperBound) &&
      upperBound >= lowerBound;
    return { left, right, lift: upperBound, lowerBound, liftGap, ok };
  }

  // Fast path: accept zero lean immediately when the entered seated poses already
  // admit a common elbow lift above the table (0 LM iterations, 0 Jacobians).
  let coupled = evaluatePair(0, 0);
  if (!coupled.ok) {
    const hasFreedomA: boolean = a.travel > 0;
    const hasFreedomB: boolean = b.travel > 0;
    if (!hasFreedomA && !hasFreedomB) {
      return fail(
        `The wrist height intervals [${coupled.left.low}, ${coupled.left.high}] and [${coupled.right.low}, ${coupled.right.high}] m do not admit a common lift above the table.`,
        {
          termination: "infeasible",
          witness: {
            filmSecond: arrival,
            task: "bracedMeetingCommonLift",
            measured: coupled.liftGap + coupled.left.reachMiss + coupled.right.reachMiss,
            bound: 0,
            unit: "m",
            signedSlack: -(coupled.liftGap + coupled.left.reachMiss + coupled.right.reachMiss),
          },
        },
      );
    }
    const clampUnit = (v: number): number => Math.max(0, Math.min(1, v));
    const project = (x: readonly number[]): number[] => [
      hasFreedomA ? clampUnit(x[0]!) : 0,
      hasFreedomB ? clampUnit(x[1]!) : 0,
    ];
    const leverA: number = a.travel * Q.DEG2RAD * a.lower;
    const leverB: number = b.travel * Q.DEG2RAD * b.lower;
    const solve = K.prepareDescendDigitTasks(2, project, Film.FILM_SITE);
    const startSeeds: readonly (readonly [number, number])[] = [
      [0, 0],
      [hasFreedomA ? 0.5 : 0, hasFreedomB ? 0.5 : 0],
      [hasFreedomA ? 1 : 0, hasFreedomB ? 1 : 0],
    ];
    let bestSolved: ReturnType<typeof evaluatePair> | undefined;
    let bestCost: number = Infinity;
    let lastResult: ReturnType<typeof solve> | undefined;
    for (const seed of startSeeds) {
      const res = solve({
        start: seed,
        read: (x) => {
          const ev = evaluatePair(x[0]!, x[1]!);
          return {
            primary: [ev.left.reachMiss, ev.right.reachMiss, ev.liftGap],
            secondary: [x[0]! * leverA, x[1]! * leverB],
          };
        },
        tolerance: () => 0,
        stopAtTolerance: false,
        maxIterations: 50,
        skipFinalJacobian: true,
      });
      lastResult = res;
      const verified = evaluatePair(res.values[0]!, res.values[1]!);
      if (verified.ok) {
        const leanCost: number = res.values[0]! * leverA +
          res.values[1]! * leverB;
        if (leanCost < bestCost) {
          bestCost = leanCost;
          bestSolved = verified;
        }
      }
    }
    if (!bestSolved) {
      const finalEv = lastResult
        ? evaluatePair(lastResult.values[0]!, lastResult.values[1]!)
        : coupled;
      const residual: number = Math.hypot(
        finalEv.left.reachMiss,
        finalEv.right.reachMiss,
        finalEv.liftGap,
      );
      const termination: AutoMovieSolverTermination =
        lastResult?.termination === "maxIterations"
          ? "exhausted"
          : lastResult?.termination === "singular"
            ? "singular"
            : lastResult?.termination === "nonfinite"
              ? "nonfinite"
              : "stalled";
      return fail(
        `The wrist height intervals [${finalEv.left.low}, ${finalEv.left.high}] and [${finalEv.right.low}, ${finalEv.right.high}] m do not admit a common lift above the table.`,
        {
          termination,
          witness: {
            filmSecond: arrival,
            task: "bracedMeetingCommonLift",
            measured: residual,
            bound: 0,
            unit: "m",
            signedSlack: -residual,
            iterations: lastResult?.metrics.iterations,
            gainRatio: lastResult?.metrics.finalGainRatio ?? null,
          },
        },
      );
    }
    coupled = bestSolved;
  }
  const { left, right, lift } = coupled;
  const from = left.plant(lift);
  const to = right.plant(lift);
  const axis: Vector = V.subtract(to, from);
  if (V.length(axis) <= 0)
    return fail("The planted elbow centres leave no turn axis.");
  const direction = V.normalize(axis);
  const rotate = Q.prepareAxisAngle(direction);
  const low = keys.reduce((min, key) => Math.min(min, key.degrees), Infinity) *
    Q.DEG2RAD;
  const high = keys.reduce((max, key) => Math.max(max, key.degrees), -Infinity) *
    Q.DEG2RAD;
  const localDirection = Rigid.prepareLocalDirection(table.frame);
  // Each coordinate of the rotating endpoint is c + a cos(t) + b sin(t).
  // Minimum jerk traverses the entire angle interval without overshoot.
  // Bound each face half-space at the endpoints and its interior maximum.
  const clears = (
    offset: Vector,
    radius: number,
    padHeight: number,
  ): boolean => {
    const axial = V.scale(direction, V.dot(direction, offset));
    const centre = table.read(V.add(from, axial));
    const cosine = localDirection(V.subtract(offset, axial));
    const sine = localDirection(V.cross(direction, offset));
    function maximum(a: number, b: number): number {
      const peak = Math.atan2(b, a);
      const period = 2 * Math.PI;
      if (peak + period * Math.ceil((low - peak) / period) <= high)
        return Math.hypot(a, b);
      return Math.max(
        a * Math.cos(low) + b * Math.sin(low),
        a * Math.cos(high) + b * Math.sin(high),
      );
    }
    for (const dim of ["x", "z"] as const) {
      const margin = (dim === "x" ? table.width : table.depth) / 2 - radius;
      if (!(centre[dim] + maximum(cosine[dim], sine[dim]) <= margin &&
          -centre[dim] + maximum(-cosine[dim], -sine[dim]) <= margin)) return false;
    }
    return centre.y - maximum(-cosine.y, -sine.y) >=
      radius + Math.max(0, padHeight - table.frame.position.y);
  };
  const { share } = Sampling.prepareMinimumJerk();
  const tracks = new Map<string, IGoalTrack>();
  for (
    const [participant, limb, own, bend] of
    [
      [first, a, left, from],
      [second, b, right, to],
    ] as const
  ) {
    const offset = V.subtract(V.addScaled(own.wrist.position, up, lift), from);
    const { face, radius } = limb;
    if (!face.contains(bend, radius) || !table.contains(bend, radius))
      return fail(`The elbow of ${participant.subject} extends outside its supporting face.`);
    if (!clears(offset, radius, face.frame.position.y))
      return fail(`The forearm of ${participant.subject} leaves the receiving face during the turn.`);
    tracks.set(participant.subject, {
      action: row.action, performer: participant.subject, limb: `${limb.hand}Arm`,
      start: row.entry, end, bearing: true,
      freeArm: { arrival, release, digits: new Set(["spine", "chest"]),
        base: (at) => context.base(participant.subject, at) },
      checkFit({ filmSecond }, subject) {
        if (filmSecond < arrival || filmSecond > release) return;
        const elbow = subject.bones?.[Index[`${limb.hand}LowerArm`]];
        const wrist = subject.bones?.[Index[`${limb.hand}Hand`]];
        const world = Rigid.preparePoint(subject.root);
        const planted = elbow && world(elbow.worldPosition);
        const tip = wrist && world(wrist.worldPosition);
        // A capsule lies in the convex receiving region when both
        // endpoint balls do. Recheck the final bones after other fits.
        if (!planted || !tip || !(V.distance(planted, bend) <= Film.FILM_SITE) ||
            !face.contains(planted, radius) || !table.contains(planted, radius) ||
            !table.contains(tip, radius) || tip.y + Film.FILM_SITE < face.frame.position.y + radius)
          return motionFailure("motion.meeting", "clearance", participant.subject,
            "a planted elbow and a clear forearm", "The fitted arm leaves its support.").errors;
        return;
      },
      at({ filmSecond }) {
        let previous = keys[0]!;
        let angle: number = previous.degrees;
        for (const key of keys) {
          if (filmSecond < key.time) {
            if (previous.time < key.time)
              angle += (key.degrees - angle) * share((filmSecond - previous.time) / (key.time - previous.time));
            break;
          }
          previous = key;
          angle = key.degrees;
        }
        const turn = rotate(angle);
        return { success: true, value: {
          point: V.add(from, Q.rotateVector(turn, offset)),
          rotation: Q.multiply(turn, own.wrist.rotation), bend, fitted: own.fitted,
          contact: limb.palm.frame.position, reach: "exact",
          ...(filmSecond >= arrival && filmSecond <= release ? { touch: true as const } : {}),
        } };
      },
    });
  }
  const current = tracks.get(row.performer)!;
  tracks.delete(row.performer);
  pending.set(key, tracks);
  return { success: true, value: current };
}

type BracedMeeting = Extract<
  Extract<IHumanAction.Part, { type: "reachArm" }>["props"]["brace"],
  object
>["goal"]["target"] extends infer T
  ? T extends { type: "meeting"; meeting: infer M }
    ? M extends { elbows: unknown }
      ? M
      : never
    : never
  : never;

function samePad(a: Contest.IParamsPad, b: Contest.IParamsPad): boolean {
  return a.prop === b.prop && a.point === b.point;
}

function sameBracedRole(
  a: BracedMeeting["roles"][number],
  b: BracedMeeting["roles"][number],
): boolean {
  return a.name === b.name && a.subject === b.subject && a.side === b.side;
}

function sameBracedMeeting(a: BracedMeeting, b: BracedMeeting): boolean {
  if (a === b) return true;
  if (
    a.kind !== b.kind ||
    !samePad(a.surface, b.surface) ||
    !samePad(a.elbows.first, b.elbows.first) ||
    !samePad(a.elbows.second, b.elbows.second) ||
    a.over.x !== b.over.x ||
    a.over.y !== b.over.y ||
    a.over.z !== b.over.z ||
    a.roles.length !== b.roles.length
  )
    return false;
  for (let i = 0; i < a.roles.length; ++i)
    if (!sameBracedRole(a.roles[i]!, b.roles[i]!)) return false;
  return true;
}

function tagString(value: string): string {
  return `${value.length}:${value}`;
}

function tagNumber(value: number): string {
  return value === 0 ? "0" : String(value);
}

function bracedMeetingKey(
  meeting: BracedMeeting,
  arrival: number,
  release: number,
  keys: readonly { time: number; degrees: number }[],
): string {
  const parts: string[] = [
    tagString(meeting.kind),
    tagString(meeting.surface.prop),
    tagString(meeting.surface.point),
    tagString(meeting.elbows.first.prop),
    tagString(meeting.elbows.first.point),
    tagString(meeting.elbows.second.prop),
    tagString(meeting.elbows.second.point),
    tagNumber(meeting.over.x),
    tagNumber(meeting.over.y),
    tagNumber(meeting.over.z),
    String(meeting.roles.length),
  ];
  for (const r of meeting.roles) {
    parts.push(
      tagString(r.name),
      tagString(r.subject),
      typeof r.side === "string" ? tagString(r.side) : tagString(r.side.type),
    );
  }
  parts.push(tagNumber(arrival), tagNumber(release), String(keys.length));
  for (const k of keys) parts.push(tagNumber(k.time), tagNumber(k.degrees));
  return parts.join("|");
}
