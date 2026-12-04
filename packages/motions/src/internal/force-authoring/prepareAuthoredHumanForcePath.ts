import type { IHumanForceExchangeThrow } from "../force-exchange/IHumanForceExchangeThrow";
import type { IAutoMovieMotionHumanTurnHumanPosture, IAutoMovieRigidTransform } from "@automovie/interface";
import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";

/**
 * Where the thrown body is at a second of the action.
 */
export function prepareAuthoredHumanForcePath(
  thrown: IHumanForceExchangeThrow,
  broken: number,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => {
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnHumanPosture(thrown.posture(t - broken));
    return { position: turned.position, rotation: turned.rotation };
  };
}
