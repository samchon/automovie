import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanHeadTilt } from "../../compose/internal/humanHeadTilt";
import { humanJointsPulse } from "../../compose/internal/humanJointsPulse";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanLegPhraseBetween } from "../../compose/internal/prepareHumanLegPhraseBetween";
import { prepareHumanPlacedGrid } from "../../compose/internal/prepareHumanPlacedGrid";
import { prepareHumanPlacedJoint } from "../../compose/internal/prepareHumanPlacedJoint";
import { prepareHumanRangeDegrees } from "../../internal/reach-range/prepareHumanRangeDegrees";
import { prepareHumanTouchEffectorPad } from "../../internal/touch-placement/prepareHumanTouchEffectorPad";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { stretchCrossBody } from "./stretchCrossBody";
import { stretchHoldClock } from "./stretchHoldClock";
import { stretchOverheadPlace } from "./stretchOverheadPlace";
import { stretchQuadriceps } from "./stretchQuadriceps";

/*
 * A standing static stretch or yoga pose held and released: the neck side bend,
 * the cross-body shoulder stretch, the overhead side bend, the standing
 * quadriceps stretch holding the ankle, and the tree pose (ACSM's Guidelines,
 * 11th ed.; the hold of 30 s, Bandy et al. 1997).
 *
 * Each pose is a phrase: `enter` to `reachEnd` over 1.5 s (provisional, a
 * stretch is entered slowly), the hold, and the release over 1.5 s. The
 * intensity names the share of the joint's own range a stretch uses (`mild`
 * half, `moderate` deep, `AutoMovieMotionHumanRange`), never more than the
 * range table allows.
 *
 * - Neck side bend: the neck and head bend to one side by the share of the neck's
 *   lateral range.
 * - Cross-body: the stretched arm crosses the chest until its wrist is beyond the
 *   other shoulder (provisional place), and the other palm presses the
 *   stretched arm near its elbow (`stretchCrossBody`).
 * - Overhead side bend: both arms overhead, palms facing, the spine and the chest
 *   bent to one side by the share of their lateral ranges, the pelvis level
 *   over the planted feet and the arms riding the chest.
 * - Quadriceps: the hips move over the standing foot, the other knee bends to at
 *   least 130 degrees (provisional) and as far as the same-side hand needs to
 *   hold the ankle (`stretchQuadriceps`).
 * - Tree: the hips over the standing foot, the other foot's sole on the inside of
 *   the standing calf, the knee turned out, the palms together before the
 *   chest.
 *
 * Events: `enter`, `reachEnd`, `release`, with the phrase instants.
 *
 * Not drafted: seated and floor stretches, PNF, dynamic stretches and the flows
 * (sun salutation); they need floor supports for the hands and seat.
 */
export namespace stretch {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "stretch";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "stretch", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * How far into the range: `mild` half and `moderate` deep.
   */
  export const INTENSITY: Readonly<
    Record<INTENSITYEntryItem, AutoMovieMotionHumanRangeLevel>
  > = { mild: "half", moderate: "deep" };

  /*
   * The entry's and the release's seconds (provisional).
   */
  export const ENTER: number = 1.5;

  /*
   * The hold by default, seconds (Bandy et al. 1997).
   */
  export const HOLD: number = 30;

  /*
   * The bent knee's least flexion in the quadriceps stretch, degrees
   * (provisional).
   */
  export const KNEE: number = 130;

