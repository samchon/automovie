import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStuntFall,
  IAutoMovieMotionHumanStuntFallStairs,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { LIE_DOWN_POSES } from "../../floor-support/recovery/LIE_DOWN_POSES";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanShapeBlendTo } from "../../../posture/internal/prepareHumanShapeBlendTo";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareStuntFallRest } from "./stunt-fall-pose/prepareStuntFallRest";
import { prepareStuntFallLiveBlend } from "./stunt-fall-pose/prepareStuntFallLiveBlend";

/**
 * Fall down a staircase from the tread the performer stands on: a tumble on the
 * back and the sides, or a controlled slide on the seat. The body rests on each
 * lower tread's nosing in turn, its lowest part on it, sliding along the flight
 * with Coulomb friction (`a = g (sin α - μ cos α)`, `α` the flight's slope),
 * never slower than `CRAWL`; each nosing is a contact of the back, the side or
 * the seat on the stair prop, after the body has gone down onto the tread it
 * stood on over `FALL`. The body comes to rest `RUNOUT` past the last nosing,
 * lying on its back (or sitting, for the slide).
 * Parameter context: The action's context, standing on a tread of the flight.
 * Parameter p: The stair fall.
 * Returns: The fall, ending lying or sitting at the flight's foot.
 * If the prop has no steps, or a tumble has fewer than
 * two treads below the performer.
 */
