import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanEveryday } from "../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";

/** Standing workouts, staged floor holds and fixed apparatus hangs. */
export namespace AutoMovieMotionHumanWorkout {
  /** Rows performed on the entry stance with no loaded-bar constraint. */
  export type Standing =
    | "arabesque"
    | "armCircles"
    | "backSquat"
    | "bentOverRow"
    | "calfRaise"
    | "chestStretch"
    | "chestTrap"
    | "closedHold"
    | "curl"
    | "deadlift"
    | "frontRaise"
    | "frontSquat"
    | "gobletSquat"
    | "goodMorning"
    | "header"
    | "kettlebellSwing"
    | "lateralRaise"
    | "legSwings"
    | "lowBlock"
    | "overheadPress"
    | "powerClean"
    | "risingBlock"
    | "romanianDeadlift"
    | "shrug"
    | "streetRock"
    | "thighTrap"
    | "tricepsExtension"
    | "tricepsStretch";

  /** Rows whose arms can carry a prop from one existing hand grip. */
  export type SingleHandLoad =
    | "bentOverRow"
    | "curl"
    | "frontRaise"
    | "lateralRaise"
    | "shrug"
    | "tricepsExtension";

  /** The workout rows that use a standing entry. */
  export interface IStanding {
    /** Selects the joint keys, cue names and provisional timing. */
    kind: Standing;

    /** Positive whole repetitions. Omit to use the row's default. */
    count?: number;

    /** Seconds to hold a stretch, arabesque or closed hold, at least zero. */
    hold?: number;

    /** Keep the last exercise pose through the end when true. */
    stay?: boolean;

    /** Tempo of the moving phases and scale of the holds. */
    manner?: IAutoMovieMotionManner;

    /** Unloaded entry. Choose a load-capable row to name a held prop. */
    load?: never;
  }

  /** A row with a prop already held in one hand at entry. */
  export interface ILoaded extends Omit<IStanding, "kind" | "load"> {
    kind: SingleHandLoad;

    /** The prop and the hand that already holds it. */
    load: Pick<IAutoMovieMotionHumanWorkoutLoad.IParams, "prop" | "hand">;
  }

  /** A floor hold entered near its supported pose. */
  export interface IFloorHold {
    /** Plank bears on the toe tips, downward dog on the soles. */
    kind: "plank" | "downwardDog";

    /** The two palm stations. Each frame's +Y points out of the floor. */
    palms: IContacts;

    /** The two toe or sole stations, with the same frame convention. */
    feet: IContacts;

    /** Seconds to settle, greater than zero. */
    approach: number;

    /** Seconds to hold, greater than zero. */
    hold: number;
  }

  /** Left and right material contact stations. */
  export interface IContacts {
    left: IAutoMovieMotionFrameTarget;
    right: IAutoMovieMotionFrameTarget;
  }

  /** A stationary hang from two staged grips. */
  export type IHang = Omit<AutoMovieMotionHumanApparatus.IHold, "apparatus">;

  /** The straight, solo figures of a beat-locked dance. */
  export interface IDance extends Pick<
    IAutoMovieMotionHumanDance.IParams,
    "bpm" | "count" | "lock" | "side"
  > {
    /** The floor pattern walked by the feet. */
    kind: "stepTouch" | "boxStep";
  }

