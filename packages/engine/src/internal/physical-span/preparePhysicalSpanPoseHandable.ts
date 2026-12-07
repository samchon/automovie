import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieEnginePhysicalSpanPose } from "../../physics/AutoMovieEnginePhysicalSpanPose";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { preparePhysicalSpanPoseAdmissible } from "./preparePhysicalSpanPoseAdmissible";

/** Prepare the body's actual poses to be judged by `prepareAdmissible`. */
export function preparePhysicalSpanPoseHandable(
  bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "bones" | "segments">,
  body: AutoMovieEnginePhysicalSpanPose.IBody,
  at: number,
): () => boolean {
  const segments: readonly AutoMovieEngineXpbdBody[] | undefined =
    bound.segments?.[at];
  const limit: number | undefined = body.handoffLimits?.maximumLinearError;
  if (!segments || limit === undefined) return (): boolean => true;
  const admissible: (
    poses: readonly (IAutoMovieRigidTransform | undefined)[],
  ) => boolean = preparePhysicalSpanPoseAdmissible(
    body.profile.joints,
    bound.bones[at]!,
    limit,
  );
  return (): boolean =>
    admissible(
      segments.map(
        (rigid: AutoMovieEngineXpbdBody): IAutoMovieRigidTransform => ({
          position: rigid.translation(),
          rotation: rigid.rotation(),
        }),
      ),
    );
}
