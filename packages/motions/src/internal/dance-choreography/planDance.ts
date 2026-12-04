import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionManner,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanLean,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { DANCE_BPM } from "./DANCE_BPM";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareDanceBeats } from "./prepareDanceBeats";
import { motionClock } from "../phase-clock/motionClock";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareWaltzBox } from "./prepareWaltzBox";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { DANCE_BOUNCE } from "./DANCE_BOUNCE";
import { prepareDanceGrooveEnvelope } from "./prepareDanceGrooveEnvelope";
import { prepareDanceBeatProgress } from "./prepareDanceBeatProgress";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareDanceSteps } from "./prepareDanceSteps";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../../compose/internal/prepareLiveHumanLegGoal";
import { humanTrunkPoseSway } from "../../compose/internal/humanTrunkPoseSway";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import type { IDanceAsynchronyWarp } from "./IDanceAsynchronyWarp";
import { danceAsynchrony } from "./danceAsynchrony";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";

/**
 * Plan a bounce, sway, step-touch or box step on an authored beat grid.
 *
 * The default grid is eight beats at 120 BPM with a one-beat lead and a
 * one-beat exit. `beat1` onward and `relax` stay on the score. Seeded
 * anticipation moves the step and its contact windows relative to the score.
 * A waltz uses a box step and defaults to exact cue timing.
 *
 * @param context The dancer, figure and optional cue track.
 * @returns The plan with its score events and performed foot contacts.
 * @throws {AutoMovieMotionHumanRefusal} For inadmissible beat timing or a
 *   waltz requested with a figure other than the box step.
 */
