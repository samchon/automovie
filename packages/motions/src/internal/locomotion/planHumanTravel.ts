import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { preparePlanHumanRoute } from "./preparePlanHumanRoute";
import { prepareRoutedHumanTravel as prepareRouted } from "../gait-admission/prepareRoutedHumanTravel";
import { prepareStand } from "../../compose/locomotion/prepareStand";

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
