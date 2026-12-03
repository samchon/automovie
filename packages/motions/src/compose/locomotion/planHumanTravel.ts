import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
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
import { runGait } from "./run";
import { walkWalking } from "./walkWalking";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { planHumanAction } from "../prepared/planHumanAction";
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
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const walked: IHumanPlan = prepareRouted(context, props)(start);
  const seconds: number = walked.end;
  if (end - start < seconds - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "from",
      value: props.start,
      feasible:
        end - seconds >= 0
          ? { kind: "range", minimum: 0, maximum: end - seconds, unit: "s" }
          : null,
      reason: `the route takes ${seconds.toFixed(3)} s, but "${String(props.end)}" falls ${(end - start).toFixed(3)} s after "${String(props.start)}"`,
      fix: "open the travel earlier, or size its phase by AutoMovieMotionHumanBase.route",
    });
  const duration: number = props.phases.end;
  // A walk ratio as a ratio of the act: the walk runs from `start`, and a
  // window open at the walk's start or end stays open to the act's.
  function shifted(ratio: number): number {
    return (start + ratio * seconds) / duration;
  }
  // From the arrival the body stands quietly on the walk's last plants: the
  // stand law entered on the walk's final state, so the pelvis settles over
  // the feet from where the walk left it.
  const arrival: number = start + seconds;
  const rest: number = duration - arrival;
  const settled: IAutoMovieMotionHumanActionPlan | undefined =
    rest > 0
      ? prepareStand({
          ...context,
          offset: context.offset + arrival,
          entry: prepareArrived(context)(walked.posture(seconds)),
          params: {},
        })(rest)
      : undefined;
  const variations: NonNullable<IHumanPlan["variations"]> = [
    ...(walked.variations ?? []),
    ...(settled?.variations ?? []),
  ];
  return {
    end: duration,
    events: walked.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        time: start + event.time,
      }),
    ),
    contacts: walked.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        start: window.start <= 0 ? 0 : shifted(window.start),
        end: window.end >= 1 ? 1 : shifted(window.end),
      }),
    ),
    base: walked.base ?? { kind: "standing" },
    ...(walked.defaults === undefined ? {} : { defaults: walked.defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    ...prepareTravelPosture(
      context.entry.posture,
      [{ start, end: arrival, plan: walked }],
      settled === undefined
        ? undefined
        : { start: arrival, end: duration, plan: settled },
    ),
  };
}

/*
 * A route's walk or run as the gait law plans it from the entry, or from the
 * stance a measured route states, its target read at `t` since the action's
 * start.
 */
function prepareRouted(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoute &
    Pick<IAutoMovieMotionHumanBase.IRouteMeasure, "stance">,
): (t: number) => IHumanPlan {
  const pace: IAutoMovieMotionHumanBase.IRoute["pace"] = props.pace;
  const gait: IAutoMovieMotionHumanWalkGait =
    pace !== undefined && running(pace)
      ? runGait(pace)
      : walkWalking(
          pace === "slow"
            ? WALK_FROUDE.slow
            : pace === "fast"
              ? WALK_FROUDE.fast
              : WALK_FROUDE.normal,
        );
  const stance: IAutoMovieMotionHumanActionContext["entry"] | undefined =
    props.stance === undefined
      ? undefined
      : prepareStood(context)(props.stance);
  function prepareRead(
    target: IAutoMovieMotionFrameTarget,
  ): (t: number) => IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.prepareAt(context, { target });
  }
  const arrivalAt: (t: number) => IAutoMovieRigidTransform = prepareRead(
    props.target,
  );
  const viaAt: readonly ((t: number) => IAutoMovieRigidTransform)[] | undefined =
    props.via?.map(prepareRead);
  const toward: ((t: number) => IAutoMovieRigidTransform) | undefined =
    props.facing === undefined ||
    props.facing === "path" ||
    props.facing.type === "yaw"
      ? undefined
      : prepareRead(props.facing);
  const held: IAutoMovieMotionHumanWalkParams["facing"] =
    typeof props.facing === "object" && props.facing.type === "yaw"
      ? props.facing
      : undefined;
  return (t: number): IHumanPlan => {
  const arrival: IAutoMovieRigidTransform = arrivalAt(t);
  const ahead: IAutoMovieVector3 | undefined =
    props.arrivalFacing === "path"
      ? undefined
      : AutoMovieEngineQuaternion.rotateVector(arrival.rotation, {
          x: 0,
          y: 0,
          z: 1,
        });
  const via: IAutoMovieVector3[] | undefined = viaAt?.map(
    (read): IAutoMovieVector3 => read(t).position,
  );
  const facing: IAutoMovieMotionHumanWalkParams["facing"] =
    toward === undefined
      ? held
      : { type: "toward", toward: toward(t).position };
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
  // A walking pace walks in its own gait and a running pace runs in its own,
  // a styled gait's fields laid over either.
  const params: Omit<IAutoMovieMotionHumanWalkParams, "pace"> = {
    ...common,
    ...(facing === undefined || (pace !== undefined && running(pace))
      ? {}
      : { facing }),
  };
  return planHumanAction(
    planHumanGait(
      {
        ...context,
        ...(stance === undefined ? {} : { entry: stance }),
        offset: context.offset + t,
        params,
      },
      {
        gait: { ...gait, ...props.gait },
        ...(props.on === undefined ? {} : { on: props.on }),
      },
    ),
    context,
  );
  };
}

