import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypePuttingGreen } from "@automovie/archetypes";

import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanSport,
  AutoMovieMotionHumanThrowing,
} from "@automovie/motions";

import { stockBallRadius } from "./stockBallRadius";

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

/** The drive and putt's fixed lateral lines and initial ball placements. */
export const DRIVE_BALL: IAutoMovieVector3 = { x: -0.92, y: 0.0214, z: 0.62 };
/** The open cup sits entirely above the stage floor. */
export const GREEN_TOP: number = AutoMovieArchetypePuttingGreen.CUP_DEPTH + 0.02;
export const PUTT_BALL: IAutoMovieVector3 = { x: 2.4, y: GREEN_TOP, z: 1.5 };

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

/** Build the baseball pitch, contact and fielding marks in one compiler session. */
export function prepareBaseballImpact(compiler?: AutoMovieCompiler): IBaseballImpact {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    const radius: number = stockBallRadius("baseball", session);
    const pitchResult = session.motion.ballistic({
      from: RELEASE,
      to: PLATE,
      speed: 14,
      constraint: "total",
    });
    if (!pitchResult.success)
      throw new Error(pitchResult.errors.map((error) => error.reason).join("\n"));
    const pitch = pitchResult.value;
    const catchResult = session.motion.ballistic({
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
        ball: "baseball",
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
        ball: "baseball",
        tool: "bat",
        hand: "right",
        support: SUPPORT,
        target: contact("baseball", PLATE, radius, BAT_NORMAL, BAT_TANGENT),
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
              position: AutoMovieGeometryVector3.addScaled(
                PLATE,
                AutoMovieGeometryVector3.normalize(BAT_NORMAL),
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

/** Build the golf drive and putt contact targets in one compiler session. */
export function prepareGolfImpact(compiler?: AutoMovieCompiler): IGolfImpact {
  const radius: number = stockBallRadius("golf", compiler);
  return {
    drive: {
      kind: "golfDrive",
      tool: "driver",
      ball: "golfBall",
      hand: "right",
      support: SUPPORT,
      target: contact(
        "golfBall",
        { ...DRIVE_BALL, y: DRIVE_BALL.y + radius },
        radius,
        { x: 1, y: 0.22, z: 0 },
        ACROSS_CLUB,
      ),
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
      ball: "puttBall",
      hand: "right",
      support: SUPPORT,
      target: contact(
        "puttBall",
        { ...PUTT_BALL, y: PUTT_BALL.y + radius },
        radius,
        { x: 1, y: 0, z: 0 },
        ACROSS_CLUB,
      ),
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

/** Place the working face one radius behind the ball's displayed centre. */
function contact(
  ball: string,
  centre: IAutoMovieVector3,
  ballRadius: number,
  normal: IAutoMovieVector3,
  tangent: IAutoMovieVector3,
): IAutoMovieMotionFrameTarget {
  const { rotation } = AutoMovieGeometryTransform.facing(centre, normal, tangent);
  const guide: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: AutoMovieGeometryVector3.add(centre, normal), rotation },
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
      position: { x: 0, y: -ballRadius, z: 0 },
      rotation: UPRIGHT,
    },
  };
}