  /**
   * Step through a repeating lateral step-touch or six-step box.
   *
   * Each footprint is placed relative to its own entry foot. The figure
   * scales to a shoulder width. A foot leaves halfway through the preceding
   * beat interval and lands on its beat. The last beat opens a settled hold
   * one beat long and admits cuts to standing, walking or another dance.
   *
   * @param context The standing entry, figure and tempo or score.
   * @returns The prepared figure with one beat and one footfall cue per landing.
   * @throws {AutoMovieMotionHumanRefusal} For an invalid beat clock, an
   *   unplanted entry foot or an infeasible footfall.
   */
  export function dance(
    context: IAutoMovieMotionHumanActionContext<IDance>,
  ): IAutoMovieMotionHumanPrepared {
    const { kind, bpm = 120, count = 8, lock, side = "right" }: IDance =
      context.params;
    const nominal: number = 60 / bpm;
    const { beats, spans }: IAutoMovieMotionHumanPhasesBeats =
      AutoMovieMotionHumanPhases.beats(context, {
        source: lock === undefined
          ? { type: "tempo", bpm, offset: nominal }
          : {
              type: "cues",
              entity: lock.of,
              mode: lock.mode ?? "regularized",
              ...(lock.event === undefined ? {} : { event: lock.event }),
            },
        count,
      });
    const first: number = AutoMovieMotionHumanRefusal.Bound.above(
      "first beat", beats[0]!, 0, "s",
    );
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          ...beats.flatMap(
            (beat: number, index: number): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
              {
                name: index === 0 ? "ready" : `beat${index}`,
                length: { type: "at", time: beat - (spans[index - 1] ?? first) / 2 },
                event: index !== 0,
              },
              {
                name: `lift${index + 1}`,
                length: { type: "at", time: beat },
                event: false,
              },
            ],
          ),
          { name: `beat${count}`, length: spans.at(-1) ?? nominal, fixed: true },
        ],
        names: { [`beat${count}`]: "relax" },
      });
    const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
    const figure: readonly IDanceStep[] = DANCE[kind];
    const width: number = 2 * context.body.measure.shoulderHalfWidth;
    const lateral: number = side === "right" ? width : -width;
    const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanPose.heading({
      yaw: context.entry.posture.yaw, pitch: 0, roll: 0,
    });
    const feet: Readonly<Record<AutoMovieHumanSide, IDanceFoot>> = {
      left: danceFoot(context, "left", rotation),
      right: danceFoot(context, "right", rotation),
    };
    const steps: readonly IAutoMovieMotionHumanBase.IFootfall<string>[] =
      beats.map((_: number, index: number): IAutoMovieMotionHumanBase.IFootfall<string> => {
        const [lead, across, forward]: IDanceStep = figure[index % figure.length]!;
        const foot: AutoMovieHumanSide = lead ? side : other;
        return {
          side: foot,
          leave: `lift${index + 1}`,
          time: `beat${index + 1}`,
          target: {
            type: "offset",
            of: feet[foot].target,
            transform: {
              position: { x: across * lateral, y: 0, z: forward * width },
              rotation: feet[foot].relativeRotation,
            },
          },
        };
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.footwork(context, {
        phases,
        start: "start",
        end: "end",
        steps,
        lift: 0.04 * context.body.measure.stature,
      }),
      family: "dance",
      parts: [],
      interrupts: { dance: RELAX_CUT, stand: RELAX_CUT, walk: RELAX_CUT },
      decisive: "beat1",
    });
  }

  /**
   * Hold the yoga mountain pose on the standing base for ten seconds.
   *
   * The provisional hold is the historical mountain-pose row's fixed duration.
   * The stand's sway, support and cuts apply.
   *
   * @param context The occurrence with the stand's optional sway and support.
   * @returns The standing plan and its settled cue.
   * @throws {AutoMovieMotionHumanRefusal} As the standing plan refuses the entry.
   */
  export function mountainPose(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanStand.IParams, "hold">>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.stand({
      ...context,
      params: { ...context.params, hold: 10 },
    });
  }

  /**
   * Run a keyed exercise cycle on a standing entry.
   *
   * Each repetition emits its departure and arrival cues in order with a
   * one-based suffix, such as `lower1`, `bottom1`, `rise1`, `top1`.
   * `enter` sets up the first pose. `release` returns to the entry unless
   * `stay` is set. At `relax`, cuts to `stand`, `walk` and `workout`
   * keep the stance foot. Start with both feet planted on level ground.
   * The closed hold is a solo ballroom pose. The soccer rows stage the
   * body around a contact cue. Arabesque, leg swings and thigh trap bear
   * on the left foot. Calf raises bear through the balls of the feet. Other
   * rows keep both feet planted. Power clean keys show an unloaded lift
   * with separate extension, catch and standing rack cues. A named load
   * follows its existing grip.
   *
   * Row angles and nominal seconds are the workout table's provisional
   * staging values from ACSM's Guidelines, 11th ed., and NSCA's Essentials
   * of Strength Training and Conditioning, 4th ed. Manner scales moving
   * phases and holds through the shared phase clock.
   *
   * @param context The performer, standing entry and selected exercise.
   * @returns The prepared exercise, including its cues and support windows.
   * @throws {AutoMovieMotionHumanRefusal} `base` on a nonstanding entry or
   *   an unplanted entry foot,
   *   `parameter` on an invalid count or negative hold, `reach` on a
   *   stance beyond the contact fit, and `affordance` on a load absent
   *   from its named hand.
   */
  export function workout(
    context: IAutoMovieMotionHumanActionContext<IStanding | ILoaded>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const { params, entry }: typeof context = context;
    const row: IRow = ROWS[params.kind];
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      params.count ?? row.count,
    );
    const hold: number | undefined =
      params.hold === undefined
        ? undefined
        : AutoMovieMotionHumanRefusal.Bound.least("hold", params.hold, 0, "s");
    const cycle: readonly ITimedStep[] = Array.from(
      { length: count },
      (_, index: number): ITimedStep[] =>
        row.steps.map(
          (step: IStep): ITimedStep => ({
            ...step,
            leave: `${step.leave}${index + 1}`,
            arrive: `${step.arrive}${index + 1}`,
            hold: (step.seconds === 0 ? hold : undefined) ?? step.hold ?? 0,
          }),
        ),
    ).flat();
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        ...(params.manner === undefined ? {} : { manner: params.manner }),
        phases: [
          { name: "enter", length: row.approach },
          ...cycle.flatMap(
            (step: ITimedStep): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
              { name: step.leave, length: step.seconds },
              { name: step.arrive, length: step.hold, still: true },
            ],
          ),
          ...(params.stay === true
            ? []
            : [{ name: "release", length: row.approach }]),
          { name: "relax", length: 0 },
        ],
      });
    const postures: readonly IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
      ...(row.approach === 0
        ? []
        : [{ time: cycle[0]!.leave, posture: row.first, stop: true }]),
      ...cycle.flatMap(
        (step: ITimedStep, index: number): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
          { time: step.arrive, posture: step.key, stop: true },
          ...(step.hold === 0
            ? []
            : [{
                time:
                  cycle[index + 1]?.leave ??
                  (params.stay === true ? "relax" : "release"),
                posture: step.key,
                stop: true,
              }]),
        ],
      ),
      ...(params.stay === true || row.approach === 0
        ? []
        : [{ time: "relax", posture: upright(entry.posture.joints), stop: true }]),
    ];
    const keys: readonly IAutoMovieMotionHumanBase.ISupportKey<string>[] =
      postures.filter(
        (key: IAutoMovieMotionHumanBase.ISupportKey<string>, index: number): boolean =>
          index === 0 ||
          phases.time(key.time) > phases.time(postures[index - 1]!.time),
      );
    const load: readonly IAutoMovieMotionHumanPreparedPart[] = params.load !== undefined
      ? [
          AutoMovieMotionHumanCustody.carry(context, {
            phases,
            prop: params.load.prop,
            sides: [params.load.hand ?? "right"],
            start: "start",
            end: "end",
          }),
        ]
      : [];
    if (row.feet !== undefined)
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: AutoMovieMotionHumanBase.support(context, {
          phases,
          contacts: row.feet.map(
            (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string> =>
              standingContact(context, side, row.point),
          ),
          keys,
          balance: "free",
          ends: "standing",
        }),
        parts: load,
        interrupts: STANDING_CUTS,
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanPose.keys(context, {
          phases,
          channels: UPPER_BODY,
          keys: [
            { time: "start", posture: entry.posture },
            ...keys.map(
              ({ time, posture }: IAutoMovieMotionHumanBase.ISupportKey<string>):
                IAutoMovieMotionHumanPose.IKey<string> => ({
                  time,
                  posture: {
                    ...entry.posture,
                    joints: { ...entry.posture.joints, ...posture.joints },
                  },
                }),
            ),
          ],
        }),
        ...load,
      ],
      interrupts: STANDING_CUTS,
    });
  }

  /**
   * Retain a staged straight-arm plank or downward dog.
   *
   * Stage the entry near the pose with both palms and feet close to their
   * stations. The four contacts bear throughout. A plank uses the toe tips
   * and downward dog uses the soles. The fit keeps the entry shape close to
   * the named stations. It ends on a leaning base at `held` with no cuts.
   * The approach and hold are fixed scene seconds.
   *
   * @param context The staged pose, floor frames and fixed clock.
   * @returns The prepared floor hold and its four support windows.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for nonpositive
   *   approach or hold, `reach` if the stations cannot be reached together,
   *   or `base` if the fitted body is outside its support polygon.
   */
  export function floorHold(
    context: IAutoMovieMotionHumanActionContext<IFloorHold>,
  ): IAutoMovieMotionHumanPrepared {
    const { kind, approach, hold, palms, feet }: IFloorHold = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "settle" | "supported" | "held" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "settle",
          length: AutoMovieMotionHumanRefusal.Bound.above("approach", approach, 0, "s"),
          event: false,
          fixed: true,
        },
        {
          name: "supported",
          length: AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s"),
          fixed: true,
        },
        { name: "held", length: 0 },
      ],
    });
    const point: "toe" | "sole" = kind === "plank" ? "toe" : "sole";
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: [
          { effector: { type: "hand", side: "left", surface: "palm" }, target: palms.left },
          { effector: { type: "hand", side: "right", surface: "palm" }, target: palms.right },
          { effector: { type: "foot", side: "left", point }, target: feet.left },
          { effector: { type: "foot", side: "right", point }, target: feet.right },
        ],
        ends: "leaning",
      }),
      parts: [],
      decisive: "supported",
      interrupts: {},
    });
  }

  /**
   * Hold the body at arm's length from a bar with two fixed grip sites.
   *
   * Stage the entry close to the dead hang. Use distinct reachable sites on
   * the same bar. `supported` opens both grips and `held` marks the
   * end of the fixed hold. A cut at `held` retains both grips.
   *
   * @param context The staged dead hang, both grip sites and the fixed clock.
   * @returns The prepared static bar hang.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for nonpositive
   *   approach or hold or a site on the performer, and `reach` when both
   *   grips cannot be reached together.
   */
  export function deadHang(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanApparatus.hold({
      ...context,
      params: { ...context.params, apparatus: "bar" },
    });
  }

  /**
   * Settle into a hang from two still rings and retain both grips.
   *
   * Stage the performer close to the suspended pose, with each ring's
   * own grip site reachable overhead. `supported` opens both grips and
   * `held` marks the end of the hold. The approach and hold are fixed
   * seconds. A cut at `held` preserves the grips.
   *
   * @param context The staged performer, ring sites and fixed seconds.
   * @returns The prepared two-grip hang.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for nonpositive
   *   approach or hold or a site on the performer, and `reach` when both
   *   grips cannot be reached together.
   */
  export function hangRings(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanApparatus.hold({
      ...context,
      params: { ...context.params, apparatus: "rings" },
    });
  }
}

