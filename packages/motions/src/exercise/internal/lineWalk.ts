import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLineWalk,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanFootRelax } from "../../compose/internal/prepareHumanFootRelax";
import { prepareHumanFootRelaxLoad } from "../../compose/internal/prepareHumanFootRelaxLoad";
import { prepareHumanFootSwing } from "../../compose/internal/prepareHumanFootSwing";
import { prepareHumanToesOnFloorRow } from "../../compose/internal/prepareHumanToesOnFloorRow";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { ExerciseKey } from "./ExerciseKey";
import type { ILineWalkFall } from "./ILineWalkFall";
import { lineWalkFootprints } from "./lineWalkFootprints";
import { lineWalkPole } from "./lineWalkPole";

/*
 * A walk along a line too narrow for a normal gait (balance beam, tightrope).
 * Each step puts a foot one foot's length ahead of the other on the line, heel
 * to toe, turned out `TURN` degrees from it; a stepping foot swings over
 * `SWING` of a `PERIOD`-second step while the other bears, passing the bearing
 * shank on its own side by the two shanks' radii at the crossing; a foot holds
 * the line under its ball and its heel rises about that ball. The hips travel
 * along the line between the feet on minimum-jerk progress and sway across it,
 * `SWAY` of the stature at the stride's period, corrected back over the line at
 * each footfall; the arms are held out to the sides for balance.
 *
 * The line is the prop's: a beam's `surface` along its depth, a rope's or a
 * bar's `bar` along its length, at its top. Refused: an entry whose feet are
 * not on the line's top, and a stopping point beyond either end of the line.
 *
 * A rope or wire may sag (`sag`): the footprints follow the parabola of that
 * sag, and a sag too shallow for the span is refused because the tension it
 * needs, `W L / (4 sag)`, exceeds the line's working load `LOAD`. A balancing
 * pole (`pole`, `lineWalkPole`) is held in both hands at its grips, carried
 * with the hips.
 *
 * First pass: the sway is kinematic, not a balance controller; the line's sag
 * is static, not deflected under each step.
 *
 * Events: `step1` to `stepN` at each footfall, `relax`.
 */
export namespace lineWalk {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "balanceWalk";

  /*
   * Cancel table: once the last foot is down, into standing or another line
   * walk.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "balanceWalk", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * Seconds per step, a careful balance walk's (provisional).
   */
  export const PERIOD: number = 0.9;

  /*
   * The share of a step the stepping foot is in the air (provisional).
   */
  export const SWING: number = 0.5;

  /*
   * Each foot's turn out from the line, degrees (provisional).
   */
  export const TURN: number = 15;

  /*
   * The hips' sway across the line, a share of the stature (provisional, within
   * a few centimetres).
   */
  export const SWAY: number = 0.01;

  /*
   * How far the hips walk below their standing height, a share of the stature:
   * the soft knees of a balance walk (provisional).
   */
  export const CROUCH: number = 0.03;

  /*
   * A tightrope's working load, newtons (provisional: a walking wire's rated
   * tension).
   */
  export const LOAD: number = lineWalkFootprints.LOAD;

  /*
   * How far an entry foot may stand off the line's top, metres: half a foot's
   * width.
   */
  export const ON: number = 0.05;