export function stuntFallStairs(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStuntFall.IParams>,
  p: IAutoMovieMotionHumanStuntFallStairs,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.stairs);
  const world: IAutoMovieRigidTransform = reader.frame(context.offset);
  const steps: ITread[] = (reader.prop.affordances ?? [])
    .filter((item: IAutoMovieAffordance): boolean => /^step\d+$/.test(item.id))
    .map(
      (item: IAutoMovieAffordance): ITread => ({
        id: item.id,
        centre: AutoMovieEngineVector3.add(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(
            world.rotation,
            item.frame.translation,
          ),
        ),
        depth: item.depth ?? 0,
      }),
    )
    .sort((a: ITread, b: ITread): number => a.centre.y - b.centre.y);
  if (steps.length === 0)
    throw refusal(p.stairs, "the prop has no stair steps");

  // The treads below the soles, highest first, and the floor beyond them.
  const entry: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  const sole: number = Math.min(
    entry[AutoMovieEngineBoneIndex.leftToes]!.worldPosition.y,
    entry[AutoMovieEngineBoneIndex.rightToes]!.worldPosition.y,
  );
  const below: ITread[] = steps
    .filter((tread: ITread): boolean => tread.centre.y < sole - 0.05)
    .reverse();
  if (below.length < (p.slide === true ? 1 : 2))
    throw refusal(
      p.stairs,
      `a ${p.slide === true ? "slide" : "tumble"} needs ${p.slide === true ? "a tread" : "two treads"} below the performer`,
    );
  const downhill: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: steps[0]!.centre.x - steps.at(-1)!.centre.x,
    y: 0,
    z: steps[0]!.centre.z - steps.at(-1)!.centre.z,
  });
  // The surface points the body rests on: the tread under the hips, each
  // lower nosing, and the floor past the flight.
  function nosing(tread: ITread): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      tread.centre,
      AutoMovieEngineVector3.scale(downhill, tread.depth / 2),
    );
  }
  const hips0: IAutoMovieVector3 =
    entry[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const path: IAutoMovieVector3[] = [
    { ...hips0, y: sole },
    ...below.map(nosing),
  ];
  const last: IAutoMovieVector3 = path.at(-1)!;
  path.push({
    ...AutoMovieEngineVector3.add(
      last,
      AutoMovieEngineVector3.scale(downhill, RUNOUT),
    ),
    y: world.position.y,
  });

  // Contact arrivals: constant acceleration along each stretch.
  const mu: number = p.slide === true ? SLIDE : TUMBLE;
  const g: number = AutoMovieEngineGravity.STANDARD;
  // The body goes down onto the tread it stood on over `FALL`, then slides.
  const times: number[] = [FALL];
  // The body has come down onto the tread; it slides on from rest.
  let speed: number = 0;
  for (let i: number = 1; i < path.length; i++) {
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      path[i]!,
      path[i - 1]!,
    );
    const length: number = AutoMovieEngineVector3.length(delta);
    const slope: number = Math.atan2(-delta.y, Math.hypot(delta.x, delta.z));
    const accel: number = g * (Math.sin(slope) - mu * Math.cos(slope));
    const reach: number = speed * speed + 2 * accel * length;
    const arrive: number = Math.max(CRAWL, Math.sqrt(Math.max(0, reach)));
    times.push(times.at(-1)! + (2 * length) / (speed + arrive));
    speed = arrive;
  }
  const end: number = times.at(-1)!;
  const duration: number = end + SETTLE;
  // The flight's slope down its nosings, degrees.
  const first: IAutoMovieVector3 = path[1]!;
  const lowest: IAutoMovieVector3 = path.at(-2)!;
  const slope: number =
    (Math.atan2(
      first.y - lowest.y,
      Math.hypot(first.x - lowest.x, first.z - lowest.z),
    ) *
      180) /
    Math.PI;

  // Feet first down the flight, the head uphill.
  const yaw: number = (Math.atan2(downhill.x, downhill.z) * 180) / Math.PI;
  function pose(
    position: IAutoMovieMotionHumanLieDown.IPose,
  ): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 0, z: 0 },
      yaw,
      pitch: position.pitch,
      roll: position.roll,
      joints: position.joints,
      limbs: {},
    };
  }
  // A tumbling body braces with its arms out, the same on its back and its
  // side, so the roll turns the trunk and legs and never whips the arms.
  const braced: IAutoMovieMotionHumanPosture["joints"] = {
    leftUpperArm: [30, 45, 0],
    rightUpperArm: [30, 45, 0],
    leftLowerArm: [30, 0, 0],
    rightLowerArm: [30, 0, 0],
  };
  const lying: IAutoMovieMotionHumanPosture = pose(
    p.slide === true ? LIE_DOWN_POSES.sit : LIE_DOWN_POSES.supine,
  );
  const resting: IAutoMovieMotionHumanPosture =
    p.slide === true
      ? lying
      : { ...lying, joints: { ...lying.joints, ...braced } };
  const rolled: IAutoMovieMotionHumanPosture = pose(
    LIE_DOWN_POSES.lateralLeft,
  );
  const side: IAutoMovieMotionHumanPosture = {
    ...rolled,
    joints: { ...rolled.joints, ...braced },
  };
  const rolling: ReturnType<typeof prepareStuntFallLiveBlend<number>> =
    prepareStuntFallLiveBlend<number>(resting, side, {
      fromPitch: (pitch): number => pitch,
    });
  const enteringJoints: ReturnType<typeof prepareHumanShapeBlendTo> =
    prepareHumanShapeBlendTo(context.entry.posture.joints, {
      ...resting.joints,
      ...side.joints,
    });
  const entering: ReturnType<
    typeof prepareStuntFallLiveBlend<IAutoMovieMotionHumanPosture>
  > = prepareStuntFallLiveBlend<IAutoMovieMotionHumanPosture>(
    context.entry.posture,
    side,
    {
      toRoot: (placed): IAutoMovieVector3 => placed.root,
      toYaw: (placed): number => placed.yaw,
      toPitch: (placed): number => placed.pitch,
      toRoll: (placed): number => placed.roll,
      jointsAt: (weight, placed): IAutoMovieMotionHumanPosture["joints"] =>
        enteringJoints(weight, placed.joints),
    },
  );
  const restOn: ReturnType<typeof prepareStuntFallRest> =
    prepareStuntFallRest(body);
  const surfaceAt: (t: number) => IAutoMovieVector3 = prepareSurface(
    times,
    path,
  );
  const slides: boolean = p.slide === true;
  const slidePose: IAutoMovieMotionHumanPosture | undefined = slides
    ? rolling(0, resting.pitch)
    : undefined;
  const tumble: number = end - FALL;
  const landing: number = times.at(-2)!;
  const run: number = end - landing;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const clamped: number = Math.max(0, Math.min(duration, t));
    const surface: IAutoMovieVector3 = surfaceAt(Math.min(clamped, end));
    // A tumble turns from the back onto the side and back once over the
    // flight, slowly enough that no limb swings out and back between two
    // frames; the slide stays seated.
    const turn: number = slides
      ? 0
      : 0.5 -
        0.5 *
          Math.cos(2 * Math.PI * Math.max(0, Math.min(1, (clamped - FALL) / tumble)));
    const into: number = share(Math.min(1, clamped / FALL));
    // On its back the body lies along the flight, the head uphill, so it is
    // its back that rests on the nosings and not its heels a leg further
    // down; it lies level again over the run to the floor.
    const level: number = share(
      Math.max(0, Math.min(1, (clamped - landing) / run)),
    );
    const tilt: number = slides ? 0 : slope * (1 - level);
    const pitch: number = resting.pitch + tilt;
    // The plane of the nosings under the body, tilted down the flight.
    const r: number = (tilt * Math.PI) / 180;
    const sine: number = Math.sin(r);
    const normal: IAutoMovieVector3 = {
      x: downhill.x * sine,
      y: Math.cos(r),
      z: downhill.z * sine,
    };
    // The blend of the back and the side rests its own furthest collider on
    // that plane, so it never dips into the tread between the two.
    const placed: IAutoMovieMotionHumanPosture = restOn(
      slidePose ?? rolling(turn, pitch),
      surface,
      normal,
    );
    return into >= 1 ? placed : entering(into, placed);
  };

  const part: IAutoMovieMotionHumanContactWindow["part"] =
    p.slide === true ? "seat" : "back";
  const kind: IAutoMovieMotionHumanContactWindow["kind"] =
    p.slide === true ? "seat" : "lie";
  const contacts: IAutoMovieMotionHumanContactWindow[] = below.map(
    (_: ITread, i: number): IAutoMovieMotionHumanContactWindow => ({
      part,
      kind,
      support: { kind: "prop", subject: p.stairs },
      start: Math.max(0, times[i + 1]! - 0.05) / duration,
      end: Math.min(times[i + 2] ?? end, times[i + 1]! + 0.12) / duration,
    }),
  );
  contacts.push({
    part,
    kind,
    support: { kind: "ground" },
    start: end / duration,
    end: 1,
  });
  return {
    end: duration,
    events: [
      { name: "fall", time: 0 },
      ...below.map((tread: ITread, i: number) => ({
        name: `${tread.id}Contact`,
        time: times[i + 1]!,
      })),
      { name: "rest", time: end },
    ],
    contacts,
    base: { kind: p.slide === true ? "seated" : "lying" },
    posture,
    yields: [],
  };
}