/*
 * The entry a measured route sets out from when it states a stance: the body
 * standing at rest in that posture, its solved pose, each foot planted on the
 * ground where the posture puts it, and nothing moving.
 */
function prepareStood(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    FEET,
  );
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (posture) => {
  const pose: IAutoMovieMotionHumanActionContext["entry"]["pose"] =
    resolve(posture).pose;
  const bones: IAutoMovieResolvedBones = bonesOf(pose);
  function foot(
    was: IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide],
    bone: IAutoMovieResolvedBone,
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    return {
      ...was,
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
    feet: {
      left: foot(
        entry.feet.left,
        bones[AutoMovieEngineBoneIndex.leftFoot]!,
      ),
      right: foot(
        entry.feet.right,
        bones[AutoMovieEngineBoneIndex.rightFoot]!,
      ),
    },
    supports: [
      { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
      { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
    ],
    base: { kind: "standing" },
  };
  };
}

/*
 * A route's walks as the gait law plans them: one to the target, or, for a
 * route that passes a frame, one to that frame (passing the `via` frames) and
 * one on to the target stepped from the stance the first arrived in. The first
 * reads its targets at `t`, the second at `t` plus `on` of the first's length.
 */
export function preparePlanHumanRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRouteMeasure,
): (t: number, on: (first: number) => number) => IHumanPlan[] {
  if (props.pass === undefined) {
    const routed: (t: number) => IHumanPlan = prepareRouted(context, props);
    return (t: number): IHumanPlan[] => [routed(t)];
  }
  const toPass: (t: number) => IHumanPlan = prepareRouted(context, {
    ...props,
    target: props.pass,
  });
  const { via: _via, pass: _pass, ...rest }: IAutoMovieMotionHumanBase.IRouteMeasure =
    props;
  return (t, on) => {
    const first: IHumanPlan = toPass(t);
    const onward: IAutoMovieMotionHumanBase.IRouteMeasure = {
      ...rest,
      stance: first.posture(first.end),
    };
    return [first, prepareRouted(context, onward)(t + on(first.end))];
  };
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
  const start: number = props.phases.time(props.start);
  const at: number = props.phases.time(pass.time);
  const end: number = props.phases.time(props.end);
  const walks: IHumanPlan[] = preparePlanHumanRoute(context, {
    ...props,
    pass: pass.target,
  })(start, (): number => at - start);
  const first: IHumanPlan = walks[0]!;
  const second: IHumanPlan = walks[1]!;
  const one: number = first.end;
  const two: number = second.end;
  if (at - start < one - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "pass.at",
      value: pass.time,
      feasible: null,
      reason: `the walk to the passed frame takes ${one.toFixed(3)} s, but "${String(pass.time)}" falls ${(at - start).toFixed(3)} s after "${String(props.start)}"`,
      fix: "pass the frame later, or size its phase by AutoMovieMotionHumanBase.route with pass (its first leg)",
    });
  if (end - at < two - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: null,
      reason: `the walk on from the passed frame takes ${two.toFixed(3)} s, but "${String(props.end)}" falls ${(end - at).toFixed(3)} s after "${String(pass.time)}"`,
      fix: "arrive later, or size its phase by AutoMovieMotionHumanBase.route with pass (its second leg)",
    });
  const duration: number = props.phases.end;
  const arrival: number = at + two;
  const rest: number = duration - arrival;
  const held: IAutoMovieMotionHumanPosture = first.posture(one);
  const settled: IAutoMovieMotionHumanActionPlan | undefined =
    rest > 0
      ? prepareStand({
          ...context,
          offset: context.offset + arrival,
          entry: prepareArrived(context)(second.posture(two)),
          params: {},
        })(rest)
      : undefined;
  // A leg's ratio as a ratio of the act.
  function leg(opening: number, length: number): (ratio: number) => number {
    return (ratio: number): number => (opening + ratio * length) / duration;
  }
  const early: (ratio: number) => number = leg(start, one);
  const late: (ratio: number) => number = leg(at, two);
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
    .map((event: IAutoMovieMotionEvent): string => event.name)
    .filter((name: string): boolean => !NUMBERED.test(name));
  const variations: NonNullable<IHumanPlan["variations"]> = [
    ...(first.variations ?? []),
    ...(second.variations ?? []),
    ...(settled?.variations ?? []),
  ];
  const defaults: NonNullable<IHumanPlan["defaults"]> = [
    ...(first.defaults ?? []),
    ...(second.defaults ?? []),
  ];
  return {
    end: duration,
    events: [
      ...first.events
        .filter(
          (event: IAutoMovieMotionEvent): boolean =>
            !repeated.includes(event.name),
        )
        .map(
          (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
            ...event,
            time: start + event.time,
          }),
        ),
      ...second.events.map(
        (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => {
          const numbered: RegExpExecArray | null = NUMBERED.exec(event.name);
          return {
            ...event,
            name:
              numbered === null
                ? event.name
                : `${numbered[1]}${Number(numbered[2]) + counted(numbered[1]!)}`,
            time: at + event.time,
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
          start: window.start <= 0 ? 0 : early(window.start),
          end: window.end >= 1 ? at / duration : early(window.end),
        }),
      ),
      ...second.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          start: window.start <= 0 ? at / duration : late(window.start),
          end: window.end >= 1 ? 1 : late(window.end),
        }),
      ),
    ],
    base: second.base ?? { kind: "standing" },
    ...(defaults.length === 0 ? {} : { defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    ...prepareTravelPosture(
      context.entry.posture,
      [
        { start, end: start + one, plan: first, held },
        { start: at, end: arrival, plan: second },
      ],
      settled === undefined
        ? undefined
        : { start: arrival, end: duration, plan: settled },
    ),
  };
}