/** One provisional exercise pose and the cues of the movement into it. */
interface IStep {
  leave: string;
  arrive: string;
  seconds: number;
  key: IAutoMovieMotionHumanExerciseKey.IKey;
  hold?: number;
}

/** A repetition's authored step after its cues have been numbered. */
interface ITimedStep extends IStep {
  hold: number;
}

/** Entry pose and one ordered cycle of a standing workout. */
interface IRow {
  approach: number;
  count: number;
  first: IAutoMovieMotionHumanExerciseKey.IKey;
  steps: readonly IStep[];
  feet?: readonly AutoMovieHumanSide[];
  point?: "ball";
}

/** One footprint: lead or follow, lateral and forward shoulder-width shares. */
type IDanceStep = readonly [lead: boolean, lateral: number, forward: number];

/** A plant centre in the figure's axes and the foot's attitude in those axes. */
interface IDanceFoot {
  target: IAutoMovieMotionFrameTargetWorld;
  relativeRotation: IAutoMovieQuaternion;
}

const DANCE: Readonly<Record<AutoMovieMotionHumanWorkout.IDance["kind"], readonly IDanceStep[]>> = {
  stepTouch: [[true, -1, 0], [false, -1, 0], [false, 0, 0], [true, 0, 0]],
  boxStep: [[true, 0, 1], [false, 1, 1], [true, 1, 1], [false, 1, 0], [true, 0, 0], [false, 0, 0]],
};

