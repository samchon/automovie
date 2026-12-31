import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { clinicalOrder } from "../figure-rig/clinicalOrder";
import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import type { IClinicalFrame } from "./IClinicalFrame";

/**
 * Find the frame of a joint at the clinical zero of its angles, from axes that were measured in
 * the frame of its child in the posture of the skin.
 *
 * At rest the child stands at the neutral angles `n`. It is turned from the clinical zero by
 * `D1(n1) D2(n2) D3(n3)`, one turn carried by the other, so the frame at zero is the rest turned
 * back by all three. A later axis carries an earlier one, so in that frame an axis lies where the
 * turns after it, taken back, bring it. An axis that does not move keeps the posture of the skin
 * and takes no part.
 *
 * @param axes The axes in the frame of the child at rest.
 * @param neutral The clinical angles at rest, with the side to which each rises.
 * @param rest Turn of the child in its parent at rest.
 * @param moves Whether an axis moves.
 */
export function clinicalFrame(
  axes: IHumanJointAxes,
  neutral: IHumanRestAngles,
  rest: IAutoMovieQuaternion,
  moves: (name: ClinicalAxis) => boolean,
): IClinicalFrame {
  const order: readonly ClinicalAxis[] = clinicalOrder(axes).filter(moves);
  const directions: Map<ClinicalAxis, IAutoMovieVector3> = new Map();
  let back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
  for (const name of [...order].reverse()) {
    const own: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.normalize(axes[name]),
      neutral[name]?.sign ?? 1,
    );
    directions.set(name, AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(back), own));
    back = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.prepareAxisAngle(own)(0 - restOf(name)), back);
  }
  return {
    rotation: AutoMovieGeometryQuaternion.multiply(rest, back),
    bound: AutoMovieGeometryQuaternion.inverse(back),
    order,
    directionOf: (name) => directions.get(name)!,
    restOf,
  };

  function restOf(name: ClinicalAxis): number {
    return neutral[name]?.neutral ?? 0;
  }
}
