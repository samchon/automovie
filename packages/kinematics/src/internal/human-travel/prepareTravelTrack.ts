import {
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { supportSocket } from "../human-support/supportSocket";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { ITravelClock } from "./ITravelClock";
import { travelBearingWait } from "./travelBearingWait";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITravelLeg } from "./ITravelLeg";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";
import { prepareRunningTrack } from "./prepareRunningTrack";
import { prepareTravelLeg } from "./prepareTravelLeg";
import { prepareTravelTurn } from "./prepareTravelTurn";

export function prepareTravelTrack(
  clock: ITravelClock,
  rig: IRig,
  entryPose?: ITravelEntry,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  if (!rig.human || !rig.skeleton || !rig.resolve)
    return motionFailure("motion.travel", "service", null, "a measured standing Human rig",
      "Foot contact needs the rest joints of both legs.");
  const bones: IAutoMovieResolvedBones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  if (!clock.spans) return bind(clock, rig, bones, entryPose);
  const tracks: { start: number; track: ITravelTrack }[] = [];
  const knots = new Map<number, number>();
  const footfalls: ITravelTrack["footfalls"][number][] = [];
  let start = 0;
  for (const [index, span] of clock.spans.entries()) {
    const result = bind(span, rig, bones, index === 0 ? entryPose : undefined);
    if (!result.success) return result;
    tracks.push({ start, track: result.value });
    knots.set(start, 0);
    for (const step of span.footfalls) {
      knots.set(start + step.leave, step.leave);
      knots.set(start + step.time, step.time);
    }
    for (const fall of result.value.footfalls) footfalls.push({ ...fall, time: start + fall.time });
    start += span.seconds;
  }
  const after = Search.prepareFirstAfter(tracks.length, (i) => tracks[i]!.start);
  return { success: true, value: { footfalls, at(t) {
    const span = tracks[Math.max(0, after(t) - 1)]!;
    return span.track.at(knots.get(t) ?? t - span.start);
  } } };
}

