import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { WALK_FROUDE } from "./WALK_FROUDE";
import { prepareStand } from "./prepareStand";
import { RUN_GAITS } from "./run";
import { walkWalking } from "./walkWalking";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { planHumanGait } from "./planHumanGait";

/*
 * A travel's plan: the entry held, the route's walks and a quiet stand from the
 * arrival.
 */
export function planHumanTravel<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
): IHumanPlan {
  if (props.pass !== undefined) return passing(context, props, props.pass);
  const from: number = props.phases.at(props.from);
  const to: number = props.phases.at(props.to);
  const walked: IHumanPlan = routed(
    context,
    props,
    from,
  );
  const seconds: number = walked.duration;
  if (to - from < seconds - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "from",
      value: props.from,
      feasible:
        to - seconds >= 0
          ? { kind: "range", minimum: 0, maximum: to - seconds, unit: "s" }
          : null,
      reason: `the route takes ${seconds.toFixed(3)} s, but "${String(props.to)}" falls ${(to - from).toFixed(3)} s after "${String(props.from)}"`,
      fix: "open the travel earlier, or size its phase by AutoMovieMotionHumanBase.route",
    });
  const duration: number = props.phases.duration;
  // A walk share as a share of the act: the walk runs from `from`, and a
  // window open at the walk's start or end stays open to the act's.
  function shifted(share: number): number {
    return (from + share * seconds) / duration;
  }
  // From the arrival the body stands quietly on the walk's last plants: the
  // stand law entered on the walk's final state, so the pelvis settles over
  // the feet from where the walk left it.
  const arrival: number = from + seconds;
  const rest: number = duration - arrival;
  const settled: IHumanPlan | undefined =
    rest > 0
      ? prepareStand({
          ...context,
          entry: arrived(context, walked.posture(seconds)),
          params: {},
        })(rest)
      : undefined;
  const variations: NonNullable<
    IHumanPlan["variations"]
  > = [...(walked.variations ?? []), ...(settled?.variations ?? [])];
  return {
    duration,
    events: walked.events.map(
      (
        event: IAutoMovieMotionEvent,
      ): IAutoMovieMotionEvent => ({
        ...event,
        share: shifted(event.share),
      }),
    ),
    contacts: walked.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        from: window.from <= 0 ? 0 : shifted(window.from),
        to: window.to >= 1 ? 1 : shifted(window.to),
      }),
    ),
    base: walked.base ?? { kind: "standing" },
    ...(walked.defaults === undefined ? {} : { defaults: walked.defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    posture: (at: number): IAutoMovieMotionHumanPosture =>
      at < from
        ? context.entry.posture
        : settled !== undefined && at > arrival
          ? settled.posture(Math.min(at - arrival, rest))
          : walked.posture(Math.min(seconds, at - from)),
  };
}

/*
 * A route's walk or run as the gait law plans it from the entry, or from the
 * stance a measured route states, its target read at `seconds` since the
 * action's start.
 */
