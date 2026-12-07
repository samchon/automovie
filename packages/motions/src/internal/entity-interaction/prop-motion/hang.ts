import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSheath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { hangProp } from "../hangProp";

/**
 * Where a carrier hangs at its wearer's hip, read from that wearer's own
 * body, so one authored hang fits a narrow and a broad pelvis alike.
 */
export function hang(
  body: Pick<IAutoMovieMotionHumanBody, "profile">,
  hang: IAutoMovieMotionHumanSheath.IHang,
): IAutoMovieRigidTransform {
  return hangProp(body, hang);
}
