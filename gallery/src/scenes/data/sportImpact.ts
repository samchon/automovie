import { AutoMovieCompiler } from "@automovie/compiler";

import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanSport,
  AutoMovieMotionHumanThrowing,
} from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { ballRadius } from "./ballRadius";
import { sceneFrame } from "./sceneFrame";

const ACROSS_CLUB: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const SUPPORT: AutoMovieMotionHumanSport.IImplementImpact["support"] = {
  site: "supportGrip",
  freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
};

/** The scene's actual pitch, aimed from its release to the plate mark. */
const RELEASE: IAutoMovieVector3 = { x: 0.18, y: 1.53, z: 5.65 };
const PLATE: IAutoMovieVector3 = { x: 0.24, y: 1.05, z: 0.63 };
const BAT_NORMAL: IAutoMovieVector3 = { x: -0.3, y: 0, z: 1 };
// Roll about the impact normal so the handle rises toward the hands at
// address. The strike frame's +Z points from the barrel toward the knob.
const BAT_TANGENT: IAutoMovieVector3 = { x: -0.4, y: 1, z: -0.12 };
const BAT_TRAVEL: number = 0.27;

// Drive the ball into the turf. With a 1.05 m plate crossing and 0.34
// restitution, it rises to glove height on the first hop.
const GROUND_DRIVE: IAutoMovieVector3 = { x: -6.1, y: -8.5, z: 20.7 };

/** Seconds from impact to the fielding crouch, just past the first hop's apex. */
export const GROUND_CATCH_TIME: number = 0.47;

export interface IBaseballImpact {
  pitchAirTime: number;
  pitch: AutoMovieMotionHumanThrowing.IThrow;
  groundCatch: Pick<IAutoMovieVector3, "x" | "z">;
  hit: AutoMovieMotionHumanSport.IDrivenHit;
}

export interface IGolfImpact {
  drive: AutoMovieMotionHumanSport.IDrivenHit;
  putt: AutoMovieMotionHumanSport.IPutt;
}

/**
 * Build the baseball pitch, contact and fielding marks in one compiler session.
 *
 * @param ball The ball as the scene places it.
 * @param compiler The session; one of its own when absent.
 * @returns The pitch, the hit and where the first hop is caught.
 */
export function prepareBaseballImpact(
  ball: IPlaygroundComposition.IObject,
  compiler?: AutoMovieCompiler,
): IBaseballImpact {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    const radius: number = ballRadius(ball, session);
    const pitchResult = session.motion.physics.ballistic({
      from: RELEASE,
      to: PLATE,
      speed: 14,
      constraint: "total",
    });
    if (!pitchResult.success)
      throw new Error(pitchResult.errors.map((error) => error.reason).join("\n"));
    const pitch = pitchResult.value;
    const catchResult = session.motion.physics.ballistic({
      from: PLATE,
      velocity: GROUND_DRIVE,
      time: GROUND_CATCH_TIME,
    });
    if (!catchResult.success)
      throw new Error(catchResult.errors.map((error) => error.reason).join("\n"));
    const catchMark = catchResult.value.position;
    return {
      pitchAirTime: pitch.time,
      pitch: {
        side: "right",
        ball: ball.subject,
        release: {
          position: { ...RELEASE, y: RELEASE.y - radius },
          rotation: UPRIGHT,
        },
        velocity: pitch.velocity,
        deliver: 0.65,
        recover: 0.4,
        follow: 0.18,
      },
      groundCatch: { x: catchMark.x, z: catchMark.z },
      hit: {
        kind: "baseballHit",
        ball: ball.subject,
        tool: "bat",
        hand: "right",
        support: SUPPORT,
        target: contact(ball.subject, PLATE, radius, BAT_NORMAL, BAT_TANGENT),
        ready: 0.38,
        swing: 0.25,
        recovery: 0.55,
        speed: 31,
        follow: BAT_TRAVEL,
        followSeconds: 0.1,
        velocity: GROUND_DRIVE,
        // Load the barrel as far behind contact as it carries through. The long
        // trip from an upright address includes a turn that the hands never travel.
        windup: {
          target: {
            type: "world",
            transform: {
              position: sceneFrame.addScaled(
                PLATE,
                sceneFrame.normalize(BAT_NORMAL),
                -radius - BAT_TRAVEL,
              ),
              rotation: UPRIGHT,
            },
          },
        },
        turn: { backswing: -25, finish: 44, finishAfter: 0.35 },
      },
    };
  } finally {
    if (owned) session.close();
  }
}

/**
 * Build the golf drive and putt contact targets.
 *
 * @param driven The ball on the tee as the scene places it.
 * @param putted The ball on the green as the scene places it.
 * @param compiler The session to read the balls in.
 * @returns The drive and the putt.
 */
export function prepareGolfImpact(
  driven: IPlaygroundComposition.IObject,
  putted: IPlaygroundComposition.IObject,
  compiler?: AutoMovieCompiler,
): IGolfImpact {
  return {
    drive: {
      kind: "golfDrive",
      tool: "driver",
      ball: driven.subject,
      hand: "right",
      support: SUPPORT,
      target: resting(driven, { x: 1, y: 0.22, z: 0 }, compiler),
      ready: 0.6,
      swing: 0.24,
      recovery: 0.65,
      lean: 30,
      speed: 41,
      follow: 0.3,
      followSeconds: 0.1,
      velocity: { x: 58, y: 13, z: 0 },
      windup: {},
      turn: { backswing: -48, finish: 52, finishAfter: 0.4 },
    },
    putt: {
      kind: "golfPutt",
      tool: "putter",
      ball: putted.subject,
      hand: "right",
      support: SUPPORT,
      target: resting(putted, { x: 1, y: 0, z: 0 }, compiler),
      ready: 0.3,
      swing: 0.32,
      recovery: 0.45,
      lean: 32,
      speed: 1.4,
      follow: 0.14,
      followSeconds: 0.125,
      velocity: { x: 1.4, y: 0, z: 0 },
    },
  };
}

/** Place the club's face behind a ball that rests where the scene places it. */
function resting(
  ball: IPlaygroundComposition.IObject,
  normal: IAutoMovieVector3,
  compiler: AutoMovieCompiler | undefined,
): IAutoMovieMotionFrameTarget {
  const radius: number = ballRadius(ball, compiler);
  return contact(ball.subject, { x: ball.x, y: (ball.y ?? 0) + radius, z: ball.z }, radius, normal, ACROSS_CLUB);
}

/** Place the working face one radius behind the ball's displayed centre. */
function contact(
  ball: string,
  centre: IAutoMovieVector3,
  radius: number,
  normal: IAutoMovieVector3,
  tangent: IAutoMovieVector3,
): IAutoMovieMotionFrameTarget {
  const { rotation } = sceneFrame.facing(centre, normal, tangent);
  const guide: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: sceneFrame.add(centre, normal), rotation },
  };
  return {
    type: "offset",
    of: {
      type: "aimed",
      at: { type: "site", entity: ball, site: "grip" },
      toward: guide,
      roll: guide,
    },
    transform: {
      position: { x: 0, y: -radius, z: 0 },
      rotation: UPRIGHT,
    },
  };
}
