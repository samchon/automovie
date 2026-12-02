import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanWorkout,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionManner } from "../../compose/internal/motionManner";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { WorkoutBodyweight } from "../workout/WorkoutBodyweight";
import { WorkoutDance } from "../workout/WorkoutDance";
import { WorkoutEquipment } from "../workout/WorkoutEquipment";
import { WorkoutFeet } from "../workout/WorkoutFeet";
import { WorkoutFloor } from "../workout/WorkoutFloor";
import { WorkoutGym } from "../workout/WorkoutGym";
import { WorkoutHanging } from "../workout/WorkoutHanging";
import { WorkoutLoad } from "../workout/WorkoutLoad";
import { WorkoutLying } from "../workout/WorkoutLying";
import { WorkoutPlace } from "../workout/WorkoutPlace";
import { WorkoutPoses } from "../workout/WorkoutPoses";
import { WorkoutStanding } from "../workout/WorkoutStanding";
import { WorkoutSupport } from "../workout/WorkoutSupport";
import { workoutContacts } from "../workout/workoutContacts";
import { workoutFloorClearance } from "../workout/workoutFloorClearance";
import { workoutFloorStance } from "../workout/workoutFloorStance";
import { workoutLaidHands } from "../workout/workoutLaidHands";
import { workoutSpans } from "../workout/workoutSpans";
import { workoutWallSit } from "../workout/workoutWallSit";
import { ExerciseKey } from "./ExerciseKey";
import { hangRings } from "./hangRings";
import { prepareWorkoutBlends } from "./prepareWorkoutBlends";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planStand } from "../../compose/locomotion/stand";
import { floorEntryDown } from "../../compose/floor/floorEntry";
import { motionClockSequence } from "../../compose/internal/motionClockSequence";
import { prepareHumanChannelMerge } from "../../compose/internal/prepareHumanChannelMerge";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";

/*
 * An exercise, a stretch or a pose done on a support that is not only the feet,
 * or with the feet kept under a moving trunk: the body gets from standing into
 * the exercise's first posture, passes through the postures of each repetition,
 * and gets up again.
 *
 * The physics is kinematic and stated: every posture is a set of joint angles
 * and a whole-body tilt (`WorkoutKind`, `ExerciseKey`), passed through in joint
 * space on minimum-jerk progress, and the body is placed by what bears it. The
 * bones that bear (the toes of a push-up, the hands on a bar, the pelvis on a
 * bench, the feet of a squat) keep their mean place, so the body pivots about
 * its support and rises by what its limbs shorten. Hands that bear on the floor
 * are laid there by the arm's solve and stay. Nothing is integrated: no force,
 * no load and no balance check decides a posture.
 *
 * Events: `enter`; for each repetition `r` the kind's own pairs (such as
 * `lower1`, `bottom1`, `press1`, `top1`; `reach1`, `reachEnd1` for a held
 * pose); `release` and `relax`. With `stay`, the body is left on its support
 * and the plan declares that base. A succeeding exercise with the same floor
 * stance uses the incoming palms and bearing pins. An already lowered entry
 * approaches the first key from its displayed posture.
 *
 * First pass limits: the way down from standing and back is a blend of the two
 * postures with the root carried between them and kept above the floor, so the
 * feet slide while it lasts and no hand helps; equipment (bars, benches,
 * machines, ropes) is not shown and nothing is held; a kind's own table states
 * which of its supports are kept by angles alone.
 */
export namespace workout {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "workout";

  /*
   * Cancel table: from the end, into standing, walking or another exercise.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "workout", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * The exercises.
   */
  export const KINDS: Readonly<
    Record<IAutoMovieMotionHumanWorkout.Kind, IAutoMovieMotionHumanWorkoutKind>
  > = {
    ...WorkoutFloor.KINDS,
    ...WorkoutEquipment.KINDS,
    ...WorkoutGym.KINDS,
    ...WorkoutBodyweight.KINDS,
    ...WorkoutLying.KINDS,
    ...WorkoutStanding.KINDS,
    ...WorkoutPoses.KINDS,
    ...WorkoutHanging.KINDS,
    ...WorkoutDance.KINDS,
  };

