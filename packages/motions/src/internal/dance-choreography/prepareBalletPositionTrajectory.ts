import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallet,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";

import { balletPositionsFeet } from "./balletPositionsFeet";
import { danceGrooveSetupEnd } from "./danceGrooveSetupEnd";
import { prepareBalletPositionsRisen } from "./prepareBalletPositionsRisen";
import { balletPositionsHips } from "./balletPositionsHips";
import { balletPositionsDrop } from "./balletPositionsDrop";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/**
 * The trajectory of a position: into it before the first beat, then the movement
 * on alternate beats.
 * Parameter context: The action's context.
 * Parameter beats: The beat clock, one beat more than the movement's.
 * Parameter turnout: Each foot's turn out, degrees.
 * Returns: The trajectory.
 */
export function prepareBalletPositionTrajectory(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallet.IParams>,
  beats: IAutoMovieMotionHumanDanceBeats,
  turnout: number,
): IAutoMovieMotionHumanDanceTrajectory {
  const p: IAutoMovieMotionHumanBallet.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const movement: IAutoMovieMotionHumanBallet.Movement = p.movement ?? "plie";
  const front: AutoMovieHumanSide = p.side ?? "right";
  const back: AutoMovieHumanSide = front === "left" ? "right" : "left";
  const placed: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = balletPositionsFeet(context, p.position ?? 1, turnout, front);
  const first: number = beats.at(1);
  const arrive: number = danceGrooveSetupEnd(beats);
  const end: number = beats.at(beats.count) + beats.period;

  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // The movement's ratio: 1 on even beats, 0 on odd ones and at the end.
  function ratio(t: number): number {
    if (movement === "hold" || t <= arrive) return 0;
    const k: number = Math.min(
      beats.count,
      Math.floor((t - first) / beats.period) + 1,
    );
    const from: number = k % 2 === 0 ? 1 : 0;
    const at: number = beats.at(k);
    const next: number = k + 1 <= beats.count ? beats.at(k + 1) : end;
    const to: number = k + 1 <= beats.count ? ((k + 1) % 2 === 0 ? 1 : 0) : 0;
    return from + (to - from) * share(Math.min(1, (t - at) / (next - at)));
  }
  function key(
    side: AutoMovieHumanSide,
    at: number,
  ): IAutoMovieMotionHumanDanceFootKey {
    const risen: ReturnType<typeof prepareBalletPositionsRisen> | undefined =
      movement === "releve"
        ? prepareBalletPositionsRisen(body, side, placed[side])
        : undefined;
    return {
      time: at,
      leave: end,
      place: placed[side],
      bears: true,
      clearance: 0.03 * body.measure.stature,
      ...(risen === undefined
        ? {}
        : {
            hold: (t: number): IAutoMovieMotionHumanFoot.IPlacement =>
              risen(ratio(t)),
          }),
    };
  }
  function stood(
    side: AutoMovieHumanSide,
    leave: number,
  ): IAutoMovieMotionHumanDanceFootKey {
    return {
      time: 0,
      leave,
      place: {
        ankle: context.entry.feet[side].ankle,
        rotation: context.entry.feet[side].rotation,
      },
      bears: true,
      clearance: 0,
    };
  }
  const standing: IAutoMovieVector3 = balletPositionsHips(body, entry);
  const rise: number =
    prepareBalletPositionsRisen(body, front, placed[front])(1).ankle.y -
    placed[front].ankle.y;
  const depth: number = balletPositionsDrop(body);
  const ankles: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    placed.left.ankle,
    placed.right.ankle,
  )(0.5);
  const entered: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    context.entry.feet.left.ankle,
    context.entry.feet.right.ankle,
  )(0.5);
  const crossing: (moved: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(entered, ankles);
  const arms: IAutoMovieMotionHumanPosture["joints"] = prepareExerciseKeyFrom(
    body,
  )({}, { shoulder: 25, raise: 20, elbow: 35 }).joints;
  const frontKeys: IAutoMovieMotionHumanDanceFootKey[] = [
    stood(front, 0.05 * arrive),
    key(front, 0.45 * arrive),
  ];
  const backKeys: IAutoMovieMotionHumanDanceFootKey[] = [
    stood(back, 0.55 * arrive),
    key(back, 0.95 * arrive),
  ];
  return {
    end: end,
    left: front === "left" ? frontKeys : backKeys,
    right: front === "left" ? backKeys : frontKeys,
    hips: (t: number): IAutoMovieVector3 => {
      const moved: number = share(Math.min(1, t / arrive));
      const over: IAutoMovieVector3 = crossing(moved);
      const m: number = ratio(t);
      return {
        x: standing.x + over.x - entered.x,
        y:
          standing.y +
          (movement === "plie"
            ? -depth * m
            : movement === "releve"
              ? rise * m
              : 0),
        z: standing.z + over.z - entered.z,
      };
    },
    yaw: (): number => entry.yaw,
    joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
    instants: [{ name: "position", time: arrive }],
  };
}
