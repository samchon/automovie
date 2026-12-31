import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { readHold } from "../contact-resting/readHold";
import { locateStatement } from "../finding-placing/locateStatement";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { carryMotion } from "../frame-moving/carryMotion";
import { invertMotion } from "../frame-moving/invertMotion";
import { keptDirections } from "../frame-moving/keptDirections";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { relativeTo } from "../frame-moving/relativeTo";
import { restMotion } from "../frame-moving/restMotion";
import type { IPasses } from "../leg-solving/IPasses";
import { borderSpeed } from "../schedule-setting/borderSpeed";

/**
 * Put every body that one relation places whole onto its holder, a holder before what it
 * holds. No solve is needed: the place is a product of three known frames. On the outer side of the border of
 * the relation the body has the speed with which it is stated to come or to go.
 *
 * @param pose Every body, with the holders where they are now.
 */
export function placeCarried(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly seconds: Float64Array;
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly carried: readonly IAutoMovieResolvedOrder.ICarried[];
  readonly kept: readonly AutoMovieKinematicsPoseSolve.IKept[];
  readonly pose: IAutoMovieResolvedPose;
}): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const { passes, staging, reads, kept, seconds } = props;
  let pose: IAutoMovieResolvedPose = props.pose;
  for (const { body, statement } of props.carried) {
    const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
      (one) => one.body === body,
    );
    if (own === undefined) continue;
    const had: IAutoMovieStagingResult<Float64Array | null> = keptDirections({
      passes,
      staging,
      reads,
      relation: statement,
      kept,
    });
    if (!had.success) return had;
    const hold: ReturnType<typeof readHold> = readHold(
      staging,
      seconds,
      statement,
      had.value,
    );
    if (hold === null)
      return {
        success: false,
        value: null,
        errors: [
          stagingFinding({
            kind: "missing",
            segments: [...locateStatement(staging.staging.statements, staging.statements[statement]!.address), "hold"],
            value: staging.bodies[body]!.id,
            expected: "A hold whose six numbers are known",
            reason: `${staging.bodies[body]!.id} is carried at numbers that are known at no second.`,
            fix: "Hold it at numbers, or at keys whose moments come.",
          }),
        ],
      };
    const frames = staging.statements[statement]!.frames;
    const first: boolean = frames[0]!.type === "fixed" &&
      frames[0]!.body === body;
    const readingPose: IAutoMovieResolvedPose =
      own.velocity === null && own.rates !== null
        ? {
            bodies: pose.bodies.map((one) =>
              one === own ? { ...own, velocity: ZERO_VELOCITY } : one,
            ),
          }
        : pose;
    const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn(
      {
        passes,
        staging,
        pose: readingPose,
        frames: first ? [frames[1]!, frames[0]!] : [frames[0]!, frames[1]!],
        relations: [],
      },
    );
    if (!placed.success) return placed;
    const [holder, mine] = placed.value as readonly [
      AutoMovieKinematicsFrameReading.IPlaced,
      AutoMovieKinematicsFrameReading.IPlaced,
    ];
    const held: IMoving = closing(
      hold.at(props.second, props.side),
      borderSpeed(
        staging.statements[statement]!,
        seconds,
        props.second,
        props.side,
      ),
    );
    const target: IMoving = carryMotion(
      {
        at: holder.at,
        velocity: holder.velocity ?? restMotion(holder.at).velocity,
      },
      first ? invertMotion(held) : held,
    );
    const invSite: IMoving = inverseSiteMotion(
      own.root,
      own.velocity ?? ZERO_VELOCITY,
      mine,
    );
    const root: IMoving = carryMotion(target, invSite);
    pose = {
      bodies: pose.bodies.map((one) =>
        one === own ? { ...own, root: root.at, velocity: holder.velocity === null ? null : root.velocity } : one,
      ),
    };
  }
  return { success: true, value: pose };
}

const ZERO_VELOCITY: IMoving["velocity"] = {
  linear: { x: 0, y: 0, z: 0 },
  angular: { x: 0, y: 0, z: 0 },
};

/**
 * Inverse instantaneous object-local site motion `S(t)^-1` (the body root as seen
 * from its own held site `mine`), preserving `-R s'` and `-R omega_S` when `mine`
 * rides a moving link or form follower.
 */
function inverseSiteMotion(
  root: IAutoMovieResolvedPose.IBody["root"],
  rootVelocity: IMoving["velocity"],
  mine: AutoMovieKinematicsFrameReading.IPlaced,
): IMoving {
  const at = relativeTo(mine.at, root);
  if (mine.velocity === null) return restMotion(at);
  const back = AutoMovieGeometryQuaternion.inverse(mine.at.rotation);
  const inward = (one: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(back, one);
  const dp: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    root.position,
    mine.at.position,
  );
  const carried: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(mine.velocity.angular, dp),
    AutoMovieGeometryMath.radians(1),
  );
  return {
    at,
    velocity: {
      linear: inward(
        AutoMovieGeometryVector3.subtract(
          AutoMovieGeometryVector3.subtract(
            rootVelocity.linear,
            mine.velocity.linear,
          ),
          carried,
        ),
      ),
      angular: inward(
        AutoMovieGeometryVector3.subtract(
          rootVelocity.angular,
          mine.velocity.angular,
        ),
      ),
    },
  };
}

/** A held place whose second frame also goes along the normal of the first one. */
function closing(
  { at, velocity: { linear, angular } }: IMoving,
  speed: number | null,
): IMoving {
  return {
    at,
    velocity: {
      linear: speed === null ? linear : { ...linear, y: linear.y + speed },
      angular,
    },
  };
}
