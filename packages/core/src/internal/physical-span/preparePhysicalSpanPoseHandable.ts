import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieCorePhysicalSpanPose } from "../../physics/dynamics/AutoMovieCorePhysicalSpanPose";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import { preparePhysicalSpanPoseAdmissible } from "./preparePhysicalSpanPoseAdmissible";

/** Prepare the body's actual poses to be judged by `prepareAdmissible`. */
export function preparePhysicalSpanPoseHandable(
  bound: Pick<IAutoMovieCorePhysicalBinding, "ids" | "bones" | "segments">,
  body: AutoMovieCorePhysicalSpanPose.IBody,
  at: number,
): () => boolean {
  const segments: readonly AutoMovieCoreXpbdBody[] | undefined =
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
        (rigid: AutoMovieCoreXpbdBody): IAutoMovieRigidTransform => ({
          position: rigid.translation(),
          rotation: rigid.rotation(),
        }),
      ),
    );
}