/*
 * Kinetic friction of a body sliding on stair treads, dimensionless
 * (provisional).
 */
const TUMBLE: number = 0.3;

/*
 * Kinetic friction of a seat sliding down treads, dimensionless (provisional: a
 * controlled slide).
 */
const SLIDE: number = 0.55;

/*
 * The least speed between contacts, metres per second (provisional: the body
 * keeps going over each nosing).
 */
const CRAWL: number = 0.4;

/*
 * How far past the last nosing the body comes to rest, metres (provisional).
 */
const RUNOUT: number = 0.5;

/*
 * Seconds the body takes to go down from standing onto the flight (provisional:
 * a backward fall's half second and more).
 */
const FALL: number = 0.6;

/*
 * Seconds the body settles after its last contact (provisional).
 */
const SETTLE: number = 0.6;

/*
 * Prepare the surface point the body rests on, along the path between its
 * contact arrivals.
 * Parameter times: The arrival second at each path point, the first the fall's
 * end.
 * Parameter path: The surface points: the tread under the hips, each lower
 * nosing and the floor past the flight.
 * Returns: The reader of the surface point by a second.
 */
function prepareSurface(
  times: readonly number[],
  path: readonly IAutoMovieVector3[],
): (t: number) => IAutoMovieVector3 {
  const stretches: IStretch[] = path.slice(0, -1).map(
    (from: IAutoMovieVector3, k: number): IStretch => ({
      start: times[k]!,
      end: times[k + 1]!,
      span: times[k + 1]! - times[k]!,
      read: AutoMovieEngineVector3.prepareLerp(from, path[k + 1]!),
    }),
  );
  const locate: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length - 2,
      (index: number): number => stretches[index]!.end,
    );
  return (t: number): IAutoMovieVector3 => {
    const stretch: IStretch = stretches[locate(t)]!;
    const w: number =
      stretch.span > 0
        ? Math.max(0, Math.min(1, (t - stretch.start) / stretch.span))
        : 1;
    return stretch.read(w);
  };
}

/*
 * One stretch of the path and the seconds it takes.
 */
interface IStretch {
  /*
   * The arrival second at its first point.
   */
  start: number;

  /*
   * The arrival second at its last point.
   */
  end: number;

  /*
   * Its seconds.
   */
  span: number;

  /*
   * The point along it, at the interpolation ratio.
   */
  read: (u: number) => IAutoMovieVector3;
}

/*
 * A stair tread in world metres.
 */
interface ITread {
  /*
   * Its affordance id.
   */
  id: string;

  /*
   * Its top's centre.
   */
  centre: IAutoMovieVector3;

  /*
   * Its depth along the flight.
   */
  depth: number;
}

/*
 * The stair fall's refusal.
 */
function refusal(value: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "stairs",
    value,
    reason,
    fix: "stage the fall at the top of a longer flight, or slide",
  });
}
