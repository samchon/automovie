import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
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
import type { IClimbClock } from "./IClimbClock";
import { climbPelvis } from "./climbPelvis";
import { prepareClimbFoot } from "./prepareClimbFoot";
import { prepareClimbSwing } from "./prepareClimbSwing";

export function prepareClimbTrack(
  clock: IClimbClock, rig: IRig, { row }: IHumanAction,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const owner: string = "motion.stepClimb";
  const { performer, action, interval } = row;
  const { entry, steps, exit } = clock;
  const arrival: number = row.entry + clock.arrival;
  if (!(row.instants.find((p) => p.name === clock.end)?.filmSecond === arrival &&
      arrival < row.entry + clock.seconds && row.entry + clock.seconds <= Number.MAX_VALUE))
    return motionFailure(owner, "timing", clock.end, "a placed landing followed by settling",
      "The phase clock changed the stair operation.", ["props", "end"]);
  if (
    !rig.human ||
    !rig.resolve ||
    !rig.skeleton ||
    row.entryBase !== "standing"
  )
    return motionFailure(owner, "base", performer, "a measured standing Human",
      "The stair flight requires both legs and the entered sole frames.");
  const bones: IAutoMovieResolvedBones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const left = prepareClimbFoot(clock, rig, bones, "left");
  if (!left.success) return left;
  const right = prepareClimbFoot(clock, rig, bones, "right");
  if (!right.success) return right;

  const heading: Vector = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const knots: Set<number> = new Set([interval.start, interval.end]);
  const plan: IStep[] = [];
  function point(z: number, y: number): Vector {
    const p: Vector = V.addScaled(entry.position, heading, z);
    p.y += y;
    return p;
  }
  function plant(item: IPlant, stop: number): void {
    const start: number = Math.max(item.start, interval.start);
    const end: number = Math.min(stop, interval.end);
    if (start > end) return;
    contacts.push({
      performer,
      action,
      part: `${item.foot.side}Foot`,
      kind: "plant",
      counterpart: null,
      start,
      end,
      socket: { type: "point", point: item.contact },
      support: { kind: "ground", height: entry.position.y + item.y },
    });
  }
  function initial(foot: Foot): IPlant | undefined {
    const contact: Vector | undefined = foot.contact(
      0,
      -Infinity,
      steps[0]!.nosing,
    );
    return contact &&
      { foot, contact, start: row.entry, z: 0, y: 0, dz: 0, dy: 0 };
  }
  const a = initial(left.value);
  const b = initial(right.value);
  if (!a || !b) return motionFailure(owner, "support", performer, "both soles before the flight",
    "A measured foot cannot bear on the approach.");
  const standing = { left: a, right: b };
  let previous: number = row.entry;
  const drop: number = Math.max(a.foot.leg.dropLimit, b.foot.leg.dropLimit);
  // Reserve the allowed fit error and the measured departure from the
  // floor plane independently, both in metres.
  const lift: number = clock.clearance + 2 * Tolerance.FILM_SITE;
  for (const [i, step] of steps.entries()) {
    const { side, height, station, nosing } = step;
    const from: IPlant = standing[side];
    const other: IPlant = standing[side === "left" ? "right" : "left"];
    const { foot } = from;
    const leave: number = row.entry + step.leave;
    const touch: number = row.entry + step.touch;
    if (!(previous < leave && leave < touch))
      return motionFailure(owner, "timing", i + 1, "distinct placed support changes",
        "The film origin collapses a stair swing.", ["props", "steps"]);
    previous = touch;
    const next = steps[i + 1]?.nosing === nosing ? steps[i + 2] : steps[i + 1];
    const contact: Vector | undefined = foot.contact(
      station,
      nosing,
      next?.nosing ?? Infinity,
    );
    if (!contact || (height > 0 && next && station + foot.toe > next.nosing) ||
        (height < 0 && station + foot.heel < nosing))
      return motionFailure(owner, "support", i + 1, "a bearing point on the tread and no uphill overhang",
        "The measured sole cannot rest on this tread.", ["props", "tread"]);
    const to: IPlant = {
      foot,
      contact,
      start: touch,
      z: station,
      y: height,
      dz: 0,
      dy: 0,
    };
    const high: number = Math.max(from.y, height);
    if (!(high + lift > high && foot.leg.vertical - drop - (high - other.y +
      lift) > foot.leg.minimum &&
        other.foot.leg.vertical - drop - (other.y -
          Math.min(from.y, height)) > other.foot.leg.minimum))
      return motionFailure(owner, "reach", i + 1, "a swing inside the measured leg span",
        "The rise and clearance exceed the folded leg bound.", ["props", "riser"]);
    const swing = prepareClimbSwing(clock, i, foot, leave, touch, lift);
    if (!swing.success) return swing;
    plan.push({ from, other, to, swing: swing.value });
    for (const time of swing.value.times)
      if (
      interval.start <= time &&
      time <= interval.end
    )
      knots.add(time);
    plant(from, leave);
    standing[side] = to;
    if (interval.start <= touch && touch <= interval.end) {
      const position: Vector = V.add(step.position, foot.leg.ankle);
      footfalls.push({
        performer,
        foot: `${side}Foot`,
        filmSecond: touch,
        velocity: zero,
        point: Rigid.preparePoint({ position, rotation: foot.rotation })(
          contact,
        ),
        id: JSON.stringify([
          performer,
          action,
          row.occurrence.path,
          row.occurrence.iterations,
          "stepClimb",
          i,
        ]),
      });
    }
  }
  plant(standing.left, interval.end);
  plant(standing.right, interval.end);

  // Use the complete placed clock even when this occurrence ends mid-swing.
  function locate(time: number): number {
    let lo: number = 0;
    let hi: number = plan.length - 1;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (plan[mid]!.swing.touch < time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function at(second: number, before: boolean): ITravelPose {
    const t: number = Math.max(interval.start, Math.min(interval.end, second));
    if (t < plan[0]!.swing.leave || t >= arrival)
      return { root: t >= arrival ? exit : entry, velocity: zero, angularVelocity: zero, joints: [], limbs: {} };
    const { swing, from, to, other } = plan[locate(t)]!;
    const moving: Station = { foot: from.foot, ...swing.at(t, before) };
    const pelvis = climbPelvis(moving, other);
    const position: Vector = point(pelvis.z, pelvis.y);
    const velocity: Vector = V.scale(heading, pelvis.dz);
    velocity.y = pelvis.dy;
    function goal(p: Station, contact?: Vector): IAutoMovieHumanLimbGoal {
      return {
        point: V.add(point(p.z, p.y), p.foot.leg.ankle),
        bend: V.add(position, p.foot.leg.pole),
        rotation: p.foot.rotation,
        limits: p.foot.limits,
        reach: "exact",
        planted: !!contact,
        contact,
      };
    }
    const flying: boolean = before
      ? swing.leave < t && t <= swing.touch
      : swing.leave <= t && t < swing.touch;
    const active = goal(
      moving,
      flying ? undefined : t >= swing.touch ? to.contact : from.contact,
    );
    const fixed = goal(other, other.contact);
    return {
      root: { position, rotation: entry.rotation },
      velocity: pelvis.regular ? velocity : null,
      angularVelocity: zero,
      joints: [],
      limbs: moving.foot.side === "left"
        ? { leftLeg: active, rightLeg: fixed }
        : { leftLeg: fixed, rightLeg: active },
    };
  }
  const footSpeed: NonNullable<ISupportTrack["footSpeed"]> = (
    bone,
    radius,
    start,
    end,
  ) => {
    if (!(interval.start <= start && start < end && end <= interval.end && radius >= 0 &&
        radius <= Number.MAX_VALUE)) return null;
    const side = bone === "leftFoot" || bone === "leftToes"
      ? "left"
      : bone === "rightFoot" || bone === "rightToes"
        ? "right"
        : null;
    if (!side) return null;
    // Both toe and foot keep their rest attitude. Every point therefore
    // has the same speed as the ankle, independent of the lever arm.
    let speed: number = 0;
    for (
      let i = locate(start);
      i < plan.length && plan[i]!.swing.leave < end;
      ++i
    ) {
      const { from, swing } = plan[i]!;
      if (from.foot.side === side && swing.touch > start)
        speed = Math.max(speed, swing.speed);
    }
    return speed;
  };
  return {
    success: true,
    value: {
      at,
      contacts,
      footfalls,
      footSpeed,
      knots: [...knots].sort((x, y) => x - y),
    },
  };
}
type Station = Parameters<typeof climbPelvis>[0];

type Foot = Station["foot"];

interface IPlant extends Station {
  readonly contact: Vector;
  readonly start: number;
}

interface IStep {
  readonly swing: NonNullable<ReturnType<typeof prepareClimbSwing>["value"]>;
  readonly from: IPlant;
  readonly to: IPlant;
  readonly other: IPlant;
}