function bind(
  clock: ITravelClock,
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  entryPose?: ITravelEntry,
): ReturnType<typeof prepareTravelTrack> {
  if (!clock.footfalls.length) {
    const left = prepareTravelLeg(clock, bones, "left");
    const right = prepareTravelLeg(clock, bones, "right");
    if (!left || !right)
      return motionFailure("motion.travel", "reach", clock.advance, "standing legs spanning the step",
        "Cannot establish two measured leg chains with vertical reach throughout the step.",
        ["props", "steps", "length"]);
    const zero: Vector = { x: 0, y: 0, z: 0 };
    const root = entryPose?.root ?? clock.entry;
    const pose: ITravelPose = {
      root: { position: V.copy(root.position), rotation: Q.copy(root.rotation) },
      velocity: zero,
      angularVelocity: zero,
      joints: [],
      limbs: {
        leftLeg: {
          point: entryPose ? V.copy(entryPose.ankles.left.position) : V.add(root.position, Q.rotateVector(root.rotation, left.ankle)),
          rotation: entryPose ? Q.copy(entryPose.ankles.left.rotation) : Q.copy(root.rotation),
          bend: V.add(root.position, Q.rotateVector(root.rotation, left.pole)),
          reach: "exact",
          planted: true,
        },
        rightLeg: {
          point: entryPose ? V.copy(entryPose.ankles.right.position) : V.add(root.position, Q.rotateVector(root.rotation, right.ankle)),
          rotation: entryPose ? Q.copy(entryPose.ankles.right.rotation) : Q.copy(root.rotation),
          bend: V.add(root.position, Q.rotateVector(root.rotation, right.pole)),
          reach: "exact",
          planted: true,
        },
      },
    };
    return { success: true, value: { footfalls: [], at: () => pose } };
  }
  if (clock.turn) return prepareTravelTurn(clock, bones, clock.turn, entryPose);
  const left: ITravelLeg | null = prepareTravelLeg(clock, bones, "left");
  const right: ITravelLeg | null = prepareTravelLeg(clock, bones, "right");
  if (!left || !right)
    return motionFailure("motion.travel", "reach", clock.advance, "standing legs spanning the step",
      "Cannot establish two measured leg chains with vertical reach throughout the step.",
      ["props", "steps", "length"]);
  const dropLimit: number = Math.max(left.dropLimit, right.dropLimit);
  const pelvisDrop: number = clock.pelvisDrop ?? 0;
  const elevation = Math.abs(clock.exit.position.y - clock.entry.position.y);
  // In a deep crouch walk, raising the heel onto the forefoot ball by the
  // unloaded ankle excess keeps liftoff and touchdown C^0 continuous with toes clear.
  const ballSites = clock.heels || pelvisDrop > 0 ? {
    left: supportSocket(rig, bones, "leftFoot", "ballLeft"),
    right: supportSocket(rig, bones, "rightFoot", "ballRight"),
  } : undefined;
  let crouchHeels = 0;
  if (!clock.heels && pelvisDrop > 0 && ballSites?.left && ballSites.right) {
    const ballMidZ = 0.5 * (ballSites.left.position.z + ballSites.right.position.z);
    for (let iter = 0; iter < 4; ++iter) {
      const spin = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(crouchHeels);
      const shiftL = V.subtract(ballSites.left.position, Q.rotateVector(spin, ballSites.left.position));
      const shiftR = V.subtract(ballSites.right.position, Q.rotateVector(spin, ballSites.right.position));
      const fwdZ = crouchHeels > 0 ? ballMidZ : 0;
      const dzL = (clock.together ? clock.together.z : 1) * (shiftL.z - fwdZ);
      const dzR = (clock.together ? clock.together.z : 1) * (shiftR.z - fwdZ);
      crouchHeels = Math.min(45, Math.max(
        left.pitch(-clock.advance / 2 + dzL, left.vertical - pelvisDrop - shiftL.y - clock.lift),
        left.pitch(clock.advance / 2 + dzL, left.vertical - pelvisDrop - shiftL.y - clock.lift),
        right.pitch(-clock.advance / 2 + dzR, right.vertical - pelvisDrop - shiftR.y - clock.lift),
        right.pitch(clock.advance / 2 + dzR, right.vertical - pelvisDrop - shiftR.y - clock.lift),
      ));
    }
  }
  const baseHeels = clock.heels ?? crouchHeels;
  const balls = baseHeels > 0 ? ballSites : undefined;
  if (baseHeels > 0 && (!balls?.left || !balls.right))
    return motionFailure("motion.travel", "reference", baseHeels, "measured forefoot ball sites for heel elevation",
      "Forefoot heel elevation requires ballLeft and ballRight sockets on the rig.", ["props", "gait", "heels"]);
  const heelRise = baseHeels > 0 && balls?.left && balls.right ? Math.max(
    balls.left.position.y - Q.rotateVector(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(baseHeels), balls.left.position).y,
    balls.right.position.y - Q.rotateVector(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(baseHeels), balls.right.position).y,
  ) : 0;
  // Both chains must stay outside their inner reach spheres even at the
  // greatest possible simultaneous pelvis drop, heel rise and ankle lift.
  for (const leg of [left, right])
    if (!(leg.vertical - Math.max(dropLimit, pelvisDrop) - Math.max(0, heelRise) - elevation - clock.lift > leg.minimum))
      return motionFailure("motion.travel", "reach", clock.lift,
        "a lift below " + (leg.vertical - Math.max(dropLimit, pelvisDrop) - Math.max(0, heelRise) - elevation - leg.minimum) + " metres for this step",
        "The folded reach bound does not cover the swing.", ["props", "steps", "lift"]);

  const legs: Record<"left" | "right", ITravelLeg> = { left, right };
  if (clock.duty) return prepareRunningTrack(clock, legs, clock.duty, entryPose);
  const { entry, footfalls: steps, advance, period } = clock;
  const last: number = steps.length - 1;
  const footfalls: ITravelTrack["footfalls"][number][] = [];
  const movements: Vector[] = [];
  const slope: number = Math.max(left.slopeLimit, right.slopeLimit);
  const enteredRootOffset = entryPose ? V.subtract(entryPose.root.position, entry.position) : undefined;
  const enteredRootSlerp = entryPose ? Q.prepareSlerp(entryPose.root.rotation, entry.rotation) : undefined;
  const enteredAnkleStart = entryPose ? {
    left: V.subtract(entryPose.ankles.left.position, legs.left.ankle),
    right: V.subtract(entryPose.ankles.right.position, legs.right.ankle),
  } : undefined;
  const enteredFootSlerp = entryPose ? {
    left: Q.prepareSlerp(entryPose.ankles.left.rotation, entry.rotation),
    right: Q.prepareSlerp(entryPose.ankles.right.rotation, entry.rotation),
  } : undefined;
  const enteredJoints = entryPose?.joints.filter((j) => !/Leg|Foot|Toes/.test(j.bone)) ?? [];
  // Invert the vertical cubic once for the whole route. The flat foot
  // translates only between the two exits from the bearing band.
  const wait = travelBearingWait(clock.lift);
  const transfer = 1 - 2 * wait;
  const rise = clock.lift - FOOT_BEARING;
  for (const [i, { side, point, time, leave }] of steps.entries()) {
    const from: Vector = i < 2 ? (enteredAnkleStart ? enteredAnkleStart[side] : entry.position) : steps[i - 2]!.point;
    const movement: Vector = V.subtract(point, from);
    // The peak slope of 3u² - 2u³ is 3/2. A half-swing doubles it.
    const peak: number = 1.5 / (time - leave) / transfer;
    const speed: number = peak * Math.hypot(movement.x, movement.z);
    if (!(speed > 0 && speed <= Number.MAX_VALUE &&
        slope * (peak * advance) + (clock.delayedLift ? Math.max(6.75 * rise, FOOT_BEARING / wait) :
          2 * clock.lift) * peak <= Number.MAX_VALUE))
      return motionFailure("motion.travel", "range", i, "representable ankle and pelvis speeds",
        "The step cannot be represented at this scale and period.", ["props", "steps"]);
    movements.push(movement);
    const offset: Vector = legs[side].ankle;
    footfalls.push({ side, time, point: { x: point.x + offset.x, y: point.y, z: point.z + offset.z },
      velocity: { x: 0, y: 0, z: 0 } });
  }
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const blendEnd = steps[0]!.time;
  // Cheetah-Software c71c5a13, common/src/Controllers/FootSwingTrajectory.cpp:17-36,
  // common/include/Math/Interpolation.h:25-49 and common/test/test_footswing.cpp:8-69.
  // One cubic along the route and two vertical cubics meet at the authored apex.
  function at(elapsed: number): ITravelPose {
    const t: number = Math.min(clock.seconds, Math.max(0, elapsed));
    let i: number = Math.min(last, Math.floor(t / period));
    // Division may round onto the neighbouring period at a boundary.
    if (i > 0 && t < steps[i - 1]!.time) --i;
    else if (i < last && t >= steps[i]!.time) ++i;
    const { side, point, time, leave } = steps[i]!;
    const otherSide = side === "left" ? "right" : "left";
    const from: Vector = i < 2 ? (enteredAnkleStart ? enteredAnkleStart[side] : entry.position) : steps[i - 2]!.point;
    const stance: Vector = i === 0 ? (enteredAnkleStart ? enteredAnkleStart[otherSide] : entry.position) : steps[i - 1]!.point;
    const duration: number = time - leave;
    const flying: boolean = t > leave && t < time;
    const u: number = flying ? (t - leave) / duration : t >= time ? 1 : 0;
    const w = Math.max(0, Math.min(1, (u - wait) / transfer));
    const weight: number = Unit.smoothstep(w);
    const rate: number = 6 * w * (1 - w) / duration / transfer;
    const v: number = 2 * Math.min(u, 1 - u);
    let lift: number;
    let liftRate: number;
    if (clock.delayedLift && v < 2 * wait) {
      const s = v / (2 * wait);
      lift = FOOT_BEARING * Unit.smoothstep(s);
      liftRate = FOOT_BEARING * 6 * s * (1 - s) / (duration * wait) * (u < 0.5 ? 1 : -1);
    } else if (clock.delayedLift) {
      lift = FOOT_BEARING + rise * 6.75 * weight * weight * (1 - weight);
      liftRate = rise * 6.75 * weight * (2 - 3 * weight) * rate;
    } else {
      lift = clock.lift * Unit.smoothstep(v);
      liftRate = clock.lift * (12 * v * (1 - v) / duration) * (u < 0.5 ? 1 : -1);
    }
    const movement: Vector = movements[i]!;
    const moving: Vector = u === 1 ? point : V.addScaled(from, movement, weight);

    // IHMC 4d2cfccb, MovingMidFootZUpGroundFrame.java:47-84 and
    // MovingMidFootZUpGroundFrameTest.java:37-90,95-137. The horizontal
    // root follows the midpoint displacement of the two ankle frames.
    const root: Vector = V.addScaled(stance, V.subtract(moving, stance), 0.5);
    let rootRotation = { ...entry.rotation };
    const blendU = entryPose && blendEnd > 0 ? Math.min(1, Math.max(0, t / blendEnd)) : 1;
    const blendRem = entryPose ? 1 - Unit.smoothstep(blendU) : 0;
    if (entryPose && blendRem > 0) {
      // Blend from the actual entered root into the nominal mid-foot frame over step 0.
      const nominalStart = V.scale(V.add(enteredAnkleStart!.left, enteredAnkleStart!.right), 0.5);
      const startDelta = V.subtract(entryPose.root.position, nominalStart);
      root.x += startDelta.x * blendRem;
      root.y += startDelta.y * blendRem;
      root.z += startDelta.z * blendRem;
      rootRotation = enteredRootSlerp!(1 - blendRem);
    }
    const closeStart = steps[last]!.leave;
    const closeSpan = clock.seconds - closeStart;
    const styleOpen = blendEnd;
    const styleCloseSpan = closeSpan;
    const styleCloseStart = closeStart;
    let styleFactor = 1;
    let styleRate = 0;
    if (styleOpen > 0 && t < styleOpen) {
      const s = t / styleOpen;
      styleFactor = Unit.smoothstep(s);
      styleRate = 6 * s * (1 - s) / styleOpen;
    } else if (styleCloseSpan > 0 && t > styleCloseStart) {
      const s = (t - styleCloseStart) / styleCloseSpan;
      styleFactor = 1 - Unit.smoothstep(s);
      styleRate = -6 * s * (1 - s) / styleCloseSpan;
    }
    const heelOpenStart = steps[0]!.leave;
    const heelOpenSpan = blendEnd - heelOpenStart;
    let heelFactor = styleFactor;
    if (heelOpenSpan > 0 && t < blendEnd) {
      heelFactor = t <= heelOpenStart ? 0 : Unit.smoothstep((t - heelOpenStart) / heelOpenSpan);
    }
    const heelDeg = baseHeels * heelFactor;
    const heelSpin = heelDeg ? pitch(heelDeg) : undefined;
    const ankleShiftLocal = (legSide: "left" | "right"): Vector => {
      if (!heelSpin || !balls) return { x: 0, y: 0, z: 0 };
      const ball = balls[legSide]!.position;
      return V.subtract(ball, Q.rotateVector(heelSpin, ball));
    };
    const leftShiftLocal = ankleShiftLocal("left");
    const rightShiftLocal = ankleShiftLocal("right");
    const leftHeelShift = heelDeg ? Q.rotateVector(entry.rotation, leftShiftLocal) : leftShiftLocal;
    const rightHeelShift = heelDeg ? Q.rotateVector(entry.rotation, rightShiftLocal) : rightShiftLocal;
    // On forefoot support (authored heel elevation or deep crouch dorsiflexion),
    // align the root horizontally over the forefoot ball midpoint so the
    // capture point stays centred over the ball support base.
    let fwdShiftZ = 0;
    if (heelDeg > 0 && balls) {
      fwdShiftZ = 0.5 * (balls.left!.position.z + balls.right!.position.z) * heelFactor;
      const fwdShift = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: fwdShiftZ });
      root.x += fwdShift.x;
      root.z += fwdShift.z;
    }
    const span: number = clock.together || i === 0 || i === last ? advance : 2 * advance;
    const opening = clock.together ? i % 2 === 0 : i === 0;
    const relative: number = (span * weight - (opening ? 0 : advance)) / 2;
    const relativeRate: number = (span / 2) * rate;
    let drop: number = pelvisDrop * styleFactor;
    let dropRate: number | null = pelvisDrop * styleRate;
    const foreShiftOf = (legSide: "left" | "right"): number => {
      const localShift = legSide === "left" ? leftShiftLocal : rightShiftLocal;
      // leg.fore is (ankle - hip).z, so shifting ankle by localShift and hip by fwdShift changes fore by (localShift - fwdShift).
      const dz = localShift.z - fwdShiftZ;
      return clock.together ? clock.together.z * dz : dz;
    };
    // ozz-animation 744eb9d9 samples/foot_ik/sample_foot_ik.cc:257-286.
    // Lower the pelvis by the greater of the two required corrections.
    function constrain(leg: ITravelLeg, legSide: "left" | "right", swing: boolean, baseY: number): void {
      const shiftY = legSide === "left" ? leftShiftLocal.y : rightShiftLocal.y;
      const fore: number = leg.fore + (swing ? relative : -relative) + foreShiftOf(legSide);
      const depth: number = leg.depth(fore);
      const sink: number = leg.vertical + (root.y - (baseY + shiftY)) - (swing ? lift : 0) - depth;
      const speed: number = fore / depth * (swing ? relativeRate : -relativeRate) - (swing ? liftRate : 0);
      if (sink > drop) {
        drop = sink;
        dropRate = speed;
      } else if (sink === drop && speed !== dropRate) dropRate = null;
    }
    if (relative !== 0 || elevation > 0 || heelDeg > 0 || fwdShiftZ !== 0) {
      constrain(legs[side], side, true, moving.y);
      constrain(legs[otherSide], otherSide, false, stance.y);
    }
    root.y -= drop;
    function goal(leg: ITravelLeg, legSide: "left" | "right", swing: boolean): IAutoMovieHumanLimbGoal {
      const basePos = swing ? moving : stance;
      const shift = legSide === "left" ? leftHeelShift : rightHeelShift;
      const shiftY = legSide === "left" ? leftShiftLocal.y : rightShiftLocal.y;
      const ankle: Vector = V.add(V.add(basePos, leg.ankle), shift);
      if (swing) ankle.y += lift;
      const planted: boolean = !swing || !flying;
      const toe: number = planted ? 0
        : leg.pitch((clock.together?.z ?? 1) * relative + foreShiftOf(legSide), leg.vertical - drop - shiftY - lift);
      let baseRot = entry.rotation;
      if (enteredFootSlerp && i < 2) {
        if (!swing && i === 0) baseRot = entryPose!.ankles[legSide].rotation;
        else if (swing && i < 2) baseRot = enteredFootSlerp[legSide](weight);
      }
      const totalPitch = Math.max(heelDeg, toe);
      const contactSocket = heelDeg > 0 && balls ? balls[legSide]!.position : { x: 0, y: -leg.ankle.y, z: 0 };
      return {
        point: ankle, bend: V.add(root, leg.pole),
        rotation: totalPitch ? Q.multiply(baseRot, pitch(totalPitch)) : { ...baseRot },
        reach: "exact", planted,
        // The contact directly below the ankle shares the footfall's
        // horizontal coordinates in this upright, level stance.
        ...(planted ? { contact: contactSocket } : {}),
      };
    }
    const velocity: Vector = V.scale(movement, rate / 2);
    // Opposite arm and leg advance together. The closing pair squares up
    // with no residual swing. The walk contract sets 15 degrees per unit.
    const armAmp = clock.arms ? clock.arms.shoulder : (clock.armSwing ?? 0) * 15;
    const swing = armAmp * (relative * 2 / advance) *
      (clock.together?.z ?? 1) * (side === "left" ? -1 : 1);
    const outJoints: ITravelPose["joints"][number][] = swing || clock.elbows ? [
      { bone: "leftUpperArm", flexion: swing, abduction: clock.elbows || null, twist: null },
      { bone: "rightUpperArm", flexion: -swing, abduction: clock.elbows || null, twist: null },
    ] : [];
    if (heelDeg > 0) {
      outJoints.push(
        { bone: "leftToes", flexion: heelDeg, abduction: null, twist: null },
        { bone: "rightToes", flexion: heelDeg, abduction: null, twist: null },
      );
    }
    if (clock.arms && (clock.arms.elbow > 0 || clock.arms.swing > 0)) {
      const baseElbow = clock.arms.elbow * styleFactor;
      const deltaElbow = clock.arms.swing * (relative * 2 / advance) * (clock.together?.z ?? 1) * (side === "left" ? -1 : 1);
      outJoints.push(
        { bone: "leftLowerArm", flexion: Math.max(0, baseElbow + deltaElbow), abduction: null, twist: null },
        { bone: "rightLowerArm", flexion: Math.max(0, baseElbow - deltaElbow), abduction: null, twist: null },
      );
    }
    if (enteredJoints.length && t < blendEnd) {
      for (const ej of enteredJoints) {
        if (ej.bone === "leftUpperArm" || ej.bone === "rightUpperArm") continue;
        outJoints.push({
          bone: ej.bone,
          flexion: ej.flexion !== null ? ej.flexion * blendRem : null,
          abduction: ej.abduction !== null ? ej.abduction * blendRem : null,
          twist: ej.twist !== null ? ej.twist * blendRem : null,
        });
      }
    }
    const nonStandardVelocity = (enteredRootOffset !== undefined && blendRem > 0) || elevation > 0 ||
      pelvisDrop > 0 || baseHeels > 0;
    return {
      root: { position: root, rotation: rootRotation },
      velocity: nonStandardVelocity || dropRate === null ? null : { ...velocity, y: -dropRate },
      angularVelocity: { x: 0, y: 0, z: 0 },
      joints: outJoints,
      limbs: {
        leftLeg: goal(legs.left, "left", side === "left"),
        rightLeg: goal(legs.right, "right", side === "right"),
      },
    };
  }
  const sweep = clock.elbows || pelvisDrop > 0 || clock.heels || clock.arms || entryPose || elevation > 0
    ? undefined : { clock, drop: dropLimit };
  return { success: true, value: { at, footfalls, sweep } };
}
