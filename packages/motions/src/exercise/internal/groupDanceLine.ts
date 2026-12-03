import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { ExerciseKey } from "./ExerciseKey";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";

/*
 * A line dance's eight counts: a grapevine right (side, behind, side, close)
 * and a grapevine left whose last count closes after a quarter turn to the left
 * on the left foot's ball. The pattern returns the feet to where they stood and
 * the turned frame keeps the member's centre, so every member turns about its
 * own place and the rows keep their spacing; each repeat faces the next wall.
 *
 * Steps are `STEP` of the feet's spacing wide; the crossing foot lands `CROSS`
 * foot lengths behind. A foot travels over `TRAVEL` of a beat, lifted `LIFT` of
 * the stature.
 */
export namespace groupDanceLine {
  /*
   * A side step, a share of twice the feet's half spacing (provisional).
   */
  export const STEP: number = 1;

  /*
   * How far behind the crossing foot lands, foot lengths (provisional).
   */
  export const CROSS: number = 0.45;

  /*
   * A foot's travel into a count, a share of a beat.
   */
  export const TRAVEL: number = 0.45;

  /*
   * A travelling foot's lift, a share of the stature (provisional).
   */
  export const LIFT: number = 0.03;

  /*
   * The pivoting heel's lift through the turn, degrees about the ball.
   */
  export const PIVOT: number = 10;

  /*
   * The line dance's trajectory.
   * Parameter body: The member's body.
   * Parameter entry: The member's entry state.
   * Parameter beats: The member's beat clock, its offset already in.
   * Parameter repeats: How many eight-count patterns.
   * Returns: The trajectory.
   */
  export function trajectory(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanEntryState,
    beats: IAutoMovieMotionHumanDanceBeats,
    repeats: number,
  ): IAutoMovieMotionHumanDanceTrajectory {
    const posture: IAutoMovieMotionHumanPosture = entry.posture;
    const half: number =
      Math.hypot(
        entry.feet.left.ankle.x - entry.feet.right.ankle.x,
        entry.feet.left.ankle.z - entry.feet.right.ankle.z,
      ) / 2;
    const d: number = 2 * half * STEP;
    const behind: number = -CROSS * body.measure.footLength;
    const floor: number =
      (entry.feet.left.ankle.y + entry.feet.right.ankle.y) / 2;
    const lift: number = LIFT * body.measure.stature;
    const travel: number = TRAVEL * beats.period;
    const end: number = beats.at(beats.count) + beats.period;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, "left", {
        type: "socket",
        socket: "ball",
      });
    // Each side's keys as asked: a key leaves its place `travel` before the
    // next one lands, but no later than it asked.
    const asked: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanDanceFootKey[]
    > = {
      left: [stood(entry, "left")],
      right: [stood(entry, "right")],
    };
    const origin: IAutoMovieVector3 = {
      x: (entry.feet.left.ankle.x + entry.feet.right.ankle.x) / 2,
      y: floor,
      z: (entry.feet.left.ankle.z + entry.feet.right.ankle.z) / 2,
    };
    let frame: IAutoMovieMotionHumanFrame.IFloor =
      AutoMovieMotionHumanFrame.floor(origin, posture.yaw);
    const turns: ITurn[] = [];
    function at(
      f: IAutoMovieMotionHumanFrame.IFloor,
      x: number,
      z: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return {
        ankle: f.point({ x, y: 0, z }),
        rotation: HumanFootRotation(f.yaw, 0),
      };
    }
    function step(
      count: number,
      place: IAutoMovieMotionHumanFoot.IPlacement,
      hold?: (t: number) => IAutoMovieMotionHumanFoot.IPlacement,
    ): IAutoMovieMotionHumanDanceFootKey {
      return {
        time: beats.at(count),
        leave: Infinity,
        place,
        bears: true,
        clearance: lift,
        ...(hold === undefined ? {} : { hold }),
      };
    }
    for (let r: number = 0; r < repeats; r++) {
      const c: number = 8 * r;
      const f: IAutoMovieMotionHumanFrame.IFloor = frame;
      asked.right.push(step(c + 1, at(f, -half - d, 0)));
      asked.left.push(step(c + 2, at(f, -half - 1.25 * d, behind)));
      asked.right.push(step(c + 3, at(f, -half - 2 * d, 0)));
      asked.left.push(step(c + 4, at(f, half - 2 * d, 0)));
      asked.left.push(step(c + 5, at(f, half - d, 0)));
      asked.right.push(step(c + 6, at(f, half - 0.75 * d, behind)));
      // The left foot comes home and turns a quarter on its ball through the
      // last count, the right closing beside it in the turned frame.
      const home: IAutoMovieMotionHumanFoot.IPlacement = at(f, half, 0);
      const turnStart: number = beats.at(c + 7);
      const turnEnd: number = beats.at(c + 8);
      const span: number = turnEnd - turnStart;
      turns.push({ start: turnStart, end: turnEnd, yaw: f.yaw });
      const ball: IAutoMovieVector3 = prepareHumanFootPoint(
        body,
        "left",
        "ball",
      )()(home);
      asked.left.push(
        step(
          c + 7,
          home,
          (t: number): IAutoMovieMotionHumanFoot.IPlacement => {
            const s: number = share(
              Math.max(0, Math.min(1, (t - turnStart) / span)),
            );
            return s <= 0
              ? home
              : pivot(
                  ball,
                  f.yaw + 90 * s,
                  -PIVOT * Math.sin(Math.PI * s),
                  PIVOT * Math.sin(Math.PI * s),
                );
          },
        ),
      );
      const next: IAutoMovieMotionHumanFrame.IFloor =
        AutoMovieMotionHumanFrame.floor(origin, f.yaw + 90);
      // The turned frame keeps the member's own centre, so every member
      // turns about its place and the rows keep their spacing whatever the
      // bodies; the pivoting left foot meets its turned place at its next step.
      asked.right.push(step(c + 8, at(next, -half, 0)));
      frame = next;
    }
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
    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.prepareFrom(
      body,
    )({}, { shoulder: 10, raise: 15, elbow: 40 }).joints;
    return {
      end: end,
      left: keys.left,
      right: keys.right,
      // The hips ride over the feet; the caller sets them (`DanceFootwork.over`).
      hips: (): IAutoMovieVector3 => origin,
      yaw: (t: number): number => {
        let yaw: number = posture.yaw;
        for (const turn of turns)
          if (t >= turn.end) yaw = turn.yaw + 90;
          else if (t > turn.start)
            yaw =
              turn.yaw + 90 * share((t - turn.start) / (turn.end - turn.start));
        return yaw;
      },
      joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
      instants: [],
    };
  }

  /*
   * One repeat's quarter turn.
   */
  interface ITurn {
    /*
     * When it starts, action seconds.
     */
    start: number;

    /*
     * When it ends.
     */
    end: number;

    /*
     * The heading before it, degrees.
     */
    yaw: number;
  }

  /*
   * The entry stance's key.
   */
  function stood(
    entry: IAutoMovieMotionHumanEntryState,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanDanceFootKey {
    return {
      time: 0,
      leave: Infinity,
      place: {
        ankle: entry.feet[side].ankle,
        rotation: entry.feet[side].rotation,
      },
      bears: true,
      clearance: 0,
    };
  }
}
