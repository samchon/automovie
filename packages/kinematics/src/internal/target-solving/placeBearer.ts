import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { linkFrame } from "../least-work/linkFrame";
import type { IPasses } from "../leg-solving/IPasses";
import type { IHung } from "./IHung";

/** Where a bearing link stands in a pose, or `null` without a place. What a sweep cannot place is told by the solve. */
export function placeBearer(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  sweepTree: IPasses["sweepTree"],
  pose: IAutoMovieResolvedPose,
  { body, link }: IHung["on"],
): IAutoMovieRigidTransform | null {
  const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
    (one) => one.body === body,
  );
  if (own === undefined) return null;
  const swept = sweepTree({
    rig: bodies[body]!.rig,
    pose: own,
    want: { links: Int32Array.of(link) },
  });
  return swept.success ? linkFrame(swept.value.frames, link) : null;
}
