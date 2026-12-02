import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanGroupDance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import { ExerciseKey } from "./ExerciseKey";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * A conga line: each member steps forward on three counts, `STEP` foot lengths
 * a step, and kicks the next foot out to the side on the fourth, `KICK` of the
 * stature out and up; the next bar begins on that foot. A member with someone
 * ahead rests both hands on that member's shoulders, read from the one ahead's
 * displayed bones on every frame, so the hands stay on them whatever their
 * timing. One whose hands cannot reach the shoulders ahead at the start is
 * refused with the reach.
 */
export namespace groupDanceConga {
  /*
   * A step, foot lengths (provisional).
   */
  export const STEP: number = 1.2;

  /*
   * The kick's reach out and up, a share of the stature (provisional).
   */
  export const KICK: number = 0.12;

  /*
   * A foot's travel into a count, a share of a beat.
   */
  export const TRAVEL: number = 0.45;

  /*
   * How far above the shoulder joint the palm rests, metres.
   */
  export const ON: number = 0.06;

  /*
   * The conga's trajectory.
   * Parameter context: The member's context.
   * Parameter beats: The member's beat clock, its offset already in.
   * Parameter bars: How many four-count bars.
   * Returns: The trajectory.
   * When the shoulders ahead lie beyond the arms at the
   * start.
   */
  export function trajectory(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroupDance.IParams>,
    beats: IAutoMovieMotionHumanDanceBeats,
    bars: number,
  ): IAutoMovieMotionHumanDanceTrajectory {
    const p: IAutoMovieMotionHumanGroupDance.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const framePoint: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw: entry.yaw });
    const forward: IAutoMovieVector3 = framePoint({ x: 0, y: 0, z: 1 });
    const left: IAutoMovieVector3 = framePoint({ x: 1, y: 0, z: 0 });
    const step: number = STEP * body.measure.footLength;
    const kick: number = KICK * body.measure.stature;
    const travel: number = TRAVEL * beats.period;
    const end: number = beats.at(beats.count) + beats.period;
    const ground: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = {
      left: { ...context.entry.feet.left },
      right: { ...context.entry.feet.right },
    };
    // Each side's keys as asked: a key leaves its place `travel` before the
    // next one lands, but no later than it asked.
    const asked: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanDanceFootKey[]
    > = {
      left: [
        {
          time: 0,
          leave: Infinity,
          place: ground.left,
          bears: true,
          clearance: 0,
        },
      ],
      right: [
        {
          time: 0,
          leave: Infinity,
          place: ground.right,
          bears: true,
          clearance: 0,
        },
      ],
    };
    let lead: AutoMovieHumanSide = "right";
    for (let b: number = 0; b < bars; b++) {
      const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
      for (const [i, side] of ([lead, other, lead] as const).entries()) {
        ground[side] = {
          ankle: AutoMovieEngineVector3.add(
            ground[side].ankle,
            AutoMovieEngineVector3.scale(forward, step),
          ),
          rotation: ground[side].rotation,
        };
        asked[side].push({
          time: beats.at(4 * b + i + 1),
          leave: Infinity,
          place: ground[side],
          bears: true,
          clearance: 0.02 * body.measure.stature,
        });
      }
      // The kick: the other foot out to its side and up, unborne.
      const out: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            ground[other].ankle,
            AutoMovieEngineVector3.scale(left, other === "left" ? kick : -kick),
          ),
          { x: 0, y: kick, z: 0 },
        ),
        rotation: HumanFootRotation(
          humanFootHeading(ground[other].rotation),
          -20,
        ),
      };
      asked[other].push({
        time: beats.at(4 * b + 4),
        leave: beats.at(4 * b + 4),
        place: out,
        bears: false,
        clearance: 0,
      });
      lead = other;
    }
    // The last kicked foot comes down beside the other.
    asked[lead].push({
      time: end - 0.2 * beats.period,
      leave: end,
      place: ground[lead],
      bears: true,
      clearance: 0.02 * body.measure.stature,
    });
    function sealed(
      list: readonly IAutoMovieMotionHumanDanceFootKey[],
    ): IAutoMovieMotionHumanDanceFootKey[] {
      return list.map(
        (
          key: IAutoMovieMotionHumanDanceFootKey,
          i: number,
        ): IAutoMovieMotionHumanDanceFootKey => ({
          ...key,
          leave:
            i + 1 < list.length
              ? Math.max(key.time, Math.min(key.leave, list[i + 1]!.time - travel))
              : end,
        }),
      );
    }
    const keys: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanDanceFootKey[]
    > = { left: sealed(asked.left), right: sealed(asked.right) };

    // The hands on the shoulders ahead.
    const ahead: string | undefined = p.ahead;
    const reach: number =
      body.measure.upperArm + body.measure.forearm + body.measure.hand;
    // The member ahead, read at the plan where the refusal below reads it.
    const partner: ReturnType<typeof context.performer> | undefined =
      ahead === undefined ? undefined : context.performer(ahead);
    const partnerShoulders = partner?.prepareBones(HUMAN_BONES_SHOULDERS);
    function shoulders(t: number): IAutoMovieResolvedBones {
      return partnerShoulders!(context.offset + t);
    }
    function shoulder(
      bones: IAutoMovieResolvedBones,
      side: AutoMovieHumanSide,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        bones[
          AutoMovieEngineBoneIndex[
            side === "left" ? "leftUpperArm" : "rightUpperArm"
          ]
        ]!.worldPosition,
        { x: 0, y: ON, z: 0 },
      );
    }
    if (ahead !== undefined) {
      const mine: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        context.entry.posture.root,
        {
          x: 0,
          y:
            body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!.y -
            body.rest[AutoMovieEngineBoneIndex.hips]!.y,
          z: 0,
        },
      );
      const far: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(shoulder(shoulders(0), "left"), mine),
      );
      if (far > reach + body.measure.shoulderHalfWidth)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "ahead",
          value: ahead,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: reach + body.measure.shoulderHalfWidth,
            unit: "m",
          },
          reason: `the shoulders of ${ahead} are ${far.toFixed(2)} m away, beyond the arms`,
          fix: "close up behind the member ahead",
        });
    }
    const turned: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        entry.yaw,
      );
    function target(
      bones: IAutoMovieResolvedBones,
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanArmTarget.ITarget {
      const point: IAutoMovieVector3 = shoulder(bones, side);
      return {
        surface: "palm",
        shape: "relaxed",
        point,
        rotation: { ...turned },
        bend: { ...point, y: point.y - 0.3 },
      };
    }
    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.prepareFrom(
      body,
    )({}, { shoulder: 30, raise: 20, elbow: 70 }).joints;
    return {
      end: end,
      left: keys.left,
      right: keys.right,
      hips: (): IAutoMovieVector3 => entry.root,
      yaw: (): number => entry.yaw,
      joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
      ...(ahead === undefined
        ? {}
        : {
            hands: (
              t: number,
            ): IAutoMovieMotionHumanDanceTrajectory.IHands => {
              const bones: IAutoMovieResolvedBones = shoulders(t);
              return {
                left: target(bones, "left"),
                right: target(bones, "right"),
              };
            },
            holds: (["left", "right"] as const).map(
              (
                side: AutoMovieHumanSide,
              ): IAutoMovieMotionHumanDanceTrajectory.IHold => ({
                side,
                subject: ahead,
                bone: side === "left" ? "leftUpperArm" : "rightUpperArm",
                start: 0,
                end: 1,
              }),
            ),
          }),
      instants: [],
    };
  }
}