const UPPER_BODY: readonly AutoMovieMotionHumanChannel[] = [
  "trunk",
  "leftArm",
  "rightArm",
];
const BOTH_FEET: readonly AutoMovieHumanSide[] = ["left", "right"];
const RELAX_CUT: readonly IAutoMovieMotionHumanInterruptRow[] = [
  { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"] },
];
const STANDING_CUTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: RELAX_CUT,
  walk: RELAX_CUT,
  workout: RELAX_CUT,
};

/** Bind the body's forward axes at one entry foot without changing its attitude. */
function danceFoot(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  heading: IAutoMovieQuaternion,
): IDanceFoot {
  const position: IAutoMovieRigidTransform["position"] =
    entryFoot(context, side, "ball").position;
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: { position, rotation: heading },
  };
  const relative: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareRelative(
    context,
    {
      in: target,
      target: {
        type: "world",
        transform: { position, rotation: context.entry.feet[side].rotation },
      },
    },
  )(0);
  return { target, relativeRotation: relative.rotation };
}

/** Take a support point from the displayed entry foot. */
function standingContact(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point?: "ball",
): IAutoMovieMotionHumanBase.ISupportContact<string> {
  return {
    effector: { type: "foot", side, ...(point === undefined ? {} : { point }) },
    target: {
      type: "world",
      transform: {
        position: entryFoot(context, side, point ?? "sole").position,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}

/** Read a named material point on the displayed entry foot. */
function entryFoot(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: "ball" | "sole",
): IAutoMovieRigidTransform {
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: `${point}${side === "left" ? "Left" : "Right"}` },
  })(0);
}

