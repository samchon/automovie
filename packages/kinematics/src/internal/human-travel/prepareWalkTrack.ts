import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTwoBoneReachOperations as Reach,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IPressureSpan } from "../human-gait/IPressureSpan";
import { prepareMassPath } from "../human-gait/prepareMassPath";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { pitchFoot } from "../human-support/pitchFoot";
import { reachFoot } from "../human-support/reachFoot";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";
import type { IWalkLeg } from "./IWalkLeg";
import type { IWalkMass } from "./IWalkMass";
import { PRESSURE_INSIDE } from "./PRESSURE_INSIDE";
import { prepareWalkBalance } from "./prepareWalkBalance";
import { travelBearingWait } from "./travelBearingWait";

const ZERO: Vector = { x: 0, y: 0, z: 0 };
const { loaded: LOADED, unloaded: UNLOADED } = Rom.ANKLE_DORSIFLEXION;
/**
 * Walk a straight route from rest to rest.
 *
 * The mass of a linear pendulum moves over the pressure under the feet, so it
 * keeps moving while both feet bear. The legs carry their own share of it: the
 * pelvis goes where trunk and legs together weigh on the pendulum's path, and
 * gives way backward as it throws a leg ahead. The pressure runs from the heel to
 * the ball of the bearing foot and on to the next heel, as the entry and exit
 * points of IHMC's planner do. The pelvis sinks onto each leading leg and rises
 * over it. A foot lands on its heel and rolls flat, and the heel of the leg left
 * behind rises about the ball, each as far as that leg's reach and its ankle need.
 *
 * @reference Kajita et al., "The 3D linear inverted pendulum mode", IROS 2001.
 * @reference Park and Kim, "Biped robot walking using gravity-compensated inverted
 * pendulum mode", ICRA 1998, and Takenaka et al., "Real time motion generation
 * and control for biped robot", IROS 2009, the masses of the legs.
 * @reference IHMC Open Robotics Software 4d2cfccb, CoMTrajectoryPlanner.java:36-60,
 * 268-321, CoPTrajectoryGenerator.java and ToeOffManager.java.
 * @reference Winter, "Foot trajectory in human gait", Physical Therapy 72, 1992, 45-53.
 */
