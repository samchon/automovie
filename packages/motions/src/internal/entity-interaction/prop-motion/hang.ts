import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSheath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { hangProp } from "../hangProp";

/**
 * Where a carrier hangs at its wearer's hip, read from that wearer's own
 * body, so one authored hang fits a narrow and a broad pelvis alike.
 *
 * The mouth stands on the belt line, out to the side turned ahead, beyond the
 * pelvis's colliders by the room. Use the result as the prop's `worn` frame.
 * Skill and seed change nothing. No refusal.
 *
 * @param body The wearer.
 * @param hang The hip, the belt line, the direction, the room, the carrier's
 *   mouth and its turn.
 * @returns The carrier's frame in the hips' posed frame.
 */
export function hang(
  body: Pick<IAutoMovieMotionHumanBody, "profile">,
  hang: IAutoMovieMotionHumanSheath.IHang,
): IAutoMovieRigidTransform {
  return hangProp(body, hang);
}