/** Name the angles shared by the two arms. */
function arms(
  upper: readonly [number, number, number],
  elbow: number,
): IAutoMovieMotionHumanJoints.Angles {
  return {
    leftUpperArm: upper,
    rightUpperArm: upper,
    leftLowerArm: [elbow, 0, 0],
    rightLowerArm: [elbow, 0, 0],
  };
}

/** Name the angles shared by the two bearing legs. */
function legs(
  hip: number,
  knee: number,
  ankle: number,
): IAutoMovieMotionHumanJoints.Angles {
  return {
    leftUpperLeg: [hip, 0, 0],
    rightUpperLeg: [hip, 0, 0],
    leftLowerLeg: [knee, 0, 0],
    rightLowerLeg: [knee, 0, 0],
    leftFoot: [ankle, 0, 0],
    rightFoot: [ankle, 0, 0],
  };
}

/** State an upright exercise key. */
function upright(
  joints: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return { yaw: 0, pitch: 0, roll: 0, lift: 0, joints };
}

/** State a pitched exercise key. */
function pitched(
  pitch: number,
  neck: number,
  joints: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return { yaw: 0, pitch, roll: 0, lift: 0, joints: { neck: [neck, 0, 0], ...joints } };
}

/** State the first beat and the two arrivals of a reciprocating row. */
function pair(
  approach: number,
  count: number,
  first: IAutoMovieMotionHumanExerciseKey.IKey,
  travel: IStep,
  back: Omit<IStep, "key">,
  feet?: readonly AutoMovieHumanSide[],
): IRow {
  return {
    approach,
    count,
    first,
    steps: [travel, { ...back, key: first }],
    ...(feet === undefined ? {} : { feet }),
  };
}