export function planDance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDance.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanDance.IParams = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    body.measure;
  const bpm: number = p.bpm ?? DANCE_BPM;
  const beats: number = p.count ?? 8;
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  // Use the lock's mode, or follow the cues exactly by default for a waltz.
  const clocked: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
    context,
    bpm,
    beats,
    p.lock,
    p.waltz !== undefined,
  );
  const period: number = clocked.period;
  const lead: number = clocked.lead;
  const beatAt: (k: number) => number = clocked.at;
  const instants: IAutoMovieMotionClockInstant[] = [];
  for (let k: number = 1; k <= beats; k++)
    instants.push({ name: `beat${k}`, time: beatAt(k) });
  const duration: number = beatAt(beats) + period;
  const clock: IAutoMovieMotionClock = motionClock(duration, [
    ...instants,
    { name: "relax", time: beatAt(beats) },
  ]);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  if (p.waltz !== undefined && p.kind !== "boxStep")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "waltz",
      value: p.kind,
      reason: "waltz timing describes the box step",
      fix: "use the boxStep dance kind",
    });
  const waltz: ReturnType<typeof prepareWaltzBox> | undefined =
    p.waltz === undefined
      ? undefined
      : prepareWaltzBox(
          p.waltz,
          entry.root,
          m.stature,
          period,
          lead,
          beatAt(beats),
          duration,
        );
  const stance: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = {
    left: {
      ankle: context.entry.feet.left.ankle,
      rotation: context.entry.feet.left.rotation,
    },
    right: {
      ankle: context.entry.feet.right.ankle,
      rotation: context.entry.feet.right.rotation,
    },
  };
  function root(
    offset: (t: number) => IAutoMovieVector3,
  ): IAutoMovieMotionHumanPrimitive {
    return {
      channels: ["root"],
      reads: ["root"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, offset(t)),
      }),
    };
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  let contacts: IAutoMovieMotionHumanContactWindow[] =
    humanBasePlants();

  switch (p.kind) {
    case "bounce": {
      const depth: number = DANCE_BOUNCE * m.stature * modifiers.extent;
      // Rises by the first beat and falls after the last, as before.
      const settle: (t: number) => number = prepareDanceGrooveEnvelope(
        clocked,
        duration,
      );
      const phase: (t: number) => number =
        prepareDanceBeatProgress(clocked);
      primitives.push(
        root(
          (t: number): IAutoMovieVector3 => ({
            x: 0,
            y:
              -depth *
              settle(t) *
              (0.5 + 0.5 * Math.cos(2 * Math.PI * phase(t))),
            z: 0,
          }),
        ),
      );
      break;
    }
    case "sway": {
      const floor: IAutoMovieMotionHumanFrame.IFloor =
        AutoMovieMotionHumanFrame.floor(entry.root, entry.yaw);
      const leftward: IAutoMovieVector3 = floor.direction({
        x: 1,
        y: 0,
        z: 0,
      });
      const half: number =
        (AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            stance.left.ankle,
            stance.right.ankle,
          ),
        ) /
          2) *
        modifiers.extent;
      const first: number = (p.side ?? "right") === "right" ? -1 : 1;
      const phase: (t: number) => number =
        prepareDanceBeatProgress(clocked);
      // The hips' height over the ankles while standing: each hip joint
      // stands over its ankle, so a sideways travel at this height would
      // stretch both legs past their standing length.
      const height: number =
        m.hipHeight +
        entry.root.y -
        (stance.left.ankle.y + stance.right.ankle.y) / 2;
      const finish: number = beatAt(beats);
      const parity: number = Math.cos(Math.PI * (beats - 1));
      function ease(u: number): number {
        return u * u * (3 - 2 * u);
      }
      function side(t: number): number {
        return t <= lead
          ? lead > 0
            ? ease(t / lead)
            : 1
          : t >= finish
            ? parity * (1 - ease(Math.min(1, (t - finish) / period)))
            : Math.cos(Math.PI * phase(t));
      }
      primitives.push(
        root((t: number): IAutoMovieVector3 => {
          const x: number = first * half * side(t);
          return AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(leftward, x),
            {
              x: 0,
              y: Math.sqrt(height * height - x * x) - height,
              z: 0,
            },
          );
        }),
      );
      break;
    }
    case "stepTouch":
    case "boxStep": {
      const floor: IAutoMovieMotionHumanFrame.IFloor =
        AutoMovieMotionHumanFrame.floor(entry.root, entry.yaw);
      const leftward: IAutoMovieVector3 = floor.direction({
        x: 1,
        y: 0,
        z: 0,
      });
      const forward: IAutoMovieVector3 = floor.forward;
      const { paths, trajectories }: ReturnType<typeof prepareDanceSteps> =
        prepareDanceSteps({
          kind: p.kind,
          side: p.side,
          reverse: p.waltz?.reverse === true,
          beats,
          beatAt,
          period,
          distance: 2 * m.shoulderHalfWidth * modifiers.extent,
          clearance: 0.04 * m.stature,
          stance,
          leftward,
          forward,
          rotate: waltz?.rotate,
        });
      // The hips follow the feet's mean and sink until each leg reaches
      // its foot, the travelling one too: feet a shoulder width further
      // apart lie beyond the legs' standing length, and hips that waited
      // for the footfall to sink would drop at it and leave the arriving
      // foot short of its place until then.
      const goalOf: Record<
        AutoMovieHumanSide,
        ReturnType<typeof prepareHumanLegGoal>
      > = {
        left: prepareHumanLegGoal(body, "left"),
        right: prepareHumanLegGoal(body, "right"),
      };
      // The stance's middle, which the waltz's travel is read from.
      const stanceMiddle: IAutoMovieVector3 | undefined =
        waltz === undefined
          ? undefined
          : AutoMovieEngineVector3.prepareLerp(
              stance.left.ankle,
              stance.right.ankle,
            )(0.5);
      const sway: IAutoMovieMotionHumanPrimitive = humanTrunkPoseSway({
        body,
        start: 0,
        end: duration,
        angles: (): IAutoMovieMotionHumanLean.IAngles => ({
          pitch: 0,
          roll: 0,
        }),
        shift: (t: number): IAutoMovieVector3 => {
          if (stanceMiddle !== undefined) {
            const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.prepareLerp(
                trajectories.left.placed(t).ankle,
                trajectories.right.placed(t).ankle,
              )(0.5),
              stanceMiddle,
            );
            return {
              x: AutoMovieEngineVector3.dot(moved, leftward),
              y: 0,
              z: AutoMovieEngineVector3.dot(moved, forward),
            };
          }
          const left: ReturnType<typeof trajectories.left.along> =
            trajectories.left.along(t);
          const right: ReturnType<typeof trajectories.right.along> =
            trajectories.right.along(t);
          return {
            x: (left.x + right.x) / 2,
            y: 0,
            z: (left.z + right.z) / 2,
          };
        },
        legs: (t: number) => ({
          leftLeg: goalOf.left(entry, trajectories.left.placed(t), true),
          rightLeg: goalOf.right(entry, trajectories.right.placed(t), true),
        }),
      });
      const lower: ReturnType<typeof AutoMovieMotionHumanPose.prepareLower> =
        AutoMovieMotionHumanPose.prepareLower(context);
      primitives.push(
        waltz === undefined
          ? sway
          : {
              ...sway,
              write: (
                posture,
                t,
                before,
                projection,
              ): IAutoMovieMotionHumanPosture => {
                const moved: IAutoMovieMotionHumanPosture = sway.write(
                  posture,
                  t,
                  before,
                  projection,
                );
                const turned: IAutoMovieMotionHumanPosture = {
                  ...moved,
                  yaw: moved.yaw + waltz.yaw(t),
                  root: { ...moved.root, y: moved.root.y - waltz.depth(t) },
                };
                const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
                  ...turned.limbs,
                  leftLeg: goalOf.left(
                    turned,
                    trajectories.left.placed(t),
                    true,
                  ),
                  rightLeg: goalOf.right(
                    turned,
                    trajectories.right.placed(t),
                    true,
                  ),
                };
                return {
                  ...turned,
                  root: lower({ ...turned, limbs }).root,
                };
              },
            },
      );
      for (const foot of ["left", "right"] as const)
        primitives.push(
          placeHumanLeg({
            body,
            side: foot,
            start: 0,
            end: duration,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement =>
              trajectories[foot].placed(t),
            planted: (t: number): boolean => trajectories[foot].planted(t),
          }),
        );

      // Each foot bears between its travels, the half beat before each of
      // its footfalls.
      contacts = [];
      for (const foot of ["left", "right"] as const) {
        let start: number = 0;
        for (const fall of [
          ...paths[foot],
          { beat: duration + period / 2 },
        ]) {
          const lifts: number = Math.max(start, fall.beat - period / 2);
          if (lifts > start)
            contacts.push({
              part: `${foot}Foot`,
              kind: "plant",
              start: start / duration,
              end: Math.min(duration, lifts) / duration,
              support: { kind: "ground" },
            });
          start = fall.beat;
        }
      }
      break;
    }
  }
  // The dancer meets each beat a seeded asynchrony early: every writer
  // reads the score's second the movement performs, and every contact
  // window opens and closes where the movement does, so a partner that
  // holds this dancer reads the performed movement. The beats stay the
  // score's.
  const warp: IDanceAsynchronyWarp = danceAsynchrony(
    context,
    clocked,
    duration,
  );
  return composeMotionHumanAction({
    base: humanBaseStill(
      duration,
      entry,
      contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          start: warp.performed(window.start * duration) / duration,
          end: warp.performed(window.end * duration) / duration,
        }),
      ),
    ),
    clock,
    primitives: primitives.map(
      (
        primitive: IAutoMovieMotionHumanPrimitive,
      ): IAutoMovieMotionHumanPrimitive => ({
        ...primitive,
        write: (posture, t, ...rest): IAutoMovieMotionHumanPosture =>
          primitive.write(posture, warp.score(t), ...rest),
      }),
    ),
  });
}
