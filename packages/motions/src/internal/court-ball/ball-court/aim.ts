import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanCustody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "../../reference-frames/IDENTITY";
import type { BallCourtInstant } from "../BallCourtInstant";
import type { IBallCourtSphere } from "../IBallCourtSphere";
import type { Kind } from "./Kind";
import { PHRASES } from "./PHRASES";

/**
 * Where the released ball goes. A pass, a shot or a throw passes the aim
 * point the phrase's flight seconds after the release (a bounce pass's centre
 * one radius above its floor point), exactly: the launch's tolerance is 0. A
 * dribble's push sends the ball straight down hard enough that its rebound
 * comes back to the hand: from e² (v² + 2 g d) = 2 g d over the held centre's
 * drop d to the floor, v = √(2 g d (1 / e² − 1)); a ball that declares no
 * restitution takes the provisional push of 1.3 √(g arm).
 */
export function aim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ball: IBallCourtSphere,
  kind: Kind,
  row: (typeof PHRASES)[Kind],
  target: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanCustody.IAim<BallCourtInstant> {
  if (kind === "dribbleRelease" || target === undefined) {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const point: IAutoMovieVector3 = ball.reader.frame(context.offset).position;
    const drop: number = point.y + ball.sphere.centre.y - ball.sphere.radius;
    const restitution: number | undefined = ball.reader.prop.body?.restitution;
    const arm: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    const push: number =
      restitution !== undefined && restitution > 0 && restitution < 1
        ? Math.sqrt(2 * g * drop * (1 / restitution ** 2 - 1))
        : 1.3 * Math.sqrt(g * arm);
    return { type: "velocity", velocity: { x: 0, y: -push, z: 0 } };
  }
  return {
    type: "target",
    target: {
      type: "world",
      transform: {
        position:
          kind === "bouncePass"
            ? { ...target, y: target.y + ball.sphere.radius }
            : target,
        rotation: IDENTITY,
      },
    },
    duration: context.params.flightDuration ?? row.flight,
    tolerance: 0,
  };
}