const REST: IAutoMovieMotionHumanExerciseKey.IKey = upright({});
const SQUAT_RACK: IAutoMovieMotionHumanJoints.Angles = arms([20, 60, 0], 140);
const FRONT_RACK: IAutoMovieMotionHumanJoints.Angles = arms([85, 5, 0], 145);
const GOBLET_RACK: IAutoMovieMotionHumanJoints.Angles = arms([35, 5, 0], 135);
const GOOD_MORNING_RACK: IAutoMovieMotionHumanJoints.Angles = arms([20, 80, 0], 140);
const ROCK_ARMS: IAutoMovieMotionHumanJoints.Angles = arms([20, 15, 0], 70);
const CHEST_STRETCH: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  chest: [-10, 0, 0],
  ...arms([-15, 90, 0], 3),
});
const CLOSED_HOLD: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  leftUpperArm: [60, 70, 0],
  leftLowerArm: [80, 0, 0],
  rightUpperArm: [70, 30, 0],
  rightLowerArm: [85, 0, 0],
});
const TRICEPS_STRETCH: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  leftUpperArm: [150, 0, 0],
  leftLowerArm: [100, 0, 0],
  rightUpperArm: [170, 0, 0],
  rightLowerArm: [140, 0, 0],
});
const ARABESQUE: IAutoMovieMotionHumanExerciseKey.IKey = pitched(15, 0, {
  ...arms([60, 70, 0], 10),
  leftUpperLeg: [15, 0, 17.5],
  rightUpperLeg: [-40, 0, 35],
  rightFoot: [-30, 0, 0],
});
const BLOCK_CHAMBER: IAutoMovieMotionHumanExerciseKey.IKey = upright({
  ...arms([-10, 5, 0], 90),
  rightUpperArm: [60, 0, 0],
  rightLowerArm: [140, 0, 0],
});
const BENT_ROW: IAutoMovieMotionHumanJoints.Angles = legs(72, 20, 8);
const CLEAN_START: IAutoMovieMotionHumanExerciseKey.IKey =
  pitched(65, 0, { ...legs(115, 75, 25), ...arms([65, 0, 0], 3) });