  /*
   * The stretch's timetable: entered over `ENTER`, held `hold`, left over
   * `ENTER`, the manner's tempo and hold factor applied; the reach ends as the
   * hold begins, the release opens the way out, the weight shifts halfway in
   * and lowers halfway out.
   * Parameter hold: The held seconds.
   * Parameter modifiers: The manner's timing.
   * Returns: The clock.
   */
  export function timetable(
    hold: number,
    modifiers: IAutoMovieMotionManner.IModifiers,
  ): IAutoMovieMotionClock {
    const timed: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: ENTER,
        attack: 0,
        hold,
        retract: ENTER,
      }),
      modifiers,
    );
    const clock: IAutoMovieMotionClock = motionClock(timed.end, [
      ...timed.instants,
      { name: "enter", time: 0 },
      { name: "reachEnd", time: timed.time("ready") },
      { name: "release", time: timed.time("relax") },

      // A one-leg pose takes its weight onto the standing foot before the
      // other foot leaves the floor, and sets that foot down before it
      // takes the weight back (a support is released only after the next
      // one bears): the hips shift over the first half of the entry and
      // the foot lifts over the second, and the release runs the other way.
      { name: "shifted", time: timed.time("ready") / 2 },
      {
        name: "lowered",
        time: (timed.time("relax") + timed.end) / 2,
      },
    ]);
    return clock;
  }
  /*
   * Plan a stretch.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanStretch.IParams = context.params;
    const hold: number = p.hold ?? HOLD;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const level: AutoMovieMotionHumanRangeLevel =
      INTENSITY[p.depth ?? "moderate"];
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const clock: IAutoMovieMotionClock = timetable(hold, modifiers);
    function build(
      local: IAutoMovieMotionClock,
      prepared: boolean = false,
    ): IAutoMovieMotionHumanActionPlan {
      return compose(context, p, modifiers, level, local, prepared);
    }
    return stretchHoldClock.plan(context, clock, build);
  }

  /*
   * Build the native stretch's own writers over the given phase clock.
   */
  function compose(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
    p: IAutoMovieMotionHumanStretch.IParams,
    modifiers: IAutoMovieMotionManner.IModifiers,
    level: AutoMovieMotionHumanRangeLevel,
    clock: IAutoMovieMotionClock,
    prepared: boolean,
  ): IAutoMovieMotionHumanActionPlan {
    const body = context.body;
    const m = body.measure;
    const weight: (t: number) => number = clock.envelope(
      ["start", "ready"],
      ["relax", "end"],
    );
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const side: AutoMovieHumanSide = p.side ?? "right";
    const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
    const sign: number = side === "left" ? 1 : -1;
    const frame: IAutoMovieMotionHumanFrame = {
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.yaw,
    };
    const framePoint: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint(frame);
    const forward: IAutoMovieVector3 = framePoint({ x: 0, y: 0, z: 1 });
    const leftward: IAutoMovieVector3 = framePoint({ x: 1, y: 0, z: 0 });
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
    function rest(
      s: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanArmAngles.IAngles {
      return prepareHumanArmAnglesAngles(s)(context.entry.pose);
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    let contacts: IAutoMovieMotionHumanContactWindow[] = humanBasePlants();
    function facing(
      posture: IAutoMovieMotionHumanPosture,
      local: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(local);
    }

    // The hips carried over the standing foot, for the one-leg poses.
    function over(standing: AutoMovieHumanSide): IAutoMovieVector3 {
      return AutoMovieEngineVector3.scale(
        leftward,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(stance[standing].ankle, entry.root),
          leftward,
        ),
      );
    }
    function balance(
      standing: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanPrimitive {
      const offset: IAutoMovieVector3 = over(standing);
      const envelope: (t: number) => number = clock.envelope(
        ["start", "shifted"],
        ["lowered", "end"],
      );
      return {
        channels: ["root"],
        reads: ["root"],
        start: 0,
        end: clock.end,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => ({
          ...posture,
          root: AutoMovieEngineVector3.add(
            posture.root,
            AutoMovieEngineVector3.scale(offset, envelope(t)),
          ),
        }),
      };
    }
    const raising: (t: number) => number = clock.envelope(
      ["shifted", "reachEnd"],
      ["release", "lowered"],
    );
    function lifted(
      placement: IAutoMovieMotionHumanFoot.IPlacement,
    ): IAutoMovieMotionHumanPrimitive {
      const between: ReturnType<typeof prepareHumanLegPhraseBetween> =
        prepareHumanLegPhraseBetween(stance[side], placement);
      return placeHumanLeg({
        body,
        side,
        start: 0,
        end: clock.end,
        placement: (
          _: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => between(raising(t)),
        planted: (t: number): boolean => raising(t) <= 0,
      });
    }

    // The standing foot bears throughout; the lifted one until it leaves the
    // floor and again once it is set down.
    function standingOn(
      standing: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanContactWindow[] {
      return [
        {
          part: standing === "left" ? "leftFoot" : "rightFoot",
          kind: "plant",
          start: 0,
          end: 1,
          support: { kind: "ground" },
        },
        {
          part: side === "left" ? "leftFoot" : "rightFoot",
          kind: "plant",
          start: 0,
          end: clock.time("shifted") / clock.end,
          support: { kind: "ground" },
        },
        {
          part: side === "left" ? "leftFoot" : "rightFoot",
          kind: "plant",
          start: clock.time("lowered") / clock.end,
          end: 1,
          support: { kind: "ground" },
        },
      ];
    }
    const overOther: IAutoMovieVector3 = over(other);
    const hip: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: AutoMovieEngineVector3.add(entry.root, overOther),
      yaw: entry.yaw,
    })(
      body.rest[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperLeg
          : AutoMovieEngineBoneIndex.rightUpperLeg
      ]!,
    );

    switch (p.kind) {
      case "neckSide":
        primitives.push(
          humanHeadTilt(
            clock,
            ["start", "ready"],
            ["relax", "end"],
            -sign *
              prepareHumanRangeDegrees("neck", "abduction")(level) *
              modifiers.extent,
          ),
        );
        break;
      case "crossBody":
        primitives.push(
          ...stretchCrossBody.arms({
            body,
            side,
            duration: clock.end,
            rest,
            weight,
            forward,
            yaw: entry.yaw,
          }),
        );
        break;
      case "overheadSide": {
        // The bend is the spine's: a pelvis rolled with it would take the
        // hip joints off the planted legs.
        const abduction: Record<
          ComposeBendBone,
          ReturnType<typeof prepareHumanRangeDegrees>
        > = {
          spine: prepareHumanRangeDegrees("spine", "abduction"),
          chest: prepareHumanRangeDegrees("chest", "abduction"),
        };
        function bend(bone: ComposeBendBone): [number, number, number] {
          return [0, -sign * abduction[bone](level) * modifiers.extent, 0];
        }
        primitives.push(
          humanJointsPulse(clock, ["start", "ready"], ["relax", "end"], {
            spine: bend("spine"),
            chest: bend("chest"),
          }),
        );
        const place: ReturnType<typeof stretchOverheadPlace> =
          stretchOverheadPlace(body, entry, prepared);
        for (const s of ["left", "right"] as const)
          primitives.push(
            ...humanPlacedArm({
              body,
              side: s,
              start: 0,
              end: clock.end,
              rest: rest(s),
              weight,
              place: place(s),
              bend: "raised",
            }),
          );
        break;
      }
      case "quadriceps": {
        const ankle: IAutoMovieVector3 = stretchQuadriceps({
          body,
          side,
          hip,
          shoulder: prepareHumanPlacedJoint(
            body,
            side === "left" ? "leftUpperArm" : "rightUpperArm",
          )({
            ...entry,
            root: AutoMovieEngineVector3.add(entry.root, overOther),
          }),
          forward,
          least: KNEE,
        });
        const placement: IAutoMovieMotionHumanFoot.IPlacement = {
          ankle,
          rotation: HumanFootRotation(entry.yaw, -60),
        };
        primitives.push(
          balance(other),
          lifted(placement),
          ...humanPlacedArm({
            body,
            side,
            start: 0,
            end: clock.end,
            rest: rest(side),
            weight,
            surface: "grip",
            shape: "fist",
            place: (posture: IAutoMovieMotionHumanPosture) => ({
              point: ankle,
              facing: facing(posture, { x: 0, y: 0, z: -1 }),
            }),
            bend: "behind",
          }),
        );
        contacts = standingOn(other);
        break;
      }
      case "tree": {
        const calf: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          stance[other].ankle,
          {
            x: 0,
            y: 0.6 * m.shank,
            z: 0,
          },
        );
        const placement: IAutoMovieMotionHumanFoot.IPlacement = {
          ankle: AutoMovieEngineVector3.add(
            calf,
            AutoMovieEngineVector3.scale(
              leftward,
              sign * (m.shankRadius + m.ankleHeight),
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.prepareAxisAngle(forward)(sign * 90),
            HumanFootRotation(entry.yaw - sign * 45, 0),
          ),
        };
        primitives.push(balance(other), lifted(placement));
        for (const s of ["left", "right"] as const) {
          const pad: number = prepareHumanTouchEffectorPad(body, s)({
            surface: "palm",
            shape: "flat",
          });
          const gridAt: ReturnType<typeof prepareHumanPlacedGrid> =
            prepareHumanPlacedGrid(body, s, {
              height: "chest",
              lateral: "centre",
              distance: "near",
            });
          primitives.push(
            ...humanPlacedArm({
              body,
              side: s,
              start: 0,
              end: clock.end,
              rest: rest(s),
              weight,
              place: (posture: IAutoMovieMotionHumanPosture) => ({
                point: AutoMovieEngineVector3.add(
                  gridAt(posture),
                  facing(posture, {
                    x: (s === "left" ? 1 : -1) * pad,
                    y: 0,
                    z: 0,
                  }),
                ),
                facing: facing(posture, {
                  x: s === "left" ? -1 : 1,
                  y: 0,
                  z: 0,
                }),
                forward: { x: 0, y: 1, z: 0 },
              }),
              bend: "front",
            }),
          );
        }
        contacts = standingOn(other);
        break;
      }
    }
    return composeMotionHumanAction({
      base: humanBaseStill(clock.end, entry, contacts),
      clock,
      primitives,
      contact: "reachEnd",
    });
  }
}

/*
 * The alternatives of `ComposeBendBone`'s site.
 */
type ComposeBendBone = "spine" | "chest";

/*
 * The alternatives of `INTENSITYEntryItem`'s site.
 */
type INTENSITYEntryItem = "mild" | "moderate";
