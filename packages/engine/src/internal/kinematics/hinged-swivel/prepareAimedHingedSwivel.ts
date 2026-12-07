import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareAxisAngle, rotateVector } from "../../rotation/quaternion";
import { shortestArcBetween } from "../../rotation/shortestArcBetween";
import { add, normalize } from "../../vectors/vector3";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import type { IAimedHingedSwivel } from "./IAimedHingedSwivel";
import type { IAimedHingedSwivelResult } from "./IAimedHingedSwivelResult";
import type { IHingedArmSwivelChain } from "./IHingedArmSwivelChain";

export function prepareAimedHingedSwivel(chain: IHingedArmSwivelChain, hinge: IAutoMovieVector3): IAimedHingedSwivel {
  const bent: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(hinge);
  return (theta: number, goal: IAutoMovieVector3): IAimedHingedSwivelResult => {
    const lower: IAutoMovieQuaternion = bent(theta * RAD2DEG);
    const mid: IAutoMovieVector3 = add(
      chain.midOffset,
      rotateVector(
        chain.midRest,
        rotateVector(lower, chain.endOffset),
      ),
    );
    return {
      lower,
      line: normalize(mid),
      aim: shortestArcBetween(mid, goal),
    };
  };
}