export function prepareWalkTrack(
  clock: ITravelClock,
  legs: Record<Side, IWalkLeg>,
  weights: IWalkMass,
  entryPose?: ITravelEntry,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  const { entry, footfalls: steps, seconds, advance } = clock;
  const { centre, leg: share } = weights;
  const last: number = steps.length - 1;
  const turned = entry.rotation;
  const place = (v: Vector): Vector => Q.rotateVector(turned, v);
  const other = (side: Side): Side => side === "left" ? "right" : "left";
  const along: Vector = V.normalize(
    V.subtract(clock.exit.position, entry.position),
  );
  const heels: number = clock.heels ?? 0;
  const balls: boolean = !!legs.left.ball && !!legs.right.ball;
  if (heels > 0 && !balls)
    return motionFailure("motion.travel", "reference", heels, "measured forefoot ball sites for heel elevation",
      "Forefoot heel elevation requires ballLeft and ballRight sockets on the rig.", ["props", "gait", "heels"]);

  // The entered stance keeps its own places until each foot has stepped once.
  const root: Frame = entryPose?.root ?? entry;
  const opening: Record<Side, Frame> = entryPose?.ankles ?? {
    left: { position: V.add(entry.position, place(legs.left.ankle)), rotation: turned },
    right: { position: V.add(entry.position, place(legs.right.ankle)), rotation: turned },
  };
  const station = (side: Side, ankle: Vector): Vector => V.subtract(
    ankle,
    place(legs[side].ankle),
  );
  const ankleAt = (side: Side, point: Vector): Vector => V.add(
    point,
    place(legs[side].ankle),
  );
  const stands: { left: Frame; right: Frame }[] = [opening];
  for (const { side, point } of steps)
    stands.push({ ...stands.at(-1)!, [side]: { position: ankleAt(side, point), rotation: turned } });
  const toeOff: number = HEEL_RISE * advance / centre.y;
  const landed = Search.prepareFirstAfter(steps.length, (i) => steps[i]!.time);

  // Where the root stands with the body's centre over a sole, from its heel to its ball.
  const over = (side: Side, stand: Frame, roll: number): Vector => {
    const { ankle, heel, ball } = legs[side];
    const sole: number = !heel || !ball
      ? 0
      : heels > 0
        ? ball.z
        : heel.z + PRESSURE_INSIDE + (ball.z - heel.z - 2 * PRESSURE_INSIDE) * roll;
    const from: Vector = V.add(
      stand.position,
      Q.rotateVector(stand.rotation, {
        x: -centre.x,
        y: -ankle.y,
        z: sole - centre.z,
      }),
    );
    return { ...from, y: stand.position.y - ankle.y };
  };
  // The first heel stays down while the pressure under it shifts the resting body.
  // It then takes half a swing to hand the weight over.
  const handing: number = Math.max(
    0,
    steps[0]!.leave - (steps[0]!.time - steps[0]!.leave) / 2,
  );
  // From the root to the pressure that holds its body up.
  const sole: Vector = { ...place(centre), y: 0 };
  const spans: IPressureSpan[] = [];
  function bear(start: number, end: number, from: Vector, to: Vector): void {
    if (start < end) spans.push({ start, end, from, to, flight: false });
  }
  // The resting body leaves with its pressure between both heels.
  const heeled: Vector = V.scale(
    V.add(over("left", opening.left, 0), over("right", opening.right, 0)),
    0.5,
  );
  for (const [i, { side, leave, time }] of steps.entries()) {
    const stance: Side = other(side);
    const stand: Frame = stands[i]![stance];
    const before: Vector = i === 0 ? heeled : over(side, stands[i]![side], 1);
    if (i === 0) bear(0, handing, root.position, root.position);
    bear(
      i === 0 ? handing : steps[i - 1]!.time,
      leave,
      before,
      over(stance, stand, 0),
    );
    // The pressure reaches the ball before the heel rises from under it (Perry and Burnfield 2010, ch. 3).
    const risen: number = leave + (time - leave) / 2;
    bear(leave, risen, over(stance, stand, 0), over(stance, stand, 1));
    bear(risen, time, over(stance, stand, 1), over(stance, stand, 1));
  }
  bear(steps[last]!.time, seconds, clock.exit.position, clock.exit.position);
  const total: number = 1 - 2 * share;
  const stood: Vector = V.add(
    station("left", opening.left.position),
    station("right", opening.right.position),
  );
  const { read: mass } = prepareMassPath({
    spans,
    frequency: Math.sqrt(Gravity.STANDARD / centre.y),
    first: {
      position: {
        ...V.add(V.scale(root.position, total), V.scale(stood, share)),
        y: root.position.y,
      },
      velocity: ZERO,
    },
    last: { position: clock.exit.position, velocity: ZERO },
  });

  // A foot translates only between the two exits from the bearing band. The delayed
  // lift clears that band by itself, so it need not wait for the arc of the step.
  const wait: number = clock.delayedLift
    ? CLEARING
    : travelBearingWait(clock.lift);
  const transfer: number = 1 - 2 * wait;
  const footfalls: ITravelTrack["footfalls"][number][] = [];
  for (const [i, { side, point, time, leave }] of steps.entries()) {
    const movement: number = V.horizontalDistance(
      stands[i]![side].position,
      stands[i + 1]![side].position,
    );
    // The peak slope of 3u² - 2u³ is 3/2. A half-swing doubles it.
    const peak: number = 1.5 / (time - leave) / transfer;
    if (
      !(peak * movement > 0 &&
      peak * (movement +
      2 * clock.lift +
      advance) <= Number.MAX_VALUE)
    )
      return motionFailure("motion.travel", "range", i, "representable ankle and pelvis speeds",
        "The step cannot be represented at this scale and period.", ["props", "steps"]);
    const { x, z } = stands[i + 1]![side].position;
    footfalls.push({ side, time, point: { x, y: point.y, z }, velocity: ZERO });
  }

  // The foot travels at the mean toe clearance of Winter 1992, 12.9 mm, or halfway to a lower lift.
  const cleared: number = Math.min(CLEARANCE, (FOOT_BEARING + clock.lift) / 2);
  // Cheetah-Software c71c5a13, common/src/Controllers/FootSwingTrajectory.cpp:17-36,
  // common/include/Math/Interpolation.h:25-49 and common/test/test_footswing.cpp:8-69.
  // One cubic along the route and two vertical cubics meet at the authored apex.
  function feet(t: number): IFeet {
    const i: number = Math.min(last, landed(t));
    const { side, time, leave } = steps[i]!;
    const stance: Side = other(side);
    const flying: boolean = t > leave && t < time;
    const from: Frame = stands[i]![side], to: Frame = stands[i + 1]![side];
    const u: number = flying ? (t - leave) / (time - leave) : t >= time ? 1 : 0;
    const weight: number = Unit.smoothstep(
      Math3.clamp((u - wait) / transfer, 0, 1),
    );
    const v: number = 2 * Math.min(u, 1 - u);
    const lift: number = !clock.delayedLift ? clock.lift * Unit.smoothstep(v)
      : v < 2 * wait ? cleared * Unit.smoothstep(v / (2 * wait))
      : cleared + (clock.lift - cleared) * 6.75 * weight * weight * (1 - weight);
    const position: Vector = V.prepareLerp(from.position, to.position)(weight);
    const swing: Frame = u === 0
      ? from
      : u === 1
        ? to
        : {
            position: { ...position, y: position.y + lift },
            rotation: Q.prepareSlerp(from.rotation, to.rotation)(weight),
          };
    const opened: number = i === 0 ? handing : steps[i - 1]!.time;
    const unloading: number = t >= time
      ? 0
      : leave > opened
        ? Math3.clamp((t - opened) / (leave - opened), 0, 1)
        : 1;
    // The knee yields before the toes leave. A straight leg bends with the root of
    // its shortening, so the heel leaves the floor with the fourth power of time.
    const eased: number = Unit.smoothstep(unloading) ** 2;
    const yielded: number = i === 0 && leave === 0
      ? 0
      : flying
        ? 1 - Unit.smoothstep(u)
        : eased;
    return {
      push: { [side]: balls && t < time ? toeOff * yielded : 0, [stance]: 0 } as Record<Side, number>,
      flat: { [side]: swing, [stance]: stands[i]![stance] } as Record<Side, Frame>,
      // The trailing ankle passes from its loaded to its unloaded range as its heel rises.
      limit: { [side]: LOADED + (UNLOADED - LOADED) * eased, [stance]: LOADED } as Record<Side, number>,
      flying: flying ? side : null,
    };
  }
  /** The pelvis over the pendulum's mass less the two legs. */
  function read(t: number): { position: Vector; velocity: Vector } {
    const { position, velocity } = mass(t);
    const i: number = Math.min(last, landed(t));
    const { side, time, leave } = steps[i]!;
    const stance: Side = other(side);
    const from: Vector = station(side, stands[i]![side].position), to: Vector = station(side, stands[i + 1]![side].position);
    const span: number = (time - leave) * transfer;
    const u: number = Math3.clamp(
      ((t - leave) / (time - leave) - wait) / transfer,
      0,
      1,
    );
    const swing: Vector = V.prepareLerp(from, to)(Unit.smoothstep(u));
    const held: Vector = V.add(
      swing,
      station(stance, stands[i]![stance].position),
    );
    const rate: Vector = V.scale(V.subtract(to, from), 6 * u * (1 - u) / span);
    const less = (whole: Vector, legged: Vector): Vector => ({
      x: (whole.x - share * legged.x) / total,
      y: whole.y,
      z: (whole.z - share * legged.z) / total,
    });
    return { position: less(position, held), velocity: less(velocity, rate) };
  }
  const hipOf = (side: Side, at: Vector, drop: number): Vector => {
    const hip: Vector = V.add(at, place(legs[side].hip));
    return { ...hip, y: hip.y - drop };
  };
  /** How far the pelvis must sink for a straight leg to reach an ankle. */
  function sink(side: Side, at: Vector, ankle: Vector): number {
    const { x, y, z } = V.subtract(hipOf(side, at, 0), ankle);
    const { reach } = legs[side];
    return y - Math.sqrt(Math.max(0, reach * reach - x * x - z * z));
  }
  const ahead = (side: Side, at: Vector, ankle: Vector): number => V.dot(
    V.subtract(hipOf(side, at, 0), ankle),
    along,
  );

  // The pelvis is lowest as each foot lands in front of it and highest as it
  // passes over the foot. The eased descent stays under the arc of that leg. A
  // standing leg is straight, so a walk settles first by what lets the hip move
  // from the ankle to the ball with the heel still down.
  const settle: number = Math.max(...[legs.left, legs.right].map((
    { hip, ankle, ball, reach },
  ) => ball
    ? Math.max(0, hip.y - ankle.y - Math.sqrt(reach * reach - (ball.z + Math.abs(hip.z - ankle.z)) ** 2)) : 0));
  const knots: { time: number; drop: number; passing?: boolean }[] = [
    { time: 0, drop: 0 },
  ];
  for (const [i, { side, leave, time }] of steps.entries()) {
    const stance: Side = other(side);
    const opened: number = knots.at(-1)!.time;
    const passed = (t: number): number => ahead(
      stance,
      read(t).position,
      stands[i]![stance].position,
    );
    const passing: number = i === 0 ? leave : passed(opened) >= 0 ? opened : passed(time) <= 0 ? time
      : Math3.bracketedCrossing({ f: passed, past: (value) => value >= 0, low: opened, high: time, tolerance: 1e-9 }).high;
    if (passing > opened)
      knots.push({ time: passing, drop: settle, passing: true });
    if (passing >= time || i === last) continue;
    const at: Vector = read(time).position, ankle: Vector = stands[i +
      1]![side].position;
    knots.push({
      time,
      drop: ahead(side, at, ankle) < 0
        ? Math.max(settle, sink(side, at, ankle))
        : settle,
    });
  }
  knots.push({ time: seconds, drop: 0 });
  // The standing knee gives way under the load, which halves the arc of a stiff
  // leg (Saunders, Inman and Eberhart 1953, J Bone Joint Surg 35-A:543).
  for (const [i, knot] of knots.entries())
    if (knot.passing)
      knot.drop =
        Math.max(settle, (knots[i - 1]!.drop + knots[i + 1]!.drop) / 4);
  const crouch: number = clock.pelvisDrop ?? 0;
  const deepest: number = Math.max(crouch, ...knots.map(({ drop }) => drop));
  for (const side of ["left", "right"] as const) {
    const { minimum, ankle, hip, reach } = legs[side];
    const room: number = hip.y - ankle.y - deepest - minimum;
    if (!(reach <= Number.MAX_VALUE && room > clock.lift) ||
        knots.some(({ time }) => !(V.horizontalDistance(hipOf(side, read(time).position, 0), feet(time).flat[side].position) < reach)))
      return motionFailure("motion.travel", "reach", clock.lift, "a lift below " + room + " metres for this step",
        "The folded reach bound does not cover the swing.", ["props", "steps", "lift"]);
  }
  const knot = Search.prepareFirstAfter(knots.length, (i) => knots[i]!.time);

  const blendEnd: number = steps[0]!.time;
  const closing: number = steps[last]!.leave;
  /** Styled carriage grows over the first step and goes with the last one. */
  const style = (t: number, from: number): number => t < blendEnd
    ? Unit.smoothstep(Math3.clamp((t - from) / (blendEnd - from), 0, 1))
    : t > closing
      ? 1 - Unit.smoothstep((t - closing) / (seconds - closing))
      : 1;
  const enteredJoints = entryPose?.joints.filter((j) => !/Leg|Foot|Toes/.test(j.bone)) ??
    [];
  const slerp = entryPose && Q.prepareSlerp(entryPose.root.rotation, turned);
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });

  const facing: Vector = place({ x: 0, y: 0, z: 1 });
  const trunk: number = 1 -
    2 * (weights.thigh.share +
    weights.shank.share +
    weights.foot.share);
  // What the standing legs leave of the whole belongs to the trunk, the head and the arms.
  let above: Vector = place(centre);
  for (const side of ["left", "right"] as const) for (
    const [part, point] of
    weighLeg(side, place(legs[side].hip), { position: place(legs[side].ankle), rotation: turned })
  )
    above = V.addScaled(above, point, -part);
  const torso: Vector = V.scale(above, 1 / trunk);

  /** How the legs reach the floor from a pelvis, and how far it sinks for them. */
  function stand(t: number, pelvis: Vector): IStand {
    const { flat, limit, push, flying } = feet(t);
    const styled: number = style(t, 0);
    const base: number = heels * style(t, steps[0]!.leave);
    const k: number = Math.max(1, Math.min(knots.length - 1, knot(t)));
    const a = knots[k - 1]!, b = knots[k]!;
    const s: number = b.time > a.time
      ? Math3.clamp((t - a.time) / (b.time - a.time), 0, 1)
      : 1;
    let drop: number = a.drop + (b.drop - a.drop) * Unit.smoothstep(s);
    let rate: number | null = b.time > a.time
      ? (b.drop - a.drop) * 6 * s * (1 - s) / (b.time - a.time)
      : 0;
    if (crouch * styled > drop) {
      drop = crouch * styled;
      rate = null;
    }
    function tread(side: Side): Frame {
      const leg: IWalkLeg = legs[side];
      const hip: Vector = hipOf(side, pelvis, drop);
      let foot: Frame = flat[side];
      if (!leg.ball) {
        // Without a measured ball only a lifted foot can give way at its ankle.
        if (side !== flying) return foot;
        return {
          ...foot,
          rotation: pitchFoot(hip, foot, leg.thigh, leg.shank, ZERO, limit[side]).rotation,
        };
      }
      if (base + push[side] > 0) {
        const rotation = Q.multiply(foot.rotation, pitch(base + push[side]));
        foot = { rotation, position: V.add(foot.position,
          V.subtract(Q.rotateVector(foot.rotation, leg.ball), Q.rotateVector(rotation, leg.ball))) };
      }
      return pitchFoot(
        hip,
        reachFoot(hip, foot, leg, leg.reach),
        leg.thigh,
        leg.shank,
        leg.ball,
        limit[side],
      );
    }
    let treads: Record<Side, Frame> = {
      left: tread("left"),
      right: tread("right"),
    };
    // ozz-animation 744eb9d9 samples/foot_ik/sample_foot_ik.cc:257-286.
    // Lower the pelvis by the greatest correction that the legs still need.
    const needed: number = Math.max(
      sink("left", pelvis, treads.left.position),
      sink("right", pelvis, treads.right.position),
    );
    if (needed > drop) {
      if (needed - drop > FOOT_BEARING * 1e-6) rate = null;
      drop = needed;
      treads = { left: tread("left"), right: tread("right") };
    }
    return { treads, flat, flying, drop, rate };
  }
  /** The mass centre of the body posed about a pelvis. */
  function weigh(t: number, pelvis: Vector): Vector {
    const { treads, drop } = stand(t, pelvis);
    let whole: Vector = V.addScaled(
      V.scale({ ...pelvis, y: pelvis.y - drop }, trunk),
      torso,
      trunk,
    );
    for (const side of ["left", "right"] as const) for (
      const [part, point] of
      weighLeg(side, hipOf(side, pelvis, drop), treads[side])
    )
      whole = V.addScaled(whole, point, part);
    return whole;
  }
  /** The centres of a leg's segments with their shares of the mass. */
  function weighLeg(
    side: Side,
    hip: Vector,
    foot: Frame,
  ): readonly (readonly [number, Vector])[] {
    const { thigh, shank } = legs[side];
    const span: Vector = V.subtract(foot.position, hip);
    const distance: number = V.length(span);
    const lift: number = Reach.prepareSolveTwoBoneIK(thigh, shank)(distance).lift *
      Q.DEG2RAD;
    const down: Vector = V.scale(span, 1 / distance);
    const front: Vector = V.normalize(
      V.addScaled(facing, down, -V.dot(facing, down)),
    );
    const knee: Vector = V.addScaled(
      V.addScaled(hip, down, thigh * Math.cos(lift)),
      front,
      thigh * Math.sin(lift),
    );
    return [
      [weights.thigh.share, V.prepareLerp(hip, knee)(weights.thigh.along)],
      [
        weights.shank.share,
        V.prepareLerp(knee, foot.position)(weights.shank.along),
      ],
      [
        weights.foot.share,
        V.add(foot.position, Q.rotateVector(foot.rotation, weights.foot.centre)),
      ],
    ];
  }

  // Kagami plans the feet, then the mass, then the correction of the trunk, once each.
  const balance = prepareWalkBalance({
    spans: spans.map(({ from, to, ...span }) => ({
      ...span,
      from: V.add(from, sole),
      to: V.add(to, sole),
    })),
    pelvis: (t) => read(t).position,
    centre: weigh,
  });
  function pelvisAt(t: number): { position: Vector; velocity: Vector } {
    const { position, velocity } = read(t), left = balance.read(t);
    return {
      position: V.add(position, left.position),
      velocity: V.add(velocity, left.velocity),
    };
  }

  function at(elapsed: number): ITravelPose {
    const t: number = Math3.clamp(elapsed, 0, seconds);
    const pelvis = pelvisAt(t);
    const styled: number = style(t, 0);
    const { treads, flat, flying, drop, rate } = stand(t, pelvis.position);
    const position: Vector = {
      ...pelvis.position,
      y: pelvis.position.y - drop,
    };
    const settled: number = entryPose && blendEnd > 0
      ? Unit.smoothstep(Math.min(1, t / blendEnd))
      : 1;
    // Positive where the heel is up, negative where the toes are.
    const risen = (side: Side): number => {
      if (flat[side].rotation === treads[side].rotation) return 0;
      const toe: Vector = Q.rotateVector(
        Q.multiply(Q.inverse(flat[side].rotation), treads[side].rotation),
        { x: 0, y: 0, z: 1 },
      );
      return Math.atan2(-toe.y, toe.z) / Q.DEG2RAD;
    };
    function goal(side: Side): Goal {
      const leg: IWalkLeg = legs[side];
      const foot: Frame = treads[side];
      const planted: boolean = side !== flying;
      const rolled: number = risen(side);
      return {
        point: V.copy(foot.position), rotation: Q.copy(foot.rotation), bend: V.add(position, place(leg.pole)),
        reach: "exact", planted,
        // A flat sole bears below the ankle, a turned one on its ball or heel.
        ...(planted ? { contact: (rolled > 0 ? leg.ball : rolled < 0 ? leg.heel : undefined) ?? { x: 0, y: -leg.ankle.y, z: 0 } } : {}),
      };
    }

    // Opposite arm and leg advance together. The arms pass from one landing
    // to the next and square up with the closing pair.
    const i: number = Math.min(last, landed(t));
    const reached = (j: number): number => j < 0 || j >= last || (clock.together && j % 2 === 1)
      ? 0
      : (clock.together?.z ?? 1) * (steps[j]!.side === "left" ? -1 : 1);
    const since: number = i === 0 ? 0 : steps[i - 1]!.time;
    const exchanged: number = Unit.smoothstep(
      Math3.clamp((t - since) / (steps[i]!.time - since), 0, 1),
    );
    const phase: number = t >= seconds
      ? 0
      : reached(i - 1) + (reached(i) - reached(i - 1)) * exchanged;
    const swing: number = (clock.arms ? clock.arms.shoulder : (clock.armSwing ?? 0) * 15) *
      phase;
    const joints: ITravelPose["joints"][number][] = swing || clock.elbows
      ? [
          {
            bone: "leftUpperArm",
            flexion: swing,
            abduction: clock.elbows || null,
            twist: null,
          },
          {
            bone: "rightUpperArm",
            flexion: -swing,
            abduction: clock.elbows || null,
            twist: null,
          },
        ]
      : [];
    for (const side of ["left", "right"] as const) {
      const rise: number = legs[side].ball ? risen(side) : 0;
      if (rise > 0)
        joints.push({ bone: `${side}Toes`, flexion: rise, abduction: null, twist: null });
    }
    if (clock.arms && (clock.arms.elbow > 0 || clock.arms.swing > 0)) {
      const elbow: number = clock.arms.elbow *
        styled, delta: number = clock.arms.swing *
        phase;
      joints.push(
        {
          bone: "leftLowerArm",
          flexion: Math.max(0, elbow + delta),
          abduction: null,
          twist: null,
        },
        {
          bone: "rightLowerArm",
          flexion: Math.max(0, elbow - delta),
          abduction: null,
          twist: null,
        },
      );
    }
    if (settled < 1) for (
      const { bone, flexion, abduction, twist } of
      enteredJoints
    ) {
      if (bone === "leftUpperArm" || bone === "rightUpperArm") continue;
      const left: number = 1 - settled;
      joints.push({
        bone,
        flexion: flexion !== null ? flexion * left : null,
        abduction: abduction !== null ? abduction * left : null,
        twist: twist !== null ? twist * left : null,
      });
    }
    return {
      root: {
        position,
        rotation: slerp && settled < 1 ? slerp(settled) : { ...turned },
      },
      velocity: rate === null || settled < 1
        ? null
        : { ...pelvis.velocity, y: pelvis.velocity.y - rate },
      angularVelocity: { ...ZERO },
      joints,
      limbs: { leftLeg: goal("left"), rightLeg: goal("right") },
    };
  }
  const plain: boolean = !clock.elbows && !crouch && !heels && !clock.arms && !entryPose &&
    clock.exit.position.y === entry.position.y;
  // A heel that rises about the ball carries its ankle by at most the ball's distance.
  const rise: number = Math.max(
    ...[legs.left, legs.right].map(({ ball }) => ball ? V.length(ball) : 0),
  );
  const pressures: Vector[] = spans.flatMap(({ from, to }) => [from, to]);
  const points: Vector[] = [entry.position, ...steps.map(({ point }) => point)];
  const pelvis: Vector[] = plain ? pressures.flatMap((p) => points.flatMap((
    q,
  ) => [balance.least, balance.most].flatMap((
    { x },
  ) =>
    [balance.least, balance.most].map(({ z }) =>
      ({ x: (p.x - 2 * share * q.x) / total + x, y: p.y, z: (p.z - 2 * share * q.z) / total + z }))))) : [];
  return {
    success: true,
    value: {
      at,
      footfalls,
      ...(plain && { sweep: { clock, drop: deepest + FOOT_BEARING, rise, pelvis } }),
    },
  };
}
/** Degrees of heel rise at toe-off for a step as long as the hip is high (Perry and Burnfield 2010, ch. 3). */
const HEEL_RISE = 65;
/** Metres by which a swinging toe clears the floor (Winter 1992, Physical Therapy 72:45-53). */
const CLEARANCE = 0.0129;

/** Share of a swing that lifts the foot off the floor before it moves on, an estimate. */
const CLEARING = 0.08;

/** The feet of one instant before the pelvis is lowered. */
interface IFeet {
  /** Each ankle with the sole parallel to the floor. */
  readonly flat: Record<Side, Frame>;
  /** The dorsiflexion each ankle admits, degrees. */
  readonly limit: Record<Side, number>;
  /** How far the heel has risen to push off, degrees. */
  readonly push: Record<Side, number>;
  /** The foot in the air, null while both bear. */
  readonly flying: Side | null;
}

/** A walking body from the pelvis down. */
interface IStand {
  readonly treads: Record<Side, Frame>;
  readonly flat: Record<Side, Frame>;
  readonly flying: Side | null;
  readonly drop: number;
  /** How fast the pelvis sinks, null where no law gives it. */
  readonly rate: number | null;
}
