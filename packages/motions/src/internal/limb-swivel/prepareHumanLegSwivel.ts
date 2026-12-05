import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The swivel readers of the leg's hinged chain, prepared once from its fixed
 * rest data: the reader of a root frame's targets and the reader of a posed
 * root's swivel.
 */
export function prepareHumanLegSwivel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): {
  prepared: (
    upper: IAutoMovieHingedChainGeometry["upper"],
  ) => IAutoMovieHingedArmSwivel.IPrepared;
  read: (
    root: IAutoMovieHingedChainGeometry["upper"],
    target: IAutoMovieVector3,
    upper: IAutoMovieQuaternion,
    theta: number,
  ) => number;
} {
  const rest: IAutoMovieMotionHumanBody["chains"]["leftLeg"] =
    body.chains[side === "left" ? "leftLeg" : "rightLeg"];
  if (rest === undefined)
    return {
      prepared: (): never => {
        throw new Error(`The rig has no ${side} leg chain`);
      },
      read: (): never => {
        throw new Error(`The rig has no ${side} leg chain`);
      },
    };
  const chain: AutoMovieEngineHingedArmSwivel.IChain = {
    midOffset: rest.lowerOffset,
    midRest: rest.lowerRotation,
    endOffset: rest.effectorOffset,
    hinge: rest.hinge,
  };
  return {
    prepared: AutoMovieEngineHingedArmSwivel.prepare(chain),
    read: AutoMovieEngineHingedArmSwivel.prepareRead(chain),
  };
}
