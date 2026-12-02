import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareDryKneeSupport } from "../../floor/internal/prepareDryKneeSupport";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { kneelContacts } from "./kneelContacts";
import { kneelHands } from "./kneelHands";
import { kneelKeys } from "./kneelKeys";
import { kneelPhaseTable, prepareKneelPhaseTable } from "./kneelPhaseTable";
import { kneelWrite, prepareKneelWrite } from "./kneelWrite";
import { prepareKneelBalance } from "./prepareKneelBalance";
import { prepareKneelClock } from "./prepareKneelClock";
import { prepareKneelPhases } from "./prepareKneelPhases";
import { motionClockSequence } from "../../compose/internal/motionClockSequence";
import { prepareStand } from "../../compose/locomotion/prepareStand";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";

/*
 * Kneeling from standing: on one knee (half kneel), on both knees upright, or
 * sitting back on the heels, held, then rising the way it went down.
 *
 * The goals are floor points, solved by kneelKeys. The kneeling leg
 * steps back onto its tucked toes while the hips travel along the heading from
 * where they stand to where the step key puts them as the foot travels, so they
 * trail the foot and arrive after it lands; with the balance option
 * (`IAutoMovieMotionHumanBalance`) they run instead a trajectory that keeps the
 * extrapolated centre of mass between the feet (the extrapolated-centre trajectory;
 * Hof, Gazendam and Sinke 2005), going to the middle between the two feet.
 * Through the step the hips ride as high as the less extended leg reaches its
 * foot, the reach going from the standing leg's to `REACH` of its length, a
 * reverse lunge, and the pelvis tips forward by what keeps the leg behind
 * inside the hip's extension range (`kneelKeys.lean`). Then the hips lower
 * until the knee touches the floor straight under its hip joint with the thigh
 * upright, the shin lying back along the floor to the foot. For both knees the
 * front leg then swings back and its knee lands beside the first, and for
 * sitting back the hips turn about the knees toward the heels until the knees
 * flex `kneelKeys.SIT` degrees. Pollard, Porter and Redfern (2011, J Appl
 * Biomech 27:233) give the four kneeling postures. The hands rest on the thighs
 * as the body settles; on one knee only the raised leg's hand does, since the
 * kneeling thigh stands upright with its knee on the floor, and the other arm
 * hangs. When both knees bear, the hands come onto the thighs near the hips
 * after the second knee has landed and the pelvis has settled.
 *
 * Each phase moves on minimum-jerk progress; its length is provisional, scaled
 * by the square root of the hip height (Alexander 1984) and by the manner's
 * tempo. The root is lowered wherever a planted leg could not reach its foot.
 * Each foot plants while it keeps its floor point, and each knee on the floor
 * bears there (a `bear` window on its lower leg, at the knee) from the key it
 * comes down in until it leaves, both on the floor the feet stand on. Events:
 * `stepBack` at the start, `kneeContact`, `secondKnee` for both knees,
 * `seatOnHeels` for sitting back, `settled`, and when it rises `kneeOff` and
 * `stood`.
 */
export namespace kneel {
  /*
   * The pelvis travels over the supporting legs during the requested interval.
   */
  export const balance: IAutoMovieMotionHumanBalance = { by: "hips" };

  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "kneel";

  /*
   * Cancel table: the body stands, crouches or handles a low thing once it has
   * settled.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "settled", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    crouch: [
      {
        window: { start: "settled", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    pickUp: [
      {
        window: { start: "settled", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    putDown: [
      {
        window: { start: "settled", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * How far of its full length the stepping leg extends to reach its foot
   * behind (provisional).
   */
  export const REACH: number = 0.98;

  /*
   * Seconds of each phase for the reference hip height
   * (`walkRoot.REFERENCE_HIP`), scaled to a body by the square root of its own
   * hip height (dynamic similarity); the phases themselves have no located
   * measurement.
   */
  export const PHASES: Readonly<Record<PHASESEntryItem, number>> = {
    step: 0.7,
    lower: 1.0,
    second: 0.9,
    sit: 0.8,
  };

  /*
   * The swinging ankle's greatest rise over its straight path, as a share of
   * the shank (provisional).
   */
  export const CLEARANCE: number = 0.15;