interface ITravelStage {
  start: number;
  end: number;
  plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture">;
  held?: IAutoMovieMotionHumanPosture;
}

/*
 * Keep every stage's local clock when selecting its full or projected reader.
 */
function prepareTravelPosture(
  entry: IAutoMovieMotionHumanPosture,
  walking: readonly ITravelStage[],
  settling: ITravelStage | undefined,
): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  const stages: readonly ITravelStage[] =
    settling === undefined ? walking : [...walking, settling];
  function prepareRead(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const read = stages.map(({ start, end, plan, held }) => ({
      start,
      end,
      held,
      posture: channels === undefined
        ? plan.posture
        : (plan.preparePosture?.(channels) ?? plan.posture),
    }));
    return (t, projection, evaluation) => {
      for (let i: number = read.length - 1; i >= 0; --i) {
        const stage = read[i]!;
        if (t < stage.start) continue;
        if (stage.held !== undefined && t >= stage.end) return stage.held;
        return stage.posture(
          Math.min(t, stage.end) - stage.start,
          projection,
          evaluation,
        );
      }
      return entry;
    };
  }
  return { posture: prepareRead(), preparePosture: prepareRead };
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
function prepareArrived(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function foot(
    was: IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide],
    leg: IAutoMovieMotionHumanPosture["limbs"]["leftLeg"],
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    return {
      ...was,
      ankle: leg?.point ?? was.ankle,
      rotation: leg?.rotation ?? was.rotation,
      planted: true,
      velocity: still,
      acceleration: still,
      spin: still,
    };
  }
  return (posture) => ({
    ...entry,
    posture,
    pose: resolve(posture).pose,
    velocity: { ...entry.velocity, linear: still },
    feet: {
      left: foot(entry.feet.left, posture.limbs.leftLeg),
      right: foot(entry.feet.right, posture.limbs.rightLeg),
    },
  });
}

/*
 * Whether a route's pace runs; any other pace walks.
 */
function running(
  pace: NonNullable<IAutoMovieMotionHumanBase.IRoute["pace"]>,
): pace is IAutoMovieMotionHumanGait.RunPace {
  return pace === "jog" || pace === "run" || pace === "sprint";
}
