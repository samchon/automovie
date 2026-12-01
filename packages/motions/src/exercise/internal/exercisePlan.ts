import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { humanLegPhraseBetween } from "../../compose/internal/humanLegPhraseBetween";
import { humanPlacedGrid } from "../../compose/internal/humanPlacedGrid";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { exercise } from "./exercise";
import { exerciseLunge } from "./exerciseLunge";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanTrunkPoseCrouch } from "../../compose/internal/humanTrunkPoseCrouch";
import { motionClockRepeat } from "../../compose/internal/motionClockRepeat";
import { motionClockSequence } from "../../compose/internal/motionClockSequence";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * Plan an exercise.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the count is not a positive whole number or a
 * tempo span is negative.
 */
export function exercisePlan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanExercise.IParams = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] = body.measure;
  const reps: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    p.count ?? 3,
  );
  const tempo: IAutoMovieMotionHumanExercise.ITempo = p.tempo ?? {
    eccentricSeconds: 2,
    bottomPauseSeconds: 0,
    concentricSeconds: 1,
  };
  const eccentricSeconds: number = AutoMovieMotionHumanRefusal.Bound.least(
    "tempo",
    tempo.eccentricSeconds,
    0,
    "s",
  );
  const bottomPauseSeconds: number = AutoMovieMotionHumanRefusal.Bound.least(
    "tempo",
    tempo.bottomPauseSeconds,
    0,
    "s",
  );
  const concentricSeconds: number = AutoMovieMotionHumanRefusal.Bound.least(
    "tempo",
    tempo.concentricSeconds,
    0,
    "s",
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const top: number = 0.3;
  const timed: IAutoMovieMotionClock = motionClockSequence([
    ...motionClockRepeat(
      [
        { name: "eccentricStart", seconds: eccentricSeconds },
        { name: "bottom", seconds: bottomPauseSeconds },
        { name: "concentricStart", seconds: concentricSeconds },
        { name: "top", seconds: top },
      ],
      reps,
    ),
  ]);
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClock(timed.duration, [
      ...timed.instants,
      { name: "relax", seconds: timed.duration },
    ]),
    modifiers,
    { holds: [] },
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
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
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  };
  const forward: IAutoMovieVector3 = humanFramePoint(frame, {
    x: 0,
    y: 0,
    z: 1,
  });
  const left: IAutoMovieVector3 = humanFramePoint(frame, {
    x: 1,
    y: 0,
    z: 0,
  });
  const lead: AutoMovieHumanSide = p.side ?? "right";
  const trail: AutoMovieHumanSide = lead === "right" ? "left" : "right";
  // The ratio of the way into repetition i's low (or open) position.
  const envelopes: ((t: number) => number)[] = Array.from(
    { length: reps },
    (_: unknown, index: number): ((t: number) => number) =>
      prepareMotionClockEnvelope(
        clock,
        [`eccentricStart${index + 1}`, `bottom${index + 1}`],
        [`concentricStart${index + 1}`, `top${index + 1}`],
      ),
  );
  function any(t: number): number {
    let w: number = 0;
    for (const envelope of envelopes) w = Math.max(w, envelope(t));
    return w;
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];

  // A foot's plant windows between the spans it travels in, as ratios of
  // the duration: it bears from the start, between its moves and to the
  // end, a window of no length left out.
  function ratioOf(instant: string): number {
    return clock.at(instant) / clock.duration;
  }
  function plant(
    part: PlanPlantPart,
    moves: readonly (readonly [number, number])[],
  ): IAutoMovieMotionHumanContactWindow[] {
    const windows: IAutoMovieMotionHumanContactWindow[] = [];
    let from: number = 0;
    for (const [start, end] of [...moves, [1, 1] as const]) {
      if (start > from)
        windows.push({
          part,
          kind: "plant",
          from,
          to: start,
          support: { kind: "ground" },
        });
      from = Math.max(from, end);
    }
    return windows;
  }
  function shifted(
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    by: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: AutoMovieEngineVector3.add(placement.ankle, by),
      rotation: placement.rotation,
    };
  }
  function root(
    offset: (t: number) => IAutoMovieVector3,
  ): IAutoMovieMotionHumanPrimitive {
    return {
      channels: ["root"],
      reads: ["root"],
      from: 0,
      to: clock.duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, offset(t)),
      }),
    };
  }

  const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.fromClock(
    p,
    p.kind === "squat" ? { balance: { by: "hips" } } : {},
    context.start,
    clock,
    context.instant,
  );
  if (window !== null && p.kind !== "squat")
    HumanPhysics.unsupported(
      window.by,
      "only the squat exercise has a planted hip counterbalance",
    );
  switch (p.kind) {
    case "squat": {
      const depth: IAutoMovieMotionHumanExercise.Depth = p.depth ?? "parallel";
      const hips: ReturnType<typeof hipJoints> = hipJoints(
        body,
        entry.root,
        humanPostureHeading(entry),
        entry.joints.hips,
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(hips.left, hips.right),
          AutoMovieEngineVector3.add(stance.left.ankle, stance.right.ankle),
        ),
        0.5,
      );
      const bottom: ReturnType<typeof exercise.bottom> = exercise.bottom(
        m,
        depth,
        modifiers.extent,
      );
      // Carry the real entry stance at zero intensity. At full intensity the
      // two leg angles determine both components of the hip displacement.
      const remaining: number = Math.max(0, 1 - modifiers.extent);
      const drop: number = Math.max(
        0,
        offset.y - bottom.height - (offset.y - m.shank - m.thigh) * remaining,
      );
      const back: number =
        (1 - remaining) * AutoMovieEngineVector3.dot(offset, forward) -
        bottom.forward;
      for (let i: number = 1; i <= reps; i++)
        primitives.push(
          humanTrunkPoseCrouch(
            {
              body,
              standing: entry,
              clock,
              rise: [`eccentricStart${i}`, `bottom${i}`],
              fall: [`concentricStart${i}`, `top${i}`],
              depth: drop,
              back,
              pitch: exercise.PITCH[depth] * modifiers.extent,
            },
            window,
          ),
        );
      contacts.push(...AutoMovieMotionHumanBase.plants());
      break;
    }
    case "lunge": {
      const lunge: ReturnType<typeof exerciseLunge.plan> = exerciseLunge.plan({
        body,
        entry,
        stance,
        forward,
        lead,
        any,
        extent: modifiers.extent,
        duration: clock.duration,
      });
      primitives.push(...lunge.primitives);
      contacts.push(...lunge.contacts);
      break;
    }
    case "highKnees": {
      function raised(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanFoot.IPlacement {
        const hip: IAutoMovieVector3 = humanFramePoint(
          { origin: entry.root, yaw: entry.yaw },
          body.rest[
            side === "left"
              ? AutoMovieEngineBoneIndex.leftUpperLeg
              : AutoMovieEngineBoneIndex.rightUpperLeg
          ]!,
        );
        return {
          ankle: AutoMovieEngineVector3.add(
            { x: hip.x, y: hip.y - m.shank, z: hip.z },
            AutoMovieEngineVector3.scale(forward, m.thigh * modifiers.extent),
          ),
          rotation: stance[side].rotation,
        };
      }
      function sideOf(i: number): AutoMovieHumanSide {
        return i % 2 === 1 ? lead : trail;
      }
      function prepareLifted(side: AutoMovieHumanSide): (t: number) => number {
        const own: ((t: number) => number)[] = envelopes.filter(
          (_: (t: number) => number, index: number): boolean =>
            sideOf(index + 1) === side,
        );
        return (t: number): number => {
          let w: number = 0;
          for (const envelope of own) w = Math.max(w, envelope(t));
          return w;
        };
      }
      const lifted: Record<AutoMovieHumanSide, (t: number) => number> = {
        left: prepareLifted("left"),
        right: prepareLifted("right"),
      };
      const half: number =
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            stance.left.ankle,
            stance.right.ankle,
          ),
        ) / 2;
      primitives.push(
        root(
          (t: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.scale(
              left,
              half * (lifted.right(t) - lifted.left(t)),
            ),
        ),
      );
      for (const side of ["left", "right"] as const) {
        const knee: IAutoMovieMotionHumanFoot.IPlacement = raised(side);
        primitives.push(
          placeHumanLeg({
            body,
            side,
            from: 0,
            to: clock.duration,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement =>
              humanLegPhraseBetween(stance[side], knee, lifted[side](t)),
            planted: (t: number): boolean => lifted[side](t) <= 0,
          }),
        );
      }

      // Each foot bears except over its own repetitions, from their
      // lowering's start to their top.
      for (const side of ["left", "right"] as const) {
        const moves: [number, number][] = [];
        for (let i: number = 1; i <= reps; i++)
          if (sideOf(i) === side)
            moves.push([ratioOf(`eccentricStart${i}`), ratioOf(`top${i}`)]);
        contacts.push(
          ...plant(side === "left" ? "leftFoot" : "rightFoot", moves),
        );
      }
      break;
    }
    case "jumpingJack": {
      const width: number = 1.5 * m.shoulderHalfWidth * modifiers.extent;

      // The hop lifts the root and both travelling feet alike, so the
      // legs keep their length while the feet are off the floor.
      function hop(ratio: number): number {
        return 0.04 * 4 * ratio * (1 - ratio);
      }
      primitives.push(
        root(
          (t: number): IAutoMovieVector3 => ({ x: 0, y: hop(any(t)), z: 0 }),
        ),
      );
      for (const side of ["left", "right"] as const) {
        const out: IAutoMovieMotionHumanFoot.IPlacement = shifted(
          stance[side],
          AutoMovieEngineVector3.scale(
            left,
            (side === "left" ? 1 : -1) *
              Math.max(
                0,
                width -
                  Math.abs(
                    AutoMovieEngineVector3.dot(
                      AutoMovieEngineVector3.subtract(
                        stance[side].ankle,
                        entry.root,
                      ),
                      left,
                    ),
                  ),
              ),
          ),
        );
        primitives.push(
          placeHumanLeg({
            body,
            side,
            from: 0,
            to: clock.duration,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement => {
              const ratio: number = any(t);
              const placed: IAutoMovieMotionHumanFoot.IPlacement =
                humanLegPhraseBetween(stance[side], out, ratio);
              return {
                ...placed,
                ankle: { ...placed.ankle, y: placed.ankle.y + hop(ratio) },
              };
            },
            planted: (t: number): boolean => {
              const ratio: number = any(t);
              return ratio <= 0 || ratio >= 1;
            },
          }),
          ...AutoMovieMotionHumanPlaced.arm({
            body,
            side,
            from: 0,
            to: clock.duration,
            rest: humanArmAnglesAngles(context.entry.pose, side),
            weight: any,
            place: (posture: IAutoMovieMotionHumanPosture) => ({
              point: humanPlacedGrid(body, posture, side, {
                height: "overhead",
                lateral: "outside",
                distance: "close",
              }),
              facing: humanFramePoint(
                { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
                { x: side === "left" ? -1 : 1, y: 0, z: 0 },
              ),
            }),
            bend: "raised",
          }),
        );
      }

      // Both feet bear while closed and while open, and travel in the
      // jumps out and in.
      const moves: [number, number][] = [];
      for (let i: number = 1; i <= reps; i++)
        moves.push(
          [ratioOf(`eccentricStart${i}`), ratioOf(`bottom${i}`)],
          [ratioOf(`concentricStart${i}`), ratioOf(`top${i}`)],
        );
      contacts.push(...plant("leftFoot", moves), ...plant("rightFoot", moves));
      break;
    }
  }
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseStill(clock.duration, entry, contacts),
    clock,
    primitives,
  });
  return { ...plan, ...HumanPhysics.declared(context.params, window) };
}

/*
 * The alternatives of `PlanPlantPart`'s site.
 */
type PlanPlantPart = "leftFoot" | "rightFoot";