  /*
   * Plan a kneel.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const kind: IAutoMovieMotionHumanKneel.Kind = context.params.kind ?? "one";
    const k: AutoMovieHumanSide = context.params.knee ?? "right";
    const hold: number = context.params.hold ?? 1.5;
    const rise: boolean = context.params.rise ?? true;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      context.params.manner,
    );
    const standAtDuration: ReturnType<typeof prepareStand> = prepareStand(
      { ...context, params: {} },
      k,
    );
    const standing: IAutoMovieMotionHumanPosture =
      standAtDuration(1).posture(0);
    const yaw: number = standing.yaw;
    const solved: kneelKeys.IKeys = kneelKeys.solve(
      body,
      standing,
      kind,
      k,
      context.params.at === undefined
        ? undefined
        : context.prepareAim(context.params.at)(0).point,
    );
    const keys: kneelKeys.IKey[] = solved.keys;
    const length: number = m.thigh + m.shank;
    const kneeling: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(keys[2]!.root, standing.root),
      solved.forward,
    );
    const aside: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      { ...keys[2]!.root, y: standing.root.y },
      AutoMovieEngineVector3.add(
        standing.root,
        AutoMovieEngineVector3.scale(solved.forward, kneeling),
      ),
    );

    // Phases: down through the keys, a hold, and back up when rising.
    const marks: string[] =
      kind === "one"
        ? ["kneeContact"]
        : kind === "both"
          ? ["secondKnee"]
          : ["seatOnHeels"];
    const phases: kneelPhaseTable.IPhase[] = prepareKneelPhaseTable(
      m,
      keys.length,
      kind,
      marks,
    )(hold, rise);
    const display: IAutoMovieMotionClock = motionMannerTime(
      motionClockSequence(
        phases.map(
          (p: kneelPhaseTable.IPhase): IPlanDisplayResult => ({
            name: p.name,
            duration: p.duration,
          }),
        ),
      ),
      modifiers,
      { holds: ["settled"] },
    );
    const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
      context.params,
      kneel,
      context.offset,
      { end: display.end, events: display.events() },
      context.time,
    );
    if (window !== null && window.by !== "hips")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "balance.by",
        value: window.by,
        reason: "kneeling moves the hips along the supporting legs",
        fix: "give hips for balance.by",
      });
    const settled: number = display.time("settled");
    const next: kneelPhaseTable.IPhase | undefined =
      phases[
        phases.findIndex(
          (phase: kneelPhaseTable.IPhase): boolean => phase.name === "settled",
        ) + 1
      ];
    const release: number =
      next === undefined ? display.end : display.time(next.name);
    const stationary: number = release - settled;
    const duration: number = display.end - stationary;
    function movingSecond(t: number): number {
      return Math.min(settled, t) + Math.max(0, t - release);
    }
    // Lay the changing body and arms only on the travel clock. The settled
    // interval has one geometry regardless of its duration after mannering.
    const clock: IAutoMovieMotionClock =
      stationary === 0
        ? display
        : motionClock(
            duration,
            phases.map(
              (
                phase: kneelPhaseTable.IPhase,
              ): IAutoMovieMotionClockInstant => ({
                name: phase.name,
                time: movingSecond(display.time(phase.name)),
              }),
            ),
          );
    const at: ReturnType<typeof prepareKneelClock<kneelPhaseTable.IPhase>> =
      prepareKneelClock(clock, phases);

    // A foot between two keys: pivoting on its toes' joint when that stays,
    // swinging on an arc when it moves.
    const geometry: ReturnType<typeof prepareKneelPhases> = prepareKneelPhases(
      body,
      keys,
      phases,
      CLEARANCE * m.shank,
      solved.pivot,
      kind === "sitBack",
    );

    // The body at a second. While it stands on its feet (the step and the
    // lowering, and their way back) the hips run a trajectory along the heading
    // and ride as high as the less extended leg reaches its foot, down to the
    // kneeling height as the knee comes to the floor. `along` asks the hips'
    // place for the trajectory's solve.
    type Trajectory = kneelWrite.Trajectory;
    const windowWeight: ReturnType<typeof HumanPhysics.prepareWeightAt> =
      HumanPhysics.prepareWeightAt(window);
    function weightAt(t: number): number {
      return windowWeight(t > settled ? t + stationary : t);
    }
    // The body writer, made again as the landed heights and the hips'
    // trajectories become known.
    const writeFor: ReturnType<typeof prepareKneelWrite> = prepareKneelWrite({
      body,
      standing,
      yaw,
      keys,
      phases,
      solved,
      kneeling,
      aside,
      length,
      geometry,
      at,
      weightAt,
      REACH,
      EASE,
    });
    // The trajectories. Without the balance option the hips travel the step's own
    // key line, from where they stand to where the step key puts them, on
    // that share (`IAutoMovieMotionHumanBalance`: no centre of mass is read).
    // With it, the extrapolated centre of mass goes from where it stands to
    // the middle between the feet (`AutoMovieMotionHumanTrajectory`); the
    // landing height is read from the step's own trajectory first.
    const landing: number = clock.time(phases[1]!.name);
    const off: kneelPhaseTable.IPhase | undefined = phases.find(
      (p: kneelPhaseTable.IPhase): boolean => p.from === 2 && p.to === 1,
    );
    const stepped: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(keys[1]!.root, standing.root),
      solved.forward,
    );
    // The step key's place from the moment the foot lands; the way down
    // to the knee and back up to standing blend from it (`write`).
    function keyed(t: number): number {
      const { phase, u }: ReturnType<typeof at> = at(t);
      return stepped * (phase.from === 0 && phase.to === 1 ? u : 1);
    }
    // The landing's height on the step's own trajectory is read from a body
    // that knows neither heights nor trajectories.
    const landedKey: number = writeFor(
      { key: undefined, balanced: undefined },
      [],
    )(standing, landing, keyed(landing)).root.y;
    // The hips ride the step's own key line down and, rising, up.
    const stepTrajectories: (Trajectory | undefined)[] = [
      keyed,
      off === undefined ? undefined : keyed,
    ];
    const stepWrite: kneelWrite.Write = writeFor(
      { key: landedKey, balanced: undefined },
      stepTrajectories,
    );
    const downEnd: number = display.time(phases[2]!.name);
    const upStart: number = off === undefined ? Infinity : display.time(off.name);
    // The balance option bends them toward the balance trajectory by its
    // weight, and reads the landing's height on that trajectory too.
    function balancing(
      window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
    ): kneelWrite.Write {
      // The fixed centre and the soles' middle, once for both writers.
      const balance: ReturnType<typeof prepareKneelBalance> =
        prepareKneelBalance({
          body,
          standing,
          forward: solved.forward,
          feet: keys[1]!.feet,
          yaw,
          at,
        });
      const landedBalance: number | undefined =
        window.end > landing
          ? stepWrite(
              standing,
              landing,
              balance(stepWrite)(0, landing, 0, landing)(landing),
            ).root.y
          : undefined;
      const landed: kneelWrite.ILanding = {
        key: landedKey,
        balanced: landedBalance,
      };
      const trajectory: ReturnType<ReturnType<typeof prepareKneelBalance>> =
        balance(writeFor(landed, stepTrajectories));
      const blend =
        (keyed: Trajectory, balanced: Trajectory): Trajectory =>
        (t: number): number => {
          const key: number = keyed(t);
          const weight: number = weightAt(t);
          return weight === 0 ? key : key + weight * (balanced(t) - key);
        };
      return writeFor(landed, [
        window.start < downEnd
          ? blend(
              keyed,
              trajectory(
                0,
                clock.time(phases[2]!.name),
                0,
                movingSecond(window.end),
              ),
            )
          : keyed,
        off !== undefined && window.end > upStart
          ? blend(
              keyed,
              trajectory(
                clock.time(off.name),
                duration,
                kneeling,
                movingSecond(window.end),
              ),
            )
          : off === undefined
            ? undefined
            : keyed,
      ]);
    }
    const write: kneelWrite.Write =
      window !== null && (window.start < downEnd || window.end > upStart)
        ? balancing(window)
        : stepWrite;
    const kneelBody: IAutoMovieMotionHumanPrimitive = {
      channels: ["root", "trunk", "leftLeg", "rightLeg"],
      reads: ["root", "trunk", "leftLeg", "rightLeg"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
        _before?: IAutoMovieMotionHumanPrimitive.Reader,
      ): IAutoMovieMotionHumanPosture => write(posture, t, undefined),
    };

    const { hand, open }: kneelHands.IHands = kneelHands({
      context,
      body,
      clock,
      phases,
      next,
      duration,
    });
    const contacts: IAutoMovieMotionHumanContactWindow[] = kneelContacts(
      context,
      keys,
      phases,
      display,
      k,
    );
    const base: IAutoMovieMotionHumanActionPlan = standAtDuration(duration);
    // A kneel that rises leaves the body standing; one that stays down
    // leaves it kneeling (a base transition declares the base it
    // ends in).
    const trajectory: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: { ...base, contacts },
      clock,
      contact: marks[0]!,
      // On both knees each hand rests on its thigh. On one knee the kneeling
      // thigh stands nearly upright, its place above the knee down by the
      // floor, so only the raised leg's hand rests on its thigh and the other
      // arm hangs.
      primitives: [
        kneelBody,
        ...(kind === "one"
          ? [
              hand(k === "left" ? "right" : "left"),
              open(k === "left" ? "right" : "left"),
            ]
          : [hand("left"), hand("right"), open("left"), open("right")]),
      ],
    });
    const physics = HumanPhysics.declared(context.params, window);
    const events = display.events();
    function withHold(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
      const { prepare, preparePosture, ...plan } = source;
      const held: IAutoMovieMotionHumanPosture = source.posture(settled);
      function retime(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
        return (t, projection, evaluation) =>
          settled <= t && t < release
            ? held
            : read(movingSecond(t), projection, evaluation);
      }
      return prepareDryKneeSupport(context, {
        ...plan,
        ...physics,
        end: display.end,
        events,
        posture: retime(source.posture),
        ...(preparePosture === undefined
          ? {}
          : { preparePosture: (channels) => retime(preparePosture(channels)) }),
        ...(prepare === undefined ? {} : { prepare: () => withHold(prepare()) }),
        base: { kind: rise ? "standing" : "kneeling" },
        yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
      });
    }
    return withHold(context.settled === true ? (trajectory.prepare?.() ?? trajectory) : trajectory);
  }

  /*
   * Seconds over which a lifted foot's toe-down turn eases in from and out to
   * its plants (provisional, as the medium walk's).
   */
  const EASE: number = 0.1;
}

/*
 * The record of `IPlanDisplayResult`'s site.
 */
type IPlanDisplayResult = { name: string; duration: number };

/*
 * The alternatives of `PHASESEntryItem`'s site.
 */
type PHASESEntryItem = "step" | "lower" | "second" | "sit";
