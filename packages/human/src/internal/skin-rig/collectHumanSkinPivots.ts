import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanHumanoid } from "../model/IHumanHumanoid";
import type { IHumanSkinPivot } from "../skin-weights/IHumanSkinPivot";

/**
 * List the joints from which a carrier moves several branches, such as the toes of a foot.
 *
 * A branch starts at a joint whose parent has another carrier, and runs through the joints that
 * follow it to the measured tip. A carrier with one branch needs no pivot beside itself.
 */
export function collectHumanSkinPivots(
  joints: IHumanHumanoid["joints"],
  chart: (point: IAutoMovieVector3) => IAutoMovieVector3,
): readonly IHumanSkinPivot[] {
  const place = (
    [x, y, z]: Readonly<AutoMovieVector3Tuple>,
  ): IAutoMovieVector3 => chart({ x, y, z });
  // Joint order is parent first. A carrier needs independent pivots only
  // when more than one joint enters it from a different carrier.
  const carriers = new Map<string, string>();
  const count = new Map<string, number>();
  for (const { bone, parent, carrier } of joints) {
    carriers.set(bone, carrier);
    if (parent !== null && carriers.get(parent) !== carrier)
      count.set(carrier, (count.get(carrier) ?? 0) + 1);
  }
  const paths = new Map<string, IAutoMovieVector3[]>();
  const pivots: IHumanSkinPivot[] = [];
  for (const joint of joints) {
    const { bone, parent, carrier } = joint;
    if (parent === null || (count.get(carrier) ?? 0) < 2) continue;
    const above = carriers.get(parent)!;
    let path: IAutoMovieVector3[] | undefined;
    if (above !== carrier) {
      path = [];
      pivots.push({ bone, carrier, parent: above, path });
    } else {
      path = paths.get(parent);
      if (!path) continue;
    }
    paths.set(bone, path);
    path.push(place(joint.position));
    if (joint.tip) path.push(place(joint.tip));
  }
  return pivots;
}
