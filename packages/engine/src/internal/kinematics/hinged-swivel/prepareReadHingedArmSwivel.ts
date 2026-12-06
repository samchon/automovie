import type { IAutoMovieHingedChainGeometry, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { inverse, multiply, rotateVector } from "../../rotation/quaternion";
import { normalize, subtract } from "../../vectors/vector3";
import type { IAimedHingedSwivel } from "./IAimedHingedSwivel";
import type { IAimedHingedSwivelResult } from "./IAimedHingedSwivelResult";
import type { IHingedArmSwivelChain } from "./IHingedArmSwivelChain";
import { prepareAimedHingedSwivel } from "./prepareAimedHingedSwivel";

export function prepareReadHingedArmSwivel(
  chain: IHingedArmSwivelChain,
): (
  root: IAutoMovieHingedChainGeometry["upper"],
  target: IAutoMovieVector3,
  upper: IAutoMovieQuaternion,
  theta: number,
) => number {
  const aimed: IAimedHingedSwivel = prepareAimedHingedSwivel(
    chain,
    normalize(chain.hinge),
  );
  return (
    root: IAutoMovieHingedChainGeometry["upper"],
    target: IAutoMovieVector3,
    upper: IAutoMovieQuaternion,
    theta: number,
  ): number => {
    const { line, aim }: IAimedHingedSwivelResult = aimed(
      theta,
      rotateVector(
        inverse(root.worldRotation),
        subtract(target, root.worldPosition),
      ),
    );
    const rest: IAutoMovieQuaternion = multiply(
      inverse(aim),
      upper,
    );
    const along: number = rest.x * line.x + rest.y * line.y + rest.z * line.z;
    const degrees: number = (2 * Math.atan2(along, rest.w) * 180) / Math.PI;
    return degrees > 180
      ? degrees - 360
      : degrees <= -180
        ? degrees + 360
        : degrees;
  };
}
