import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IStepClock } from "./IStepClock";
import { prepareStepSwing } from "./prepareStepSwing";
import { stepWindows } from "./stepWindows";

export function prepareStepTrack(
  clock: IStepClock, rig: IRig, { row }: IHumanAction,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const owner: string = "motion.stepOver";
  const { performer, action, interval } = row;
  const windows: ReturnType<typeof stepWindows> = stepWindows(clock, row);
  if (!windows) return motionFailure(owner, "timing", action, "four ordered swing instants",
    "The placed clock cannot identify both complete swings.", ["props", "times"]);
  if (
    !rig.human ||
    !rig.resolve ||
    !rig.skeleton ||
    row.entryBase !== "standing"
  )
    return motionFailure(owner, "base", performer, "a measured standing Human",
      "Crossing requires both standing leg chains.");
  const bones: IAutoMovieResolvedBones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const first: ReturnType<typeof prepareStepSwing> = prepareStepSwing(
    clock,
    rig,
    bones,
    windows.lead,
  );
  if (!first.success) return first;
  const last: ReturnType<typeof prepareStepSwing> = prepareStepSwing(
    clock,
    rig,
    bones,
    windows.trail,
  );
  if (!last.success) return last;
  const lead: Swing = first.value;
  const trail: Swing = last.value;
  const drop: number = Math.max(lead.leg.dropLimit, trail.leg.dropLimit);
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const { entry, exit } = clock;
  const heading: Vector = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const knots: Set<number> = new Set([interval.start, interval.end]);
  for (const swing of [lead, trail]) {
    if (!(swing.leg.vertical - drop - swing.lift > swing.leg.minimum &&
        swing.leg.slopeLimit * Math.max(lead.speed, trail.speed) <= Number.MAX_VALUE))
      return motionFailure(owner, "reach", swing.lift, "a swing inside both leg reach bounds",
        "The measured hip and ankle heights leave no clearance for the folded leg.", ["props", "obstacle"]);
    const { side, leave, touch } = swing.window;
    const part = `${side}Foot` as const;
    for (const t of swing.knots)
      if (t >= interval.start && t <= interval.end) knots.add(t);
    function plant(start: number, end: number): void {
      if (start > end) return;
      contacts.push({
        performer,
        action,
        part,
        start,
        end,
        kind: "plant",
        counterpart: null,
        socket: { type: "point", point: swing.contact },
        support: { kind: "ground", height: entry.position.y },
      });
    }
    plant(interval.start, Math.min(leave, interval.end));
    plant(Math.max(touch, interval.start), interval.end);
    if (touch >= interval.start && touch <= interval.end)
      footfalls.push({ performer, foot: part, filmSecond: touch, point: swing.landing, velocity: zero,
        id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "stepOver", side]) });
  }

  function at(second: number, left: boolean): ITravelPose {
    const t: number = Math.max(interval.start, Math.min(interval.end, second));
    if (t <= lead.window.leave || t >= trail.window.touch)
      return { root: t <= lead.window.leave ? entry : exit, velocity: zero, angularVelocity: zero,
        joints: [], limbs: {} };
    const a = lead.forward.at(t, left);
    const b = trail.forward.at(t, left);
    // IHMC 4d2cfccb MovingMidFootZUpGroundFrame.java:47-84 and
    // MovingMidFootZUpGroundFrameTest.java:37-137. Follow the displacement
    // of the ankle midpoint, preserving the entered spacing and yaw.
    const middle: number = (a.value + b.value) / 2;
    const rate: number = (a.rate + b.rate) / 2;
    const position: Vector = V.addScaled(entry.position, heading, middle);
    const velocity: Vector = V.scale(heading, rate);
    // ozz-animation 744eb9d9 samples/foot_ik/sample_foot_ik.cc:257-286.
    // Lower the hips to the tighter vertical reach ceiling. Since both
    // feet travel on parallel lines, their offsets have opposite signs.
    let sink: number = 0;
    let sinkRate: number | null = 0;
    function goal(
      swing: Swing,
      forward: number,
      speed: number,
    ): IAutoMovieHumanLimbGoal {
      const { leg, window } = swing;
      const phase = swing.rise.at(t, left);
      const height: number = swing.lift * phase.value;
      const offset: number = leg.fore + (forward - middle);
      const depth: number = leg.depth(offset);
      const correction: number = leg.vertical - height - depth;
      const derivative: number = offset / depth * (speed -
        rate) -
        swing.lift * phase.rate;
      if (correction > sink) {
        sink = correction;
        sinkRate = derivative;
      } else if (correction === sink && derivative !== sinkRate)
        sinkRate = null;
      const point: Vector = V.add(
        leg.ankle,
        V.addScaled(entry.position, heading, forward),
      );
      point.y += height;
      const planted: boolean = left
        ? t <= window.leave || t > window.touch
        : t < window.leave || t >= window.touch;
      return {
        point,
        rotation: swing.rotation(phase.value),
        reach: "exact",
        planted,
        contact: planted ? swing.contact : undefined,
        limits: swing.limits,
        bend: V.add(position, leg.pole),
      };
    }
    const firstGoal: IAutoMovieHumanLimbGoal = goal(lead, a.value, a.rate);
    const lastGoal: IAutoMovieHumanLimbGoal = goal(trail, b.value, b.rate);
    position.y -= sink;
    firstGoal.bend.y -= sink;
    lastGoal.bend.y -= sink;
    if (sinkRate !== null) velocity.y = -sinkRate;
    return {
      root: { position, rotation: entry.rotation },
      velocity: sinkRate === null ? null : velocity,
      angularVelocity: zero,
      joints: [],
      limbs: clock.lead === "left"
        ? { leftLeg: firstGoal, rightLeg: lastGoal }
        : { rightLeg: firstGoal, leftLeg: lastGoal },
    };
  }

  const footSpeed: NonNullable<ISupportTrack["footSpeed"]> = (
    bone,
    radius,
    start,
    end,
  ) => {
    if (
      !(interval.start <= start &&
      start < end &&
      end <= interval.end &&
      radius >= 0)
    )
      return null;
    const side = bone === "leftFoot" || bone === "leftToes"
      ? "left"
      : bone === "rightFoot" || bone === "rightToes"
        ? "right"
        : null;
    if (!side) return null;
    const swing: Swing = side === clock.lead ? lead : trail;
    if (end <= swing.window.leave || start >= swing.window.touch) return 0;
    const offset: number | null = bone.endsWith("Toes") ? swing.toeRadius : 0;
    if (offset === null) return null;
    const lever: number = radius + offset;
    const bound: number = swing.speed + lever * swing.spin;
    return bound <= Number.MAX_VALUE ? bound : null;
  };
  return {
    success: true,
    value: {
      at,
      contacts,
      footfalls,
      footSpeed,
      knots: [...knots].sort((a, b) => a - b),
    },
  };
}

type Swing = NonNullable<ReturnType<typeof prepareStepSwing>["value"]>;