  /*
   * Plan an exercise.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the count is not a positive whole number, the
   * hold is negative, or a hanging kind names no bar.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWorkout.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanWorkout.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const kind: IAutoMovieMotionHumanWorkoutKind = KINDS[p.kind];
    const reps: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "count",
      p.count ?? kind.count,
    );
    if (p.hold !== undefined)
      AutoMovieMotionHumanRefusal.Bound.least("hold", p.hold, 0, "s");
    const stay: boolean = p.stay === true;
    const floor: workoutFloorStance.IEntry = workoutFloorStance(context, kind);
    const heldFloorStance: boolean = floor.held;
    const entered: IAutoMovieMotionHumanPosture | null = floor.entered;
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const restoresStance: boolean = entered !== null && !stay;
    const standPlan: IAutoMovieMotionHumanActionPlan = planStand({
      ...context,
      params: restoresStance ? { hold: 1, sway: 0 } : { hold: 1 },
    });
    const standing: IAutoMovieMotionHumanPosture = standPlan.posture(0);
    // The opening standing reference can inherit a low root. A floor rise
    // returns to the same fully settled foot placement that stand solves.
    const recovery: ReturnType<typeof GymnasticsFlight.freeze> | null =
      restoresStance
        ? GymnasticsFlight.freeze(body, standPlan.posture(standPlan.end))
        : null;

    // The support a prop gives: its affordance's place as the action starts.
    const borne: IAutoMovieVector3 | null =
      p.on === undefined ? null : WorkoutSupport.at(context, p.on);
    const route: readonly IAutoMovieMotionHumanWorkoutKind.IStep[] = kind.route(
      body,
      borne?.y,
    );
    const first: IAutoMovieMotionHumanWorkoutKind.IStep = route[0]!;
    const neutral: IAutoMovieMotionHumanExerciseKey.IKey =
      ExerciseKey.standing(body);
    const stood: IAutoMovieMotionHumanExerciseKey.IKey =
      recovery === null
        ? neutral
        : { ...neutral, joints: recovery.posture.joints };
    // Even a standing first key gives the second hand time to approach
    // before its declared grip. The 0.25 s setup is an authored stage beat.
    const loaded: boolean = p.load?.other !== undefined;
    const { phases, spans, between, held }: workoutSpans.IPlanned =
      workoutSpans({
        kind,
        route,
        reps,
        stay,
        hold: p.hold,
        stood,
        setup: heldFloorStance
          ? 0.25
          : loaded
            ? Math.max(0.25, kind.enter)
            : kind.enter,
        // Let the next action inherit the recovered two-foot stance.
        relax: recovery === null ? 0 : 0.12,
      });
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockSequence(phases),
      modifiers,
      { holds: held },
    );
    const duration: number = clock.end;

    // Where the bearing bones stay.
    const yaw: number = standing.yaw;
    const footed: (
      placed: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionHumanPosture = WorkoutFeet.keep(context, kind, yaw);
    const at: IAutoMovieVector3 = WorkoutPlace(
      { context, kind, standing, first: first.key, borne },
      heldFloorStance,
    );
    const pins: readonly AutoMovieHumanoidBone[] = kind.pin
      .map(
        (pin: IAutoMovieMotionHumanExerciseKey.Pin): AutoMovieHumanoidBone =>
          pin === "gripLeft" || pin === "gripRight"
            ? body.surfaces.sockets[pin].bone
            : pin,
      )
      .filter(
        (
          value: AutoMovieHumanoidBone,
          at: number,
          list: readonly AutoMovieHumanoidBone[],
        ): boolean => list.indexOf(value) === at,
      );
    const starts: number[] = spans.map((span: workoutSpans.ISpan): number =>
      clock.time(span.from),
    );
    const blends: ReturnType<typeof prepareWorkoutBlends> =
      prepareWorkoutBlends(spans);
    const floorClearance: ReturnType<typeof workoutFloorClearance> | null =
      kind.anchor === "stance" || kind.base === "hanging"
        ? null
        : workoutFloorClearance(
            body,
            [...humanColliderBones(body)].filter(
              (bone: AutoMovieHumanoidBone): boolean =>
                !(kind.hands === true && ARM.test(bone)),
            ),
          );

    // How far the supported posture at the far end of each way down or up
    // sinks itself, by span, read once.
    const pinKey: ReturnType<typeof ExerciseKey.preparePinned> =
      ExerciseKey.preparePinned(body, yaw, kind.pin, pins);
    function pin(
      key: IAutoMovieMotionHumanExerciseKey.IKey,
      project: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture {
      return pinKey(key, at, project);
    }
    const emptyBar =
      p.load === undefined && (p.kind === "snatch" || p.kind === "cleanAndJerk")
        ? WorkoutGym.prepareEmptyBar(body, p.kind)
        : undefined;
    // A fixed key on this action's fixed anchor needs one pin observation.
    // Godot similarly reads one-key tracks directly (animation.cpp, _interpolate).
    const settled: ISettled[] = spans.map(
      (span: workoutSpans.ISpan, index: number): ISettled => {
        const project: IAutoMovieMotionHumanPosture.Projection =
          body.projection;
        const length: number = (starts[index + 1] ?? duration) - starts[index]!;
        let heldRoot: IAutoMovieVector3 | undefined;
        let far: number | undefined;
        if (span.a === span.b && length > 1e-9) {
          const key: IAutoMovieMotionHumanExerciseKey.IKey = blends[index]!(1);
          heldRoot = pin(emptyBar?.(key) ?? key, project).root;
        }
        if (
          floorClearance !== null &&
          (span.a === stood || span.b === stood)
        ) {
          const endpoint: IAutoMovieMotionHumanExerciseKey.IKey =
            span.a === stood ? span.b : span.a;
          far = floorClearance(pin(endpoint, project), project);
        }
        return { heldRoot, far };
      },
    );
    function posture(
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture {
      const project: IAutoMovieMotionHumanPosture.Projection =
        projection ?? body.projection;
      const index: number = Math.max(
        0,
        AutoMovieEngineKeyframeSearch.firstAfter(
          starts.length,
          (i: number): number => starts[i]!,
          t,
        ) - 1,
      );
      const s: workoutSpans.ISpan = spans[index]!;
      const opened: number = starts[index]!;
      const length: number = (starts[index + 1] ?? duration) - opened;
      const ratio: number =
        length > 1e-9 ? Math.min(1, Math.max(0, (t - opened) / length)) : 1;
      const weight: number =
        AutoMovieEngineMotionSampling.minimumJerkShare(ratio);
      const blended: IAutoMovieMotionHumanExerciseKey.IKey =
        blends[index]!(weight);
      const key: IAutoMovieMotionHumanExerciseKey.IKey =
        emptyBar?.(blended) ?? blended;
      const heldRoot: IAutoMovieVector3 | undefined =
        s.a === s.b ? settled[index]!.heldRoot : undefined;
      const placed: IAutoMovieMotionHumanPosture =
        heldRoot === undefined
          ? pin(key, project)
          : { ...ExerciseKey.posed(key, yaw), root: { ...heldRoot } };
      // A stance is where the body already stands.
      if (kind.anchor === "stance") return footed(placed);
      // How far the body is on its support: carried there from standing.
      const down: number =
        s.a === stood
          ? s.b === stood
            ? 0
            : weight
          : s.b === stood
            ? 1 - weight
            : 1;
      if (down >= 1) return placed;
      const carried: IAutoMovieMotionHumanPosture = {
        ...placed,
        root: AutoMovieEngineVector3.lerp(
          s.b === stood && recovery !== null
            ? recovery.posture.root
            : standing.root,
          placed.root,
          down,
        ),
      };
      if (floorClearance === null) return carried;

      // The floor is a constraint on the way down and up, read on the body's
      // colliders as the floor audit reads them: the carried root is raised
      // by whatever the body would sink under the floor beyond the share the
      // way has reached of what the supported posture at the way's far end
      // sinks itself, so the way meets that posture continuously. Hands laid
      // on the floor are placed by the arm's solve after this, so a kind
      // that lays them is read without its keyed arms.
      const supported: number = settled[index]!.far!;
      const rise: number = Math.max(
        0,
        floorClearance(carried, project) - down * supported,
      );
      return rise === 0
        ? carried
        : {
            ...carried,
            root: { ...carried.root, y: carried.root.y + rise },
          };
    }

    const work: string = spans[1]!.from;
    const workAt: number = clock.time(work);
    const from: number = heldFloorStance ? 0 : workAt / duration;
    const to: number = stay ? 1 : clock.time("release") / duration;
    const entering: (t: number) => number = clock.ratio("enter", work);
    const releasing: (t: number) => number = clock.ratio("release", "relax");
    const presence: (t: number) => number = clock.envelope(
      ["enter", work],
      ["release", "relax"],
    );
    function present(t: number): number {
      if (heldFloorStance) return stay ? 1 : 1 - releasing(t);
      return stay ? entering(t) : presence(t);
    }
    const workoutPosture: IAutoMovieMotionHumanPrimitive["write"] = (
      _base,
      t,
      _before,
      projection,
    ) => posture(t, projection);
    const enterPosture: IAutoMovieMotionHumanPrimitive["write"] =
      entered === null
        ? workoutPosture
        : floorEntryDown(
            body,
            entered,
            workAt,
            (t: number): number =>
              AutoMovieEngineMotionSampling.minimumJerkShare(entering(t)),
            workoutPosture,
            entered,
          );
    const channels: AutoMovieMotionHumanChannel[] = [
      "root",
      "trunk",
      "head",
      "leftLeg",
      "rightLeg",
      ...(kind.hands === true ? [] : (["leftArm", "rightArm"] as const)),
    ];
    const load: IAutoMovieMotionHumanWorkoutLoad.ILoad | null =
      p.load === undefined
        ? null
        : WorkoutLoad(
            context,
            p.load,
            kind.midfoot === true,
            p.kind === "cleanAndJerk" || p.kind === "snatch",
            from,
          );

    /*
     * The time-only keyed contribution, including any load owned by the
     * exercise.
     */
    const write: IAutoMovieMotionHumanPrimitive["write"] = (
      base: IAutoMovieMotionHumanPosture,
      t: number,
      _before?: IAutoMovieMotionHumanPrimitive.Reader,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const project: IAutoMovieMotionHumanPosture.Projection =
        projection ?? body.projection;
      const placed: IAutoMovieMotionHumanPosture = enterPosture(
        base,
        t,
        undefined,
        project,
      );
      return load === null ? placed : load.apply(placed, project);
    };
    // The support hand must seat at every authored work key. Entry blends
    // may approach the bar before the declared second grip begins.
    const admit: IAutoMovieMotionHumanWorkoutLoad.ILoad["admit"] = load?.admit;
    if (admit !== undefined) {
      const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
      const firstWork: number = clock.time(work);
      // The spans inside the work, each start key once, in order.
      const inside: { key: IAutoMovieMotionHumanExerciseKey.IKey; at: number }[] =
        spans
          .map(
            (
              span: workoutSpans.ISpan,
              index: number,
            ): { key: IAutoMovieMotionHumanExerciseKey.IKey; at: number } => ({
              key: span.a,
              at: starts[index]!,
            }),
          )
          .filter(
            (one: { at: number }): boolean =>
              !(one.at < firstWork || one.at > to * duration),
          )
          .filter(
            (
              one: { key: IAutoMovieMotionHumanExerciseKey.IKey },
              i: number,
              list: readonly { key: IAutoMovieMotionHumanExerciseKey.IKey }[],
            ): boolean =>
              list.findIndex(
                (other: { key: IAutoMovieMotionHumanExerciseKey.IKey }): boolean =>
                  other.key === one.key,
              ) === i,
          );
      for (const { at } of inside) admit(write(standing, at, undefined, project));
    }
    const contacts: IAutoMovieMotionHumanContactWindow[] = workoutContacts({
      kind,
      prop: p.on?.prop,
      spans,
      starts,
      between,
      clock,
      from,
      to,
      recovers: recovery !== null,
    });
    const hung: typeof write = hangRings(write, context, contacts, duration);
    const primitives: IAutoMovieMotionHumanPrimitive[] = [
      { channels, reads: [], start: 0, end: duration, write: hung },
    ];
    if (kind.hands === true)
      primitives.push(
        ...workoutLaidHands({
          context,
          kind,
          first: first.key,
          yaw,
          at,
          pins,
          held: heldFloorStance,
          restored: recovery?.pose,
          present,
          clock,
        }),
      );
    const posed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: humanBaseStill(duration, standing, contacts),
      clock,
      primitives,
    });
    const composed: IAutoMovieMotionHumanActionPlan =
      load === null
        ? posed
        : {
            ...posed,
            contacts: [...posed.contacts, ...load.contacts],
            ...(loaded
              ? {
                  events: [
                    ...posed.events,
                    { name: "loadReady", share: from },
                  ].sort((a, b): number => a.ratio - b.ratio),
                }
              : {}),
            holds: load.holds,
            hands: load.hands,
          };
    const finished: IAutoMovieMotionHumanActionPlan = stay
      ? {
          ...composed,
          base:
            kind.base === "seated" ? { kind: "seated" } : { kind: kind.base },
        }
      : composed;
    const result: IAutoMovieMotionHumanActionPlan = workoutWallSit(
      context,
      finished,
      workAt,
      to * duration,
    );

    // Keep repetition selection in the indexed clock, including zero-length
    // keys. Laid hands still read the earlier channels through composition.
    const merge: ReturnType<typeof prepareHumanChannelMerge> =
      prepareHumanChannelMerge(channels);
    HumanPreparedPlayback.attach(result, body, {
      mode: "posture",
      phases: [
        {
          from: 0,
          to: duration,
          sample: (
            ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
          ): IAutoMovieMotionHumanPlayback.ISample => {
            const [t, demand] = args;
            return {
              posture:
                result !== finished ||
                kind.hands === true ||
                demand !== undefined
                  ? result.posture(...args)
                  : merge(standing, hung(standing, t, undefined, undefined)),
            };
          },
        },
      ],
    });
    return result;
  }
  /*
   * The colliders of an arm, from the shoulder out.
   */
  const ARM: RegExp = /(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;
}

/*
 * What a span fixes once for all its seconds: the root a held key keeps, and
 * how far the posture at the span's far end sinks itself.
 */
interface ISettled {
  heldRoot: IAutoMovieVector3 | undefined;
  far: number | undefined;
}