function routed(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoute &
    Pick<IAutoMovieMotionHumanBase.IRouteMeasure, "stance">,
  seconds: number,
): IHumanPlan {
  function read(target: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.at(context, { target, seconds });
  }
  const arrival: IAutoMovieRigidTransform = read(props.target);
  const ahead: IAutoMovieVector3 | undefined =
    props.arrivalFacing === "path"
      ? undefined
      : AutoMovieEngineQuaternion.rotateVector(arrival.rotation, {
          x: 0,
          y: 0,
          z: 1,
        });
  const via: IAutoMovieVector3[] | undefined = props.via?.map(
    (target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 =>
      read(target).position,
  );
  const facing: IAutoMovieMotionHumanWalkParams["facing"] =
    props.facing === undefined || props.facing === "path"
      ? undefined
      : props.facing.type === "yaw"
        ? props.facing
        : { type: "toward", toward: read(props.facing).position };
  const common: Omit<IAutoMovieMotionHumanWalkParams, "pace" | "facing"> = {
    to: arrival.position,
    ...(ahead === undefined
      ? {}
      : { face: (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI }),
    ...(via === undefined ? {} : { via }),
    ...(props.manner === undefined ? {} : { manner: props.manner }),
    ...(props.station === undefined ? {} : { station: props.station }),
    ...(props.cadence === undefined ? {} : { cadence: props.cadence }),
    ...(props.on === undefined ? {} : { on: props.on }),
    ...(props.elbows === undefined ? {} : { elbows: props.elbows }),
    ...(props.stride === undefined ? {} : { stride: props.stride }),
    ...(props.armSwing === undefined ? {} : { armSwing: props.armSwing }),
  };
  const pace: IAutoMovieMotionHumanBase.IRoute["pace"] = props.pace;
  // A walking pace walks in its own gait and a running pace runs in its own,
  // a styled gait's fields laid over either.
  const params: Omit<IAutoMovieMotionHumanWalkParams, "pace"> = {
    ...common,
    ...(facing === undefined || (pace !== undefined && running(pace))
      ? {}
      : { facing }),
  };
  const gait: IAutoMovieMotionHumanWalkGait =
    pace !== undefined && running(pace)
      ? RUN_GAITS[pace]
      : walkWalking(WALK_FROUDE[pace ?? "normal"]);
  return planHumanGait(
    {
      ...context,
      ...(props.stance === undefined
        ? {}
        : { entry: stood(context, props.stance) }),
      params,
    },
    {
      gait: { ...gait, ...props.gait },
      ...(props.on === undefined ? {} : { on: props.on }),
    },
  );
}

/*
 * The entry a measured route sets out from when it states a stance: the body
 * standing at rest in that posture, its solved pose, each foot planted on the
 * ground where the posture puts it, and nothing moving.
 */
function stood(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const pose: IAutoMovieMotionHumanActionContext["entry"]["pose"] =
    resolveHumanPosture(context.body, posture).pose;
  const bones: IAutoMovieResolvedBones = poseBones(
    context.body,
    pose,
    FEET,
  );
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    return {
      ...entry.feet[side],
      ankle: bone.worldPosition,
      rotation: bone.worldRotation,
      planted: true,
      velocity: still,
      acceleration: still,
      spin: still,
    };
  }
  return {
    ...entry,
    posture,
    pose,
    velocity: { ...entry.velocity, linear: still },
    feet: { left: foot("left"), right: foot("right") },
    supports: (["left", "right"] as const).map(
      (
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanActionContext["entry"]["supports"][number] => ({
        part: `${side}Foot`,
        kind: "plant",
        support: { kind: "ground" },
      }),
    ),
    base: { kind: "standing" },
  };
}

/*
 * A route's walks as the gait law plans them: one to the target, or, for a
 * route that passes a frame, one to that frame (passing the `via` frames) and
 * one on to the target stepped from the stance the first arrived in. The first
 * reads its targets at `seconds`, the second at `seconds` plus `on` of the
 * first's length.
 */
export function planHumanRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRouteMeasure,
  seconds: number,
  on: (first: number) => number,
): IHumanPlan[] {
  if (props.pass === undefined) return [routed(context, props, seconds)];
  const first: IHumanPlan = routed(
    context,
    { ...props, target: props.pass },
    seconds,
  );
  const onward: IAutoMovieMotionHumanBase.IRouteMeasure = {
    ...props,
    stance: first.posture(first.duration),
  };
  delete onward.via;
  delete onward.pass;
  return [first, routed(context, onward, seconds + on(first.duration))];
}

/*
 * A travel that stands on a frame at an instant (`ITravel.pass`): the entry
 * held until `from`, the first leg's walk, its arrival held still until
 * `pass.at`, the second leg's walk from there, and a quiet stand from its
 * arrival. Each leg's events and contact windows move with it; a numbered
 * event of the second leg continues the first's count, and the first leg's
 * unnumbered events the second repeats (`lastFootfall`, `arrive`) are the
 * second's alone. A foot planted at the first leg's end stays planted to
 * `pass.at`, and one planted at the second's start from it.
 */
function passing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
  pass: IAutoMovieMotionHumanBase.IPass<Instant>,
): IHumanPlan {
  const from: number = props.phases.at(props.from);
  const at: number = props.phases.at(pass.at);
  const to: number = props.phases.at(props.to);
  const walks: IHumanPlan[] = planHumanRoute(
    context,
    { ...props, pass: pass.target },
    from,
    (): number => at - from,
  );
  const first: IHumanPlan = walks[0]!;
  const second: IHumanPlan = walks[1]!;
  const one: number = first.duration;
  const two: number = second.duration;
  if (at - from < one - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "pass.at",
      value: pass.at,
      feasible: null,
      reason: `the walk to the passed frame takes ${one.toFixed(3)} s, but "${String(pass.at)}" falls ${(at - from).toFixed(3)} s after "${String(props.from)}"`,
      fix: "pass the frame later, or size its phase by AutoMovieMotionHumanBase.route with pass (its first leg)",
    });
  if (to - at < two - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.to,
      feasible: null,
      reason: `the walk on from the passed frame takes ${two.toFixed(3)} s, but "${String(props.to)}" falls ${(to - at).toFixed(3)} s after "${String(pass.at)}"`,
      fix: "arrive later, or size its phase by AutoMovieMotionHumanBase.route with pass (its second leg)",
    });
  const duration: number = props.phases.duration;
  const arrival: number = at + two;
  const rest: number = duration - arrival;
  const held: IAutoMovieMotionHumanPosture = first.posture(one);
  const settled: IHumanPlan | undefined =
    rest > 0
      ? prepareStand({
          ...context,
          entry: arrived(context, second.posture(two)),
          params: {},
        })(rest)
      : undefined;
  // A leg's share as a share of the act.
  function leg(opening: number, length: number): (share: number) => number {
    return (share: number): number => (opening + share * length) / duration;
  }
  const early: (share: number) => number = leg(from, one);
  const late: (share: number) => number = leg(at, two);
  const NUMBERED: RegExp = /^(.*?)(\d+)$/;
  // The last number the first leg gave an event of a stem.
  function counted(stem: string): number {
    return first.events.reduce(
      (most: number, event: IAutoMovieMotionEvent): number => {
        const numbered: RegExpExecArray | null = NUMBERED.exec(event.name);
        return numbered?.[1] === stem
          ? Math.max(most, Number(numbered[2]))
          : most;
      },
      0,
    );
  }
  const repeated: readonly string[] = second.events
    .map(
      (event: IAutoMovieMotionEvent): string =>
        event.name,
    )
    .filter((name: string): boolean => !NUMBERED.test(name));
  const variations: NonNullable<IHumanPlan["variations"]> =
    [
      ...(first.variations ?? []),
      ...(second.variations ?? []),
      ...(settled?.variations ?? []),
    ];
  const defaults: NonNullable<IHumanPlan["defaults"]> = [
    ...(first.defaults ?? []),
    ...(second.defaults ?? []),
  ];
  return {
    duration,
    events: [
      ...first.events
        .filter(
          (event: IAutoMovieMotionEvent): boolean =>
            !repeated.includes(event.name),
        )
        .map(
          (
            event: IAutoMovieMotionEvent,
          ): IAutoMovieMotionEvent => ({
            ...event,
            share: early(event.share),
          }),
        ),
      ...second.events.map(
        (
          event: IAutoMovieMotionEvent,
        ): IAutoMovieMotionEvent => {
          const numbered: RegExpExecArray | null = NUMBERED.exec(event.name);
          return {
            ...event,
            name:
              numbered === null
                ? event.name
                : `${numbered[1]}${Number(numbered[2]) + counted(numbered[1]!)}`,
            share: late(event.share),
          };
        },
      ),
    ],
    contacts: [
      ...first.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: window.from <= 0 ? 0 : early(window.from),
          to: window.to >= 1 ? at / duration : early(window.to),
        }),
      ),
      ...second.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: window.from <= 0 ? at / duration : late(window.from),
          to: window.to >= 1 ? 1 : late(window.to),
        }),
      ),
    ],
    base: second.base ?? { kind: "standing" },
    ...(defaults.length === 0 ? {} : { defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    posture: (seconds: number): IAutoMovieMotionHumanPosture =>
      seconds < from
        ? context.entry.posture
        : seconds < from + one
          ? first.posture(seconds - from)
          : seconds < at
            ? held
            : settled !== undefined && seconds > arrival
              ? settled.posture(Math.min(seconds - arrival, rest))
              : second.posture(Math.min(two, seconds - at)),
  };
}