/** The standing rows' provisional clinical angles and cue seconds. */
const ROWS: Readonly<Record<AutoMovieMotionHumanWorkout.Standing, IRow>> = {
  arabesque: {
    approach: 1.5,
    count: 1,
    first: ARABESQUE,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: ARABESQUE, hold: 3 }],
    feet: ["left"],
  },
  armCircles: {
    approach: 0.3,
    count: 5,
    first: upright(arms([0, 5, 0], 3)),
    steps: [
      { leave: "lift", arrive: "front", seconds: 0.35, key: upright(arms([90, 5, 0], 3)) },
      { leave: "raise", arrive: "up", seconds: 0.35, key: upright(arms([175, 5, 0], 3)) },
      { leave: "open", arrive: "side", seconds: 0.35, key: upright(arms([0, 90, 0], 3)) },
      { leave: "lower", arrive: "down", seconds: 0.35, key: upright(arms([0, 5, 0], 3)) },
    ],
  },
  backSquat: pair(
    0.8, 5, upright(SQUAT_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(35, -10, { ...legs(120, 115, 30), ...SQUAT_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  bentOverRow: pair(
    0.8, 5, pitched(60, -10, { ...BENT_ROW, ...arms([60, 0, 0], 3) }),
    { leave: "row", arrive: "top", seconds: 0.9, key: pitched(60, -10, { ...BENT_ROW, ...arms([15, 10, 0], 110) }) },
    { leave: "lower", arrive: "hang", seconds: 1.2 }, BOTH_FEET,
  ),
  calfRaise: {
    ...pair(
      0, 8, REST,
      { leave: "raise", arrive: "top", seconds: 0.6, hold: 0.3, key: upright({
        leftFoot: [-30, 0, 0], rightFoot: [-30, 0, 0],
        leftToes: [30, 0, 0], rightToes: [30, 0, 0],
      }) },
      { leave: "recover", arrive: "stood", seconds: 0.8 }, BOTH_FEET,
    ),
    point: "ball",
  },
  chestTrap: {
    approach: 0,
    count: 1,
    first: REST,
    steps: [
      {
        leave: "open",
        arrive: "contact",
        seconds: 0.3,
        key: pitched(-12, 0, {
          ...legs(-12, 0, 0),
          ...arms([0, 50, 0], 30),
          chest: [-8, 0, 0],
        }),
        hold: 0.2,
      },
      { leave: "reset", arrive: "stood", seconds: 0.4, key: REST },
    ],
    feet: BOTH_FEET,
  },
  chestStretch: {
    approach: 1.5,
    count: 1,
    first: CHEST_STRETCH,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: CHEST_STRETCH, hold: 20 }],
  },
  closedHold: {
    approach: 1,
    count: 1,
    first: CLOSED_HOLD,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: CLOSED_HOLD, hold: 5 }],
  },
  curl: pair(
    0.8, 5, upright(arms([0, 5, 0], 5)),
    { leave: "curl", arrive: "top", seconds: 0.9, key: upright(arms([0, 5, 0], 140)) },
    { leave: "lower", arrive: "down", seconds: 1.2 },
  ),
  deadlift: pair(
    0, 5, REST,
    { leave: "lower", arrive: "bottom", seconds: 1.5, key: pitched(70, -25, { ...legs(120, 75, 25), ...arms([70, 5, 0], 3) }) },
    { leave: "reset", arrive: "stood", seconds: 1.2 }, BOTH_FEET,
  ),
  frontRaise: pair(
    0.8, 5, upright(arms([0, 3, 0], 5)),
    { leave: "raise", arrive: "top", seconds: 0.9, key: upright(arms([88, 3, 0], 5)) },
    { leave: "lower", arrive: "down", seconds: 1.2 },
  ),
  frontSquat: pair(
    0.8, 5, upright(FRONT_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(20, -10, { ...legs(105, 120, 35), ...FRONT_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  gobletSquat: pair(
    0.8, 5, upright(GOBLET_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(25, -10, { ...legs(112, 120, 33), ...GOBLET_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  goodMorning: pair(
    0.8, 5, upright(GOOD_MORNING_RACK),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(65, -10, { ...legs(75, 15, 5), ...GOOD_MORNING_RACK }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  header: {
    approach: 0,
    count: 1,
    first: REST,
    steps: [
      {
        leave: "load",
        arrive: "loaded",
        seconds: 0.3,
        key: pitched(-12, -10, { ...legs(-12, 0, 0), ...arms([0, 25, 0], 40) }),
      },
      {
        leave: "snap",
        arrive: "contact",
        seconds: 0.12,
        key: pitched(15, 15, { ...legs(15, 0, 0), ...arms([0, 25, 0], 40) }),
      },
      { leave: "reset", arrive: "stood", seconds: 0.3, key: REST },
    ],
    feet: BOTH_FEET,
  },
  kettlebellSwing: pair(
    0.8, 8, pitched(50, -20, { ...legs(70, 30, 10), ...arms([25, 0, 0], 3) }),
    { leave: "swing", arrive: "float", seconds: 0.4, key: pitched(-3, 0, { ...legs(-3, 0, 0), ...arms([87, 0, 0], 3) }) },
    { leave: "drop", arrive: "back", seconds: 0.5 }, BOTH_FEET,
  ),
  lateralRaise: pair(
    0.8, 5, upright(arms([0, 8, 0], 10)),
    { leave: "raise", arrive: "top", seconds: 0.9, key: upright(arms([0, 88, 0], 10)) },
    { leave: "lower", arrive: "down", seconds: 1.2 },
  ),
  legSwings: {
    approach: 0,
    count: 6,
    first: REST,
    steps: [
      { leave: "swing", arrive: "front", seconds: 0.4, key: upright({ rightUpperLeg: [60, 0, 0], rightLowerLeg: [5, 0, 0] }) },
      { leave: "swingBack", arrive: "behind", seconds: 0.5, key: pitched(5, 0, { leftUpperLeg: [5, 0, 0], rightUpperLeg: [-15, 0, 0], rightLowerLeg: [15, 0, 0] }) },
      { leave: "reset", arrive: "stood", seconds: 0.4, key: REST },
    ],
    feet: ["left"],
  },
  lowBlock: pair(
    0.4, 1, BLOCK_CHAMBER,
    { leave: "block", arrive: "blocked", seconds: 0.2, hold: 0.3, key: upright({
      ...arms([-10, 5, 0], 90),
      rightUpperArm: [30, 10, 0],
      rightLowerArm: [10, 0, 0],
    }) },
    { leave: "chamber", arrive: "chambered", seconds: 0.3 },
  ),
  overheadPress: pair(
    0.8, 5, upright(arms([70, 20, 0], 140)),
    { leave: "press", arrive: "lockout", seconds: 1, key: upright(arms([178, 0, 0], 3)) },
    { leave: "lower", arrive: "rack", seconds: 1 },
  ),
  powerClean: {
    approach: 1,
    count: 1,
    first: CLEAN_START,
    steps: [
      { leave: "pull", arrive: "extension", seconds: 0.45, key: pitched(-5, 0, {
        ...legs(-5, 0, -15), ...arms([0, 0, 0], 3),
      }) },
      { leave: "turnOver", arrive: "catch", seconds: 0.3, hold: 0.2, key: pitched(
        10, 0, { ...legs(47, 55, 18), ...FRONT_RACK },
      ) },
      { leave: "recover", arrive: "rack", seconds: 0.8, hold: 0.5, key: upright(FRONT_RACK) },
      { leave: "set", arrive: "start", seconds: 1, hold: 0.3, key: CLEAN_START },
    ],
    feet: BOTH_FEET,
  },
  risingBlock: pair(
    0.4, 1, BLOCK_CHAMBER,
    { leave: "block", arrive: "blocked", seconds: 0.2, hold: 0.3, key: upright({
      ...arms([-10, 5, 0], 90),
      rightUpperArm: [100, 30, 0],
      rightLowerArm: [100, 0, 0],
    }) },
    { leave: "chamber", arrive: "chambered", seconds: 0.3 },
  ),
  romanianDeadlift: pair(
    0.8, 5, upright(arms([0, 5, 0], 3)),
    { leave: "lower", arrive: "bottom", seconds: 1.8, key: pitched(60, -10, { ...legs(70, 15, 5), ...arms([60, 0, 0], 3) }) },
    { leave: "rise", arrive: "top", seconds: 1.2 }, BOTH_FEET,
  ),
  shrug: pair(
    0.8, 8, upright({ leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0] }),
    { leave: "shrug", arrive: "top", seconds: 0.6, key: upright({
      leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0],
      leftShoulder: [0, 20, 0], rightShoulder: [0, 20, 0],
    }) },
    { leave: "lower", arrive: "down", seconds: 0.8 },
  ),
  streetRock: pair(
    0.5, 4, upright({ ...legs(15, 25, 12), ...ROCK_ARMS, chest: [5, 0, 15], spine: [5, 0, 5], neck: [10, 0, 0] }),
    { leave: "rock", arrive: "up", seconds: 0.25, key: upright({
      ...legs(5, 8, 4), ...ROCK_ARMS, chest: [0, 0, -15], spine: [0, 0, -5], neck: [-5, 0, 0],
    }) },
    { leave: "drop", arrive: "down", seconds: 0.25 }, BOTH_FEET,
  ),
  thighTrap: {
    approach: 0,
    count: 1,
    first: REST,
    steps: [
      {
        leave: "lift",
        arrive: "contact",
        seconds: 0.3,
        key: upright({
          ...arms([0, 30, 0], 12),
          rightUpperLeg: [70, 0, 0],
          rightLowerLeg: [80, 0, 0],
        }),
        hold: 0.2,
      },
      { leave: "reset", arrive: "stood", seconds: 0.4, key: REST },
    ],
    feet: ["left"],
  },
  tricepsExtension: pair(
    0.8, 5, upright(arms([172, 0, 0], 135)),
    { leave: "extend", arrive: "lockout", seconds: 0.9, key: upright(arms([172, 0, 0], 5)) },
    { leave: "lower", arrive: "bottom", seconds: 1.2 },
  ),
  tricepsStretch: {
    approach: 1.5,
    count: 1,
    first: TRICEPS_STRETCH,
    steps: [{ leave: "reach", arrive: "reachEnd", seconds: 0, key: TRICEPS_STRETCH, hold: 20 }],
  },
};
