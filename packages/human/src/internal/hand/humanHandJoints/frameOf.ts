import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandFrame } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanHandVector } from "../../../generation/AutoMovieHumanHandVector";

export function frameOf(
  crease: AutoMovieVector3Tuple,
  mcps: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanHandFrame {
  const along: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(mcps[2]!, crease),
  );
  const across_: AutoMovieVector3Tuple = AutoMovieHumanHandVector.across(
    AutoMovieEngineSolidVector.sub(mcps[1]!, mcps[4]!),
    along,
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    across_,
    along,
  );
  return {
    along,
    across: across_,
    palmar:
      AutoMovieEngineSolidVector.dot(palmar, [
        ...AutoMovieHumanArmPrior.PRIOR.hand.through,
      ]) >= 0
        ? palmar
        : AutoMovieEngineSolidVector.scale(palmar, -1),
  };
}
