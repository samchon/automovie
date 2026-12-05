import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMovieMotionHumanBallPlayDisc } from "@automovie/interface";

/**
 * The scoring gate of a placed prop's published circular opening for a whole
 * ball. The opening states its centre, its +Y normal out of the side a ball
 * enters from and the clear radius inside its material. The gate credits a
 * passage from that side, against +Y, and a ball's centre inside its disc
 * clears the rim with its whole sphere. A grasp site, a cup or any other
 * role is no opening, and a ball wider than the opening cannot score.
 * Parameter opening: The prop's `circular-aperture` affordance.
 * Parameter frame: The prop's world frame.
 * Parameter ball: The ball's sphere radius, metres.
 * Returns: The disc gate for the ball's centre.
 * When the affordance is not a circular aperture with a radius, or the ball
 * does not fit through it.
 */
export function opening(
  opening: IAutoMovieAffordance,
  frame: IAutoMovieRigidTransform,
  ball: number,
): IAutoMovieMotionHumanBallPlayDisc {
  if (opening.kind !== "circular-aperture" || opening.radius === undefined)
    throw new RangeError(
      `${opening.id} is a ${opening.kind}, not a circular opening a ball scores through`,
    );
  const radius: number = opening.radius - ball;
  if (radius <= 0)
    throw new RangeError(
      `a ${(2 * ball).toFixed(3)} m ball does not fit through ${opening.id}'s ${(2 * opening.radius).toFixed(3)} m clear opening`,
    );
  return {
    kind: "disc",
    centre: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        opening.frame.translation,
      ),
    ),
    normal: AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          opening.frame.rotation,
        ),
        { x: 0, y: -1, z: 0 },
      ),
    ),
    radius,
  };
}