/*
 * The feet a stated stance plants.
 */
const FEET: readonly AutoMovieHumanoidBone[] = ["leftFoot", "rightFoot"];

/*
 * The entry a travel's walk leaves at its arrival, for the stand that follows
 * it: the walk's last posture and its solved pose, each foot planted where
 * the walk put it down, and nothing moving, since a walk ends at rest.
 */
function arrived(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    const leg: IAutoMovieMotionHumanPosture["limbs"]["leftLeg"] =
      posture.limbs[`${side}Leg`];
    return {
      ...entry.feet[side],
      ankle: leg?.point ?? entry.feet[side].ankle,
      rotation: leg?.rotation ?? entry.feet[side].rotation,
      planted: true,
      velocity: still,
      acceleration: still,
      spin: still,
    };
  }
  return {
    ...entry,
    posture,
    pose: resolveHumanPosture(context.body, posture).pose,
    velocity: { ...entry.velocity, linear: still },
    feet: { left: foot("left"), right: foot("right") },
  };
}

/*
 * Whether a route's pace runs; any other pace walks.
 */
function running(
  pace: NonNullable<IAutoMovieMotionHumanBase.IRoute["pace"]>,
): pace is IAutoMovieMotionHumanGait.RunPace {
  return pace === "jog" || pace === "run" || pace === "sprint";
}
