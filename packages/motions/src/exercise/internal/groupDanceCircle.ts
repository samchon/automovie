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
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanGroupDance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ExerciseKey } from "./ExerciseKey";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";

/*
 * A circle dance: the members stand evenly round a centre facing it, hands
 * joined with their neighbours in a low V, and side-step round it, the right
 * foot out on odd beats and the left closing on even ones, so the circle
 * rotates `STEP` of the feet's spacing a step pair.
 *
 * The joined hands meet at the chord's midpoint between neighbours at the mean
 * of both members' hand heights (`HAND` of the stature), read from the shared
 * circle and the neighbours' bodies rather than from either one's steps, so
 * both hands name the same point on every frame. A circle too wide for the arms
 * to meet across is refused with the widest radius they reach.
 */
export namespace groupDanceCircle {
  /*
   * A side step, a share of the feet's spacing (provisional).
   */
  export const STEP: number = 1;

  /*
   * The joined hands' height, a share of the stature: a low V hold
   * (provisional).
   */
  export const HAND: number = 0.5;

  /*
   * A travelling foot's lift, a share of the stature (provisional).
   */
  export const LIFT: number = 0.03;

  /*
   * A foot's travel into a beat, a share of the beat.
   */
  export const TRAVEL: number = 0.45;

  /*
   * The circle dance's trajectory.
   * Parameter context: The member's context.
   * Parameter beats: The member's beat clock, its offset already in.
   * Parameter shared: The shared beat clock, without the member's offset.
   * Returns: The trajectory.
   * When the centre or the count is missing, or the
   * neighbours' hands cannot meet.
   */
  export function trajectory(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroupDance.IParams>,
    beats: IAutoMovieMotionHumanDanceBeats,
    shared: IAutoMovieMotionHumanDanceBeats,
  ): IAutoMovieMotionHumanDanceTrajectory {
    const p: IAutoMovieMotionHumanGroupDance.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    if (p.centre === undefined || p.members === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "centre",
        value: p.centre ?? null,
        reason: "a circle dance needs its centre and how many dance in it",
        fix: "give centre and members",
      });
    const centre: IAutoMovieVector3 = { ...p.centre, y: 0 };
    const start: IAutoMovieVector3 = {
      x:
        (context.entry.feet.left.ankle.x + context.entry.feet.right.ankle.x) /
        2,
      y: 0,
      z:
        (context.entry.feet.left.ankle.z + context.entry.feet.right.ankle.z) /
        2,
    };
    const radius: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(start, centre),
    );
    const angle0: number = Math.atan2(start.x - centre.x, start.z - centre.z);
    const half: number =
      Math.hypot(
        context.entry.feet.left.ankle.x - context.entry.feet.right.ankle.x,
        context.entry.feet.left.ankle.z - context.entry.feet.right.ankle.z,
      ) / 2;
    const floor: number =
      (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2;
    // Facing the centre, the right hand lies toward the rising angle.
    const sweep: number = (2 * STEP * half) / radius;
    const gap: number = (2 * Math.PI) / p.members;

    // The joined hands' point: the chord's midpoint, at both members' height.
    function height(other: string | undefined): number {
      return (
        (HAND * body.measure.stature +
          HAND *
            (other === undefined
              ? body.measure.stature
              : context.performer(other).body.measure.stature)) /
        2
      );
    }
    const heights: Record<AutoMovieHumanSide, number> = {
      left: height(p.left),
      right: height(p.right),
    };
    const reach: number =
      body.measure.upperArm + body.measure.forearm + body.measure.hand;
    const chord: number = radius * Math.sin(gap / 2);
    const shoulder: number = body.measure.shoulderHalfWidth;
    if (chord - shoulder > reach)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "centre",
        value: radius,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: (reach + shoulder) / Math.sin(gap / 2),
          unit: "m",
        },
        reason: `neighbours ${(2 * chord).toFixed(2)} m apart cannot join hands`,
        fix: "draw the circle tighter or add members",
      });

    // The station's angle on a clock: a step pair a sweep.
    function prepareStation(
      clock: IAutoMovieMotionHumanDanceBeats,
    ): (t: number) => number {
      const first: number = clock.at(1);
      const span: number = 2 * clock.period;
      const whole: number = Math.floor(clock.count / 2);
      return (t: number): number => {
        const u: number = Math.max(0, (t - first) / span);
        const pairs: number = Math.min(whole, u);
        return angle0 + sweep * pairs;
      };
    }
    const sharedStation: (t: number) => number = prepareStation(shared);
    const ownStation: (t: number) => number = prepareStation(beats);
    function place(
      angle: number,
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      const out: IAutoMovieVector3 = {
        x: Math.sin(angle),
        y: 0,
        z: Math.cos(angle),
      };
      const yaw: number = (Math.atan2(-out.x, -out.z) * 180) / Math.PI;
      const left: IAutoMovieVector3 = { x: -out.z, y: 0, z: out.x };
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(out, radius),
        ),
        AutoMovieEngineVector3.scale(left, side === "left" ? half : -half),
      );
      return {
        ankle: { ...point, y: floor },
        rotation: HumanFootRotation(yaw, 0),
      };
    }
    const end: number = beats.at(beats.count) + beats.period;
    const travel: number = TRAVEL * beats.period;
    // A foot stands from the entry and leaves each place `travel` before the
    // next step lands on the next beat of its side; the last stays to the end.
    function keysOf(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanDanceFootKey[] {
      const steps: number[] = Array.from(
        { length: beats.count },
        (_: unknown, i: number): number => i + 1,
      ).filter((k: number): boolean => (k % 2 === 1 ? "right" : "left") === side);
      const arrivals: { at: number; place: IAutoMovieMotionHumanFoot.IPlacement; clearance: number }[] = [
        {
          at: 0,
          place: { ...context.entry.feet[side] },
          clearance: 0,
        },
        ...steps.map(
          (k: number): {
            at: number;
            place: IAutoMovieMotionHumanFoot.IPlacement;
            clearance: number;
          } => ({
            at: beats.at(k),
            place: place(angle0 + sweep * Math.ceil(k / 2), side),
            clearance: LIFT * body.measure.stature,
          }),
        ),
      ];
      return arrivals.map(
        (
          arrival: { at: number; place: IAutoMovieMotionHumanFoot.IPlacement; clearance: number },
          i: number,
        ): IAutoMovieMotionHumanDanceFootKey => ({
          at: arrival.at,
          leave:
            i + 1 < arrivals.length
              ? Math.max(arrival.at, arrivals[i + 1]!.at - travel)
              : end,
          place: arrival.place,
          bears: true,
          clearance: arrival.clearance,
        }),
      );
    }
    const keys: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanDanceFootKey[]
    > = { left: keysOf("left"), right: keysOf("right") };

    function hand(
      t: number,
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanArmTarget.ITarget {
      const angle: number = sharedStation(t);
      const toward: number = side === "right" ? 1 : -1;
      const mid: number = angle + (toward * gap) / 2;
      const point: IAutoMovieVector3 = {
        x: centre.x + radius * Math.cos(gap / 2) * Math.sin(mid),
        y:
          floor -
          body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y +
          heights[side],
        z: centre.z + radius * Math.cos(gap / 2) * Math.cos(mid),
      };
      const yaw: number =
        (Math.atan2(-Math.sin(angle), -Math.cos(angle)) * 180) / Math.PI;
      return {
        surface: "palm",
        shape: "relaxed",
        point,
        rotation: AutoMovieEngineQuaternion.fromAxisAngle(
          { x: 0, y: 1, z: 0 },
          yaw,
        ),
        bend: { ...point, y: point.y - 0.3 },
      };
    }
    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.from(
      body,
      {},
      {},
    ).joints;
    return {
      duration: end,
      left: keys.left,
      right: keys.right,
      hips: (): IAutoMovieVector3 => entry.root,
      yaw: (t: number): number => {
        const angle: number = ownStation(t);
        return (Math.atan2(-Math.sin(angle), -Math.cos(angle)) * 180) / Math.PI;
      },
      joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
      hands: (t: number): IAutoMovieMotionHumanDanceTrajectory.IHands => ({
        ...(p.left === undefined ? {} : { left: hand(t, "left") }),
        ...(p.right === undefined ? {} : { right: hand(t, "right") }),
      }),
      holds: [
        ...(p.left === undefined
          ? []
          : [
              {
                side: "left" as const,
                subject: p.left,
                bone: "rightHand" as const,
                from: 0,
                to: 1,
              },
            ]),
        ...(p.right === undefined
          ? []
          : [
              {
                side: "right" as const,
                subject: p.right,
                bone: "leftHand" as const,
                from: 0,
                to: 1,
              },
            ]),
      ],
      instants: [],
    };
  }
}
