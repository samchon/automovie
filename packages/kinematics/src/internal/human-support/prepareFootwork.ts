import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IBearingCourse } from "./IBearingCourse";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { footBend } from "./footBend";
import { pitchFoot } from "./pitchFoot";
import { prepareFootContact } from "./prepareFootContact";
import { prepareForefoot } from "./prepareForefoot";
import { sameAttitude } from "./sameAttitude";
import { supportLength } from "./supportLength";
import { supportSocket } from "./supportSocket";
import { supportSwing } from "./supportSwing";

export function prepareFootwork(
  input: ISupportInput,
  props: Omit<Base.IFootwork<string>, "phases">,
  operation?: Extract<IHumanAction.Part, { type: "footPlant" | "footSlide" | "stepShuffle" | "stepLunge" }>,
  course?: IBearingCourse,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, bones, root, rig, times } = input;
  const shuffle = operation?.type === "stepShuffle";
  const multi = shuffle || operation?.type === "stepLunge";
  const single = multi ? undefined : operation;
  const { action, performer } = row;
  const start = times.get(props.start), end = times.get(props.end);
  const fail = (
    field: string,
    reason: string,
    kind = "service",
    index?: number,
  ) =>
    motionFailure(
      "motion.footwork",
      kind,
      action,
      "a measured level step on the action clock",
      reason,
      index === undefined ? ["props", field] : ["props", field, index],
    );
  if (
    start === undefined ||
    end === undefined ||
    !(row.interval.start <= start &&
    start < end &&
    end <= input.end)
  )
    return fail("start", "The footwork needs a positive window.", "timing");
  if (props.bounce || root.rotation.x || root.rotation.z)
    return fail("bounce", "Bounce and inclined entry need a separate pelvis path.");
  const platform = props.on === undefined
    ? undefined
    : input.station({ type: "root", entity: props.on });
  if (props.on !== undefined && !platform)
    return fail("on", "The foot support is not stationary.", "reference");
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const world = Rigid.prepareCompose(root);
  const contacts: Reader.IContact[] = [];
  const pivots: { side: Side; start: number; end: number; apply: NonNullable<ReturnType<typeof prepareForefoot>> }[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const knots = new Set([start, end]);
  const opening: number = start;
  let contact: ReturnType<typeof prepareFootContact>["value"];
  function leg(side: Side) {
    const upper = bones[Index[`${side}UpperLeg`]], lower = bones[Index[`${side}LowerLeg`]];
    const foot = bones[Index[`${side}Foot`]];
    if (!upper || !lower || !foot) return undefined;
    const hip = Q.rotateVector(root.rotation, upper.worldPosition);
    const thigh = V.distance(upper.worldPosition, lower.worldPosition);
    const shin = V.distance(lower.worldPosition, foot.worldPosition);
    if (!(thigh > 0 &&
      shin > 0 &&
      thigh + shin <= Number.MAX_VALUE))
      return undefined;
    const pole = V.add(
      hip,
      Q.rotateVector(root.rotation, { x: 0, y: 0, z: thigh }),
    );
    const initial = world(Rigid.bone(foot));
    const knee = Rigid.preparePoint(root)(lower.worldPosition);
    const steps: IStep[] = [];
    const previous = input.entry.find((c) => c.part === side + "Foot");
    let support: Reader.IContact["support"] = platform?.support ?? previous?.support ??
      { kind: "ground", height: root.position.y };
    let socket: Vector | undefined;
    let plant = row.interval.start;
    let current = initial;
    let highest = initial.position.y, lowest = initial.position.y;
    function hold(until: number): void {
      if (single?.props.side === side) return;
      if (plant < until || (plant === until && until === input.end))
        contacts.push({ performer, action, kind: "plant", part: `${side}Foot`, counterpart: null,
          start: plant, end: until, support, socket: socket ? { type: "point", point: socket } : previous?.socket });
    }
    function at(second: number, left: boolean) {
      if (contact && single?.props.side === side)
        return { ...contact.at(second, left), free: false };
      let lo = 0, hi = steps.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (
          steps[mid]!.start < second ||
          (!left &&
          steps[mid]!.start === second)
        )
          lo = mid + 1;
        else hi = mid;
      }
      const step = steps[lo - 1];
      const moving = step &&
        (second < step.end ||
        (left &&
        second === step.end));
      const sample = step
        ? step.swing(second)
        : { frame: initial, velocity: zero };
      return {
        ...sample,
        planted: !moving,
        free: !!moving && !step.slide,
        contact: moving ? undefined : step?.socket,
      };
    }
    const tip = supportSocket(
      rig,
      bones,
      `${side}Foot`,
      side === "left" ? "toeLeft" : "toeRight",
    )?.position;
    return {
      initial,
      hip,
      pole,
      knee,
      thigh,
      shin,
      tip,
      reach: thigh + shin,
      inner: Math.abs(thigh - shin),
      at,
      hold,
      get frame() {
        return current;
      },
      get highest() {
        return single?.props.side === side && contact
          ? contact.highest
          : highest;
      },
      get lowest() {
        return single?.props.side === side && contact ? contact.lowest : lowest;
      },
      move(
        step: IStep,
        target: Frame,
        next: Reader.IContact["support"],
        lift: number,
        toe?: Vector,
      ) {
        if (toe) socket = toe;
        hold(step.start);
        steps.push(step);
        highest = Math.max(highest, current.position.y + lift, target.position.y);
        lowest = Math.min(lowest, target.position.y);
        current = target;
        socket = step.socket;
        support = next;
        plant = step.end;
      },
    };
  }
  const a = leg("left"), b = leg("right");
  if (!a || !b)
    return fail("steps", "Both leg chains must be measured.", "reference");
  const legs = { left: a, right: b };
  const middle = V.scale(V.add(a.initial.position, b.initial.position), 0.5);
  const offset = V.subtract(root.position, middle);
  if (single) {
    const result = prepareFootContact(
      input,
      single,
      legs[single.props.side].initial,
      start,
      end,
    );
    if (!result.success) return result;
    contact = result.value;
    contacts.push(...contact.contacts);
    for (const knot of contact.knots) knots.add(knot);
  }
  let last = start;
  let transfer = start;
  const controls: [Vector, Vector][] = [];
  let open = false;
  let clearance: number | undefined;
  for (const [index, step] of props.steps.entries()) {
    const { side, stay, slide, point = "ball" } = step;
    const leave = step.leave === undefined ? last : times.get(step.leave);
    const touch = times.get(step.time);
    const drag = shuffle &&
      slide &&
      index % 2 === 1 &&
      operation.props.follow?.type === "drag";
    if (leave === undefined || touch === undefined ||
        !((drag ? last <= touch : last <= leave) &&
          leave < touch &&
          touch <= end))
      return fail("steps", "A step is out of order or leaves no stance foot.", "timing", index);
    // A following drag starts and ends no earlier than its leader. With
    // identical monotone easing, relative travel is bounded by one stride.
    // Include this fully open stance even if the two swings overlap.
    if (drag && leave < last && !open) {
      controls.push([a.frame.position, b.frame.position]);
      open = true;
    }
    // Heel rise accompanies the opposite foot's transfer. Waiting
    // until it lands compresses the weight shift into double support.
    const opposite = index > 0 && props.steps[index - 1]!.side !== side;
    const loaded = opposite ? transfer : last;
    const raised = opposite ? last : leave;
    transfer = leave;
    last = touch;
    const site = point + (side === "left" ? "Left" : "Right");
    const socket = supportSocket(rig, bones, `${side}Foot`, site);
    const target = input.station(step.target);
    if (!target || !socket)
      return fail("steps", "Missing footprint or " + site + ".", "reference", index);
    const foot = legs[side];
    const from = Rigid.preparePoint(foot.frame)(socket.position);
    if (stay !== undefined) {
      if (!(stay >= 0 &&
        stay <= Number.MAX_VALUE))
        return fail("steps", "Invalid stay radius.", "range", index);
      if (V.distance(from, target.frame.position) <= stay) continue;
    }
    // A retained ground plane is exact. A projected height read from the
    // entered sole can differ by FK roundoff, especially in a crouch.
    const previous = input.entry.find((c) => c.part === side + "Foot")?.support;
    const height = previous?.kind === "ground"
      ? (previous.frame?.position.y ?? previous.height)
      : root.position.y;
    const sameFloor = height !== undefined && target.support.kind === "ground" &&
      Math.abs(target.frame.position.y - height) <= 128 * Number.EPSILON * Math.max(1, Math.abs(height));
    const frame = sameFloor
      ? { ...target.frame, position: { ...target.frame.position, y: height } }
      : target.frame;
    const rotation = step.kept
      ? foot.initial.rotation
      : Q.multiply(
          Q.multiply(frame.rotation, { x: 0, y: 0, z: 1, w: 0 }),
          Q.inverse(socket.rotation),
        );
    const next = {
      rotation,
      position: V.subtract(
        frame.position,
        Q.rotateVector(rotation, socket.position),
      ),
    };
    const level = sameFloor ||
      frame.position.y === root.position.y ||
      (step.kept &&
      frame.position.y === from.y);
    if (frame.rotation.x || frame.rotation.z || !level ||
        (slide &&
          (next.position.y !== foot.frame.position.y ||
          !sameAttitude(rotation, foot.frame.rotation))))
      return fail("steps", "Only level contacts and fixed-attitude slides are supported.", "service", index);
    if (!slide && clearance === undefined) {
      if (props.lift !== undefined)
        clearance = supportLength(props.lift, rig, performer);
      else {
        const use = row.defaults.find((d) => d.key === "step.clearance");
        if (use && use.unit === "m" && typeof use.value === "number" && use.source.type !== "provisional" &&
            (use.source.type === "cited" ? use.source.citation : use.source.formula).trim()) clearance =
              use.value;
      }
      if (clearance === undefined)
        return fail("lift", "Missing explicit lift or sourced step.clearance.");
      if (!(clearance > 0 &&
        clearance <= Number.MAX_VALUE))
        return fail("lift", "Invalid swing height.", "range");
    }
    const lift = slide ? 0 : clearance!;
    // A tandem step passes the planted ankle at the entered stance width.
    // The control points put the lateral transfer before the forward
    // crossing, then reverse the order on approach to the next plant.
    let pass: { before: Vector; apex: Vector; after: Vector } | undefined;
    if (platform && !slide && rig.human) {
      const other = side === "left" ? b : a;
      const across = Q.rotateVector(root.rotation, { x: 1, y: 0, z: 0 });
      const forward = Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 });
      const width = V.dot(
        V.subtract(foot.initial.position, other.initial.position),
        across,
      );
      const startPoint = V.subtract(foot.frame.position, other.frame.position);
      const endPoint = V.subtract(next.position, other.frame.position);
      if (V.dot(startPoint, forward) <= 0 && V.dot(endPoint, forward) >= 0 &&
          Math.abs(V.dot(endPoint, across)) < Math.abs(width)) {
        const apex = V.addScaled(other.frame.position, across, width);
        const before = V.addScaled(apex, forward, V.dot(startPoint, forward));
        const after = V.addScaled(apex, forward, V.dot(endPoint, forward));
        pass = { before, apex, after };
        for (const control of [before, after])
          controls.push(side === "left" ? [control, other.frame.position] : [other.frame.position, control]);
      }
    }
    const swing = supportSwing(
      foot.frame,
      next,
      leave,
      touch,
      lift,
      undefined,
      pass,
      !!rig.human && !slide,
    );
    if (!swing)
      return fail("steps", "Swing exceeds the representable time or distance range.", "range", index);
    let toe: Vector | undefined;
    if (step.forefoot) {
      const following = props.steps[index + 1];
      const settle = following
        ? following.leave === undefined
          ? touch
          : times.get(following.leave)
        : end;
      toe =
        supportSocket(rig, bones, `${side}Foot`, side === "left" ? "toeLeft" : "toeRight")?.position;
      const pivot = toe && settle !== undefined && !slide && !operation && !platform && !course &&
        (pivots.at(-1)?.end ?? start) <= loaded &&
        !props.weight?.length && !props.sink?.length &&
        prepareForefoot(foot, side === "left" ? b : a, toe, next, loaded, raised, leave, touch, settle, offset, lift);
      if (!pivot || settle === undefined)
        return fail("steps", "A heel rise requires a measured trailing toe, stance and settling time.", "parameter", index);
      pivots.push({ side, start: loaded, end: settle, apply: pivot });
    }
    foot.move(
      {
        start: leave,
        end: touch,
        swing,
        socket: socket.position,
        slide: !!slide,
      },
      next,
      platform?.support ?? (sameFloor ? { kind: "ground", frame } : target.support),
      lift,
      toe,
    );
    if (slide) contacts.push({ performer, action, part: `${side}Foot`, start: leave,
      end: touch, kind: "bear", counterpart: null, socket: { type: "point", point: socket.position },
      support: platform?.support ?? (sameFloor ? { kind: "ground", height: frame.position.y } : target.support) });
    knots.add(leave).add(leave + (touch - leave) / 2).add(touch);
    if (!slide) footfalls.push({
      id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "footwork", index]),
      performer, filmSecond: touch, foot: `${side}Foot`, point: frame.position, velocity: zero,
    });
  }
  a.hold(input.end);
  b.hold(input.end);
  const depths = new Map<number, number>([
    [start, 0],
    [end, 0],
  ]);
  const shifts = new Map<number, Vector>([
    [start, zero],
    [end, zero],
  ]);
  let sinkBound = 0, shiftBound = 0;
  last = -Infinity;
  for (const [i, { time, depth }] of (props.sink ?? []).entries()) {
    const t = times.get(time);
    if (t === undefined || !(t >= start && t > last && t <= end))
      return fail("sink", "Unknown or unordered sink instant.", "timing", i);
    if (typeof depth !== "number" && "type" in depth)
      return fail("sink", "Knee flexion needs a crouch law.", "service", i);
    const metres = supportLength(depth, rig, performer);
    if (metres === undefined || !(metres >= 0 && metres <= Number.MAX_VALUE))
      return fail("sink", "Expected a measured nonnegative depth.", "range", i);
    depths.set(t, metres);
    knots.add(t);
    sinkBound = Math.max(sinkBound, metres);
    last = t;
  }
  last = -Infinity;
  for (const [i, { time, side, share }] of (props.weight ?? []).entries()) {
    const t = times.get(time);
    if (t === undefined || !(t >= start && t > last && t <= end))
      return fail("weight", "Unknown or unordered weight instant.", "timing", i);
    const near = legs[side].at(t, false).frame.position;
    const far = legs[side === "left" ? "right" : "left"].at(
      t,
      false,
    ).frame.position;
    const half = V.scale(V.subtract(near, far), 0.5);
    half.y = 0;
    const length = V.length(half);
    if (typeof share !== "number" && "type" in share)
      return fail("weight", "The weight needs a resolved distance.", "service", i);
    const distance = supportLength(share, rig, performer);
    if (distance === undefined || !(distance >= 0 &&
      distance <= Number.MAX_VALUE) ||
        (typeof share === "number" && share > 1))
      return fail("weight", "Expected a share in [0,1] or a nonnegative distance.", "range", i);
    const shift = V.scale(
      half,
      typeof share === "number"
        ? share
        : length
          ? Math.min(distance / length, 1)
          : 0,
    );
    shifts.set(t, shift);
    shiftBound = Math.max(shiftBound, V.length(shift));
    knots.add(t);
    last = t;
  }
  const rates = new Map<number, Vector>();
  let yaw: ReturnType<typeof poseCurve> | undefined;
  let turnBound: number = 0;
  if (course) {
    const guide = new Set([end, ...course.knots]);
    for (const step of props.steps) {
      if (step.leave !== undefined) guide.add(times.get(step.leave)!);
      guide.add(times.get(step.time)!);
    }
    const entry = course.at(course.start);
    const inverse = Q.inverse(entry.rotation);
    const angles = new Map<number, number>([[start, 0]]);
    let heading: number = 0;
    for (const second of course.knots) {
      const turn = Q.multiply(course.at(second).rotation, inverse);
      const direction = Q.rotateVector(turn, { x: 0, y: 0, z: 1 });
      const angle = V.heading(direction);
      if (!Number.isFinite(angle) || Q.rotateVector(turn, { x: 0, y: 1, z: 0 }).y <
          Math.cos(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD))
        return fail("steps", "The course must rotate about the vertical.", "service");
      heading = angle + 360 * Math.round((heading - angle) / 360);
      angles.set(second, heading);
    }
    yaw = curve(angles);
    const width = Math.max(
      Math.hypot(a.hip.x, a.hip.z),
      Math.hypot(b.hip.x, b.hip.z),
    );
    turnBound = 2 * width * Math.sin(Math.min(180, yaw.extent) * Q.DEG2RAD / 2);
    function aim(second: number): Vector | undefined {
      const origin = course!.anchor(course!.at(second));
      if (!origin) return undefined;
      const left = a!.at(second, false).frame.position, right = b!.at(second, false).frame.position;
      const center = V.add(offset, V.scale(V.add(left, right), 0.5));
      return { ...V.subtract(origin, center), y: 0 };
    }
    for (const second of guide) {
      const shift = aim(second);
      if (!shift)
        return fail("steps", "The upper arm cannot reach the course.", "reach");
      shifts.set(second, shift);
      shiftBound = Math.max(shiftBound, V.length(shift));
      knots.add(second);
    }
    for (const { start, end } of course.transfers) {
      const mid = start + (end - start) / 2;
      const shift = aim(mid);
      if (!shift)
        return fail("steps", "The arm cannot follow the lifted support.", "reach");
      // Horizontal swing progress is smoothstep. Its midpoint derivative
      // is 3/2, while the vertical derivative there vanishes.
      const delta = V.subtract(shifts.get(end)!, shifts.get(start)!);
      rates.set(mid, V.scale(delta, 1.5 / (end - start)));
      shifts.set(mid, shift);
      shiftBound = Math.max(shiftBound, V.length(shift) + V.length(delta) / 4);
      knots.add(mid);
    }
  }
  function curve(values: Map<number, number>, axis?: "x" | "z") {
    return poseCurve([...values].sort(([x], [y]) => x - y).map((
      [second, value],
    ) =>
      ({ second, value, stop: true, velocity: axis && rates.get(second)?.[axis] })));
  }
  const sink = curve(depths);
  const x = curve(new Map([...shifts].map(([t, p]) => [t, p.x])), "x");
  const z = curve(new Map([...shifts].map(([t, p]) => [t, p.z])), "z");
  if (!(x.speed + z.speed + sink.speed <= Number.MAX_VALUE))
    return fail("sink", "Unrepresentable pelvis velocity.", "range");
  // IHMC 4d2cfccb1e23 MovingMidFootZUpGroundFrame.java:47-84 and
  // MovingMidFootZUpGroundFrameTest.java:37-137. Follow the ankle midpoint
  // displacement. Each quadratic lies in its control triangle, so include
  // its off-curve vertices in the convex horizontal reach bound.
  const ordered = [...knots].sort((p, q) => p - q);
  let dropBound = sinkBound;
  for (let i = 0; i < ordered.length + controls.length; ++i) {
    const t = ordered[i];
    const p = t === undefined
      ? controls[i - ordered.length]![0]
      : a.at(t, false).frame.position;
    const q = t === undefined
      ? controls[i - ordered.length]![1]
      : b.at(t, false).frame.position;
    const centre = V.add(offset, V.scale(V.add(p, q), 0.5));
    for (const chain of [a, b]) {
      const ankle = chain === a ? p : q;
      const hip = V.add(centre, chain.hip);
      const ratio = (Math.hypot(hip.x - ankle.x, hip.z - ankle.z) +
        shiftBound +
        turnBound) /
        chain.reach;
      if (!(ratio <
        1))
        return fail("steps", "The horizontal step exceeds the reach bound.", "reach");
      const depth = chain.reach * Math.sqrt((1 - ratio) * (1 + ratio));
      dropBound =
        Math.max(dropBound, root.position.y + chain.hip.y - chain.lowest - depth);
    }
  }
  for (const chain of [a, b])
    if (
      !(root.position.y + chain.hip.y - chain.highest - dropBound >
      chain.inner)
    )
      return fail("lift", "Pelvis and swing exceed the folded reach bound.", "reach");
  const turnAround = yaw && Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function at(second: number, left: boolean): ITravelPose {
    const l = a!.at(second, left), r = b!.at(second, left);
    const dx = x.at(second, left), dz = z.at(second, left), dy = sink.at(second, left);
    const position = V.add(
      offset,
      V.scale(V.add(l.frame.position, r.frame.position), 0.5),
    );
    position.x += dx.value;
    position.z += dz.value;
    position.y = root.position.y - dy.value;
    const velocity = V.scale(V.add(l.velocity, r.velocity), 0.5);
    velocity.x += dx.rate;
    velocity.z += dz.rate;
    velocity.y = -dy.rate;
    const angle = yaw?.at(second, left);
    const turn = angle && turnAround?.(angle.value);
    const spin = angle ? { x: 0, y: angle.rate * Q.DEG2RAD, z: 0 } : zero;
    const leftHip = turn ? Q.rotateVector(turn, a!.hip) : a!.hip;
    const rightHip = turn ? Q.rotateVector(turn, b!.hip) : b!.hip;
    let kink = false;
    // ozz-animation 744eb9d99f60 samples/foot_ik/sample_foot_ik.cc:257-286.
    // Intersect the vertical through each hip with its ankle reach sphere.
    for (const chain of [legs.left, legs.right]) {
      const foot = chain === legs.left ? l : r;
      const hip = chain === legs.left ? leftHip : rightHip;
      const d = V.subtract(V.add(position, hip), foot.frame.position);
      const ratio = Math.hypot(d.x, d.z) / chain.reach;
      const h = chain.reach * Math.sqrt((1 - ratio) * (1 + ratio));
      const ceiling = foot.frame.position.y + h - chain.hip.y;
      const rate = foot.velocity.y - (d.x * (velocity.x + spin.y * hip.z -
        foot.velocity.x) +
        d.z * (velocity.z - spin.y * hip.x - foot.velocity.z)) / h;
      if (ceiling < position.y) {
        position.y = ceiling;
        velocity.y = rate;
        kink = false;
      } else if (ceiling === position.y && velocity.y !== rate) kink = true;
    }
    let low = 0, high = pivots.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (pivots[mid]!.end <= second) low = mid + 1;
      else high = mid;
    }
    const pivot = pivots[low];
    const rising = pivot && second >= pivot.start ? pivot.side : undefined;
    if (rising)
      pivot!.apply(second, rising === "left" ? l : r, rising === "left" ? r : l, position, velocity);
    function goal(side: Side): IAutoMovieHumanLimbGoal {
      const foot = side === "left" ? l : r;
      // At entry even a straight knee already has a known clinical pose.
      if (multi && second <= opening) return {
        point: legs[side].initial.position, rotation: legs[side].initial.rotation, reach: "exact",
        planted: foot.planted, contact: foot.contact, bend: legs[side].knee,
      };
      const pole = V.add(
        position,
        turn ? Q.rotateVector(turn, legs[side].pole) : legs[side].pole,
      );
      const { thigh, shin } = legs[side];
      const hip = V.add(position, side === "left" ? leftHip : rightHip);
      // A pitch about the ankle would drop the forefoot into the floor the
      // swing has just cleared, so the heel rises about the toe.
      const tip = legs[side].tip;
      const frame = rig.human && !operation && !platform && !course && foot.free && tip
        ? pitchFoot(
            hip,
            foot.frame,
            thigh,
            shin,
            tip,
            Rom.ANKLE_DORSIFLEXION.unloaded,
          )
        : foot.frame;
      return {
        point: frame.position,
        rotation: frame.rotation,
        reach: "exact",
        planted: foot.planted,
        contact: foot.contact,
        bend: rig.human ? footBend(hip, frame, thigh, shin, pole) : pole,
      };
    }
    return {
      root: multi && second <= opening
        ? root
        : {
            position,
            rotation: turn ? Q.multiply(turn, root.rotation) : root.rotation,
          },
      velocity: kink ? null : velocity,
      angularVelocity: spin,
      joints: [],
      limbs: { leftLeg: goal("left"), rightLeg: goal("right") },
    };
  }
  return { success: true, value: { contacts, knots: ordered, footfalls, at } };
}

interface IStep {
  start: number;
  end: number;
  swing: NonNullable<ReturnType<typeof supportSwing>>;
  socket: Vector;
  slide: boolean;
}