  /*
   * Plan a line walk.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the prop lacks the affordance, an entry foot is
   * off the line's top, the step count is not a positive whole number, or the
   * stopping point lies beyond the line.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLineWalk.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanLineWalk.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;

    // The line: its top point, direction and half length.
    const id: string = p.on.affordance ?? "surface";
    const read: IAutoMovieMotionHumanPropReader = context.prop(p.on.prop);
    const placed: IAutoMovieRigidTransform = read.frame(context.offset);
    const found: IAutoMovieAffordance | undefined = (
      read.prop.affordances ?? []
    ).find((a: IAutoMovieAffordance): boolean => a.id === id);
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "on",
        value: p.on.prop,
        reason: `${p.on.prop} declares no ${id}`,
        fix: "name a beam's surface or a rope's bar",
      });
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      placed.rotation,
      found.frame.rotation,
    );
    const top: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        found.frame.translation,
      ),
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        rotation,
        found.kind === "bar" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 },
      ),
    );
    const half: number =
      ((found.kind === "bar" ? found.length : found.depth) ?? Infinity) / 2;
    const ankle: number = body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
    function onLine(p: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(p, top),
        along,
      );
    }

    // The entry stands on the line's top.
    for (const side of ["left", "right"] as const) {
      const foot: IAutoMovieVector3 = context.entry.feet[side].ankle;
      const off: number = Math.abs(foot.y - ankle - top.y);
      const across: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          { ...AutoMovieEngineVector3.subtract(foot, top), y: 0 },
          AutoMovieEngineVector3.scale(along, onLine(foot)),
        ),
      );
      if (
        off > ON ||
        across >
          ON +
            Math.abs(
              body.rest[
                side === "left"
                  ? AutoMovieEngineBoneIndex.leftUpperLeg
                  : AutoMovieEngineBoneIndex.rightUpperLeg
              ]!.x,
            )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "base",
          axis: "on",
          value: p.on.prop,
          reason: `the ${side} foot stands ${(off * 1000).toFixed(0)} mm above or below and ${(across * 1000).toFixed(0)} mm beside the line`,
          fix: "stand on the line before walking along it",
        });
    }

    // The footprints: a foot's length apart along the line to the stop.
    const start: number = onLine(entry.root);
    const stop: number = onLine(p.to);
    if (Math.abs(stop) > half)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: stop,
        feasible: { kind: "range", minimum: -half, maximum: half, unit: "m" },
        reason: `the stop lies ${stop.toFixed(2)} m along a line ${(2 * half).toFixed(2)} m long`,
        fix: "stop on the line",
      });
    const length: number = body.measure.footLength;
    const { steps, step }: lineWalkFootprints.IPace = lineWalkFootprints.pace(
      start,
      stop,
      length,
      p.steps,
    );
    const sign: number = Math.sign(step) || 1;
    const yaw: number =
      (Math.atan2(along.x * sign, along.z * sign) * 180) / Math.PI;
    // A sagging line: the walker's weight at the middle needs a tension
    // `W L / (4 sag)`, refused beyond the line's working load.
    const sag: number = p.sag ?? 0;
    lineWalkFootprints.sagged(body.profile.mass, half, sag);
    function point(s: number): IAutoMovieVector3 {
      const u: number = half === Infinity ? 0.5 : (s + half) / (2 * half);
      return {
        ...AutoMovieEngineVector3.add(
          top,
          AutoMovieEngineVector3.scale(along, s),
        ),
        y: top.y + ankle - 4 * sag * u * (1 - u),
      };
    }
    function print(
      side: AutoMovieHumanSide,
      s: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return {
        ankle: point(s),
        rotation: HumanFootRotation(yaw + (side === "left" ? TURN : -TURN), 0),
      };
    }
    const first: AutoMovieHumanSide = "right";
    function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
      return side === "left" ? "right" : "left";
    }
    const duration: number = steps * PERIOD;
    const events: IAutoMovieMotionEvent[] = [];
    const contacts: IAutoMovieMotionHumanContactWindow[] = [];
    const support: IAutoMovieMotionHumanContactWindow["support"] = {
      kind: "prop",
      subject: p.on.prop,
    };

    // Each foot's footfall seconds and placements: the stepping foot of
    // step k lands at the k-th footprint at the end of its swing.
    const falls: Record<AutoMovieHumanSide, ILineWalkFall[]> = {
      left: [
        {
          time: 0,
          place: {
            ankle: context.entry.feet.left.ankle,
            rotation: context.entry.feet.left.rotation,
          },
        },
      ],
      right: [
        {
          time: 0,
          place: {
            ankle: context.entry.feet.right.ankle,
            rotation: context.entry.feet.right.rotation,
          },
        },
      ],
    };
    for (let k: number = 1; k <= steps; k++) {
      const side: AutoMovieHumanSide = k % 2 === 1 ? first : other(first);
      const lands: number = (k - 1) * PERIOD + SWING * PERIOD;
      falls[side].push({ time: lands, place: print(side, start + k * step) });
      events.push({ name: `step${k}`, time: lands });
    }
    // The foot that does not step last closes beside the other.
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    // Each foot's own side of the line, and how far a swinging ankle passes the bearing one: the two shank colliders' radii.
    const heading: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      along,
      sign,
    );
    const leftward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: heading.z,
      y: 0,
      z: -heading.x,
    });
    const outward: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: leftward,
      right: AutoMovieEngineVector3.scale(leftward, -1),
    };
    const passing: number = 2 * body.measure.shankRadius;
    for (const side of ["left", "right"] as const) {
      const list: ILineWalkFall[] = falls[side];
      const swing: number = SWING * PERIOD;
      // The last footfall landed by now: the footfalls rise from the entry's
      // at 0, a step pair apart.
      const firstAfter: (t: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          list.length,
          (k: number): number => list[k]!.time,
        );
      function landed(t: number): number {
        return Math.max(0, firstAfter(t) - 1);
      }
      // Each footfall's swing to the next, prepared once.
      const swings: ReturnType<typeof prepareHumanFootSwing>[] = [];
      for (let i: number = 0; i + 1 < list.length; i++)
        swings.push(
          prepareHumanFootSwing(
            body,
            side,
            list[i]!.place,
            list[i + 1]!.place,
            0.03 * body.measure.stature,
          ),
        );
      // The load each footfall's foot bears until the lift of the next one.
      const loads: ReturnType<typeof prepareHumanFootRelaxLoad>[] = list.map(
        (_: ILineWalkFall, i: number): ReturnType<typeof prepareHumanFootRelaxLoad> =>
          prepareHumanFootRelaxLoad(
            list[i + 1] === undefined ? Infinity : list[i + 1]!.time - swing,
            i === 0 ? -Infinity : list[i]!.time,
          ),
      );
      const relax: ReturnType<typeof prepareHumanFootRelax> =
        prepareHumanFootRelax(body, side, true);
      // The foot bears from a footfall up to the lift of the next one.
      function bearing(i: number, t: number): boolean {
        const next: ILineWalkFall | undefined = list[i + 1];
        return next === undefined || t < next.time - swing;
      }
      function placementAt(
        i: number,
        t: number,
      ): IAutoMovieMotionHumanFoot.IPlacement {
        // The next footfall the last landed one swings to.
        const next: ILineWalkFall | undefined = list[i + 1];
        if (next === undefined) return list[i]!.place;
        const lift: number = next.time - swing;
        if (t <= lift) return list[i]!.place;
        const u: number = (t - lift) / swing;
        const swung: IAutoMovieMotionHumanFoot.IPlacement = swings[i]!(u);
        // Heel to toe on one line, a swinging foot passes the bearing shank on
        // its own side (`passing`), back on the line at each end.
        return {
          ...swung,
          ankle: AutoMovieEngineVector3.add(
            swung.ankle,
            AutoMovieEngineVector3.scale(
              outward[side],
              passing * Math.sin(Math.PI * Math.min(1, Math.max(0, u))),
            ),
          ),
        };
      }
      const leg: IAutoMovieMotionHumanPrimitive = placeHumanLeg({
        body,
        side,
        start: 0,
        end: duration,
        placement: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => {
          const i: number = landed(t);
          return relax(
            posture,
            placementAt(i, t),
            bearing(i, t) ? loads[i]!(t) : 0,
            true,
          );
        },
        planted: (t: number): boolean => bearing(landed(t), t),
      });
      // A foot risen on its ball bends its toes back onto the line, so their
      // tips never pass under it and slide as the heel rises.
      primitives.push(
        prepareHumanToesOnFloorRow(
          body,
          side,
          leg,
          (at: IAutoMovieVector3): number => point(onLine(at)).y - ankle,
        ),
      );
      for (let i: number = 0; i < list.length; i++) {
        const start: number = list[i]!.time;
        const end: number =
          i + 1 < list.length ? list[i + 1]!.time - swing : duration;
        if (end > start)
          contacts.push({
            part: side === "left" ? "leftFoot" : "rightFoot",
            kind: "plant",
            start: start / duration,
            end: end / duration,
            support,
            socket: "ball",
          });
      }
    }

    // The hips between the feet, swaying across the line; the arms out.
    const hipsRest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.hips]!;
    const across: IAutoMovieVector3 = { x: along.z, y: 0, z: -along.x };
    const arms: IAutoMovieMotionHumanExerciseKey.IKey["joints"] =
      ExerciseKey.prepareFrom(body)({}, { shoulder: 0, raise: 80, elbow: 10 })
        .joints;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function hipsAt(t: number): IAutoMovieVector3 {
      // Step k carries the hips one step on along the line.
      const k: number = Math.min(steps - 1, Math.floor(t / PERIOD));
      const s: number = start + step * (k + share(Math.min(1, t / PERIOD - k)));
      const sway: number =
        SWAY * body.measure.stature * Math.sin((Math.PI * t) / PERIOD);
      const on: IAutoMovieVector3 = point(s);
      return AutoMovieEngineVector3.add(
        {
          ...on,
          y: on.y - ankle + hipsRest.y - CROUCH * body.measure.stature,
        },
        AutoMovieEngineVector3.scale(across, sway),
      );
    }
    // A balancing pole: each hand keeps its grip where it held it at the
    // start, in the frame that travels with the hips.
    const pole: ReturnType<typeof lineWalkPole> | undefined =
      p.pole === undefined
        ? undefined
        : lineWalkPole(context, p.pole, { origin: hipsAt(0), yaw });
    if (pole !== undefined) contacts.push(...pole.contacts);
    primitives.push({
      channels: ["root", "trunk", "leftArm", "rightArm"],
      reads: ["root", "trunk"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const hips: IAutoMovieVector3 = hipsAt(t);
        const turned: IAutoMovieMotionHumanPosture = {
          ...posture,
          yaw,
          joints:
            pole !== undefined
              ? posture.joints
              : {
                  ...posture.joints,
                  leftUpperArm: arms.leftUpperArm ?? [0, 0, 0],
                  rightUpperArm: arms.rightUpperArm ?? [0, 0, 0],
                  leftLowerArm: arms.leftLowerArm ?? [0, 0, 0],
                  rightLowerArm: arms.rightLowerArm ?? [0, 0, 0],
                },
          limbs:
            pole === undefined
              ? posture.limbs
              : { ...posture.limbs, ...pole.limbs({ origin: hips, yaw }) },
        };
        return {
          ...turned,
          root: AutoMovieEngineVector3.subtract(
            hips,
            AutoMovieEngineQuaternion.rotateVector(
              humanPostureHeading(turned),
              hipsRest,
            ),
          ),
        };
      },
    });
    events.push({ name: "relax", time: duration });
    const clock: IAutoMovieMotionClock = motionClock(
      duration,
      events.map(
        (e: IAutoMovieMotionEvent): IAutoMovieMotionClockInstant => ({
          name: e.name,
          time: e.time,
        }),
      ),
    );
    return composeMotionHumanAction({
      base: humanBaseStill(duration, entry, contacts),
      clock,
      primitives,
    });
  }
}
