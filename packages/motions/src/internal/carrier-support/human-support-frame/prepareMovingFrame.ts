import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanContactWindowPersonSupport,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { isHumanMissing } from "../../human-performance-reading/isHumanMissing";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { personContactSupport } from "../../law/personContactSupport";
import type { IAtContext as IHumanSupportFrameAtContext } from "./IAtContext";

/** Bind the support once and locate any missing subject at the requested second. */
export function prepareMovingFrame(
  context: IHumanSupportFrameAtContext,
  support: MovingSupport,
): (t: number) => Frame {
  try {
    return bind(context, support);
  } catch (error: unknown) {
    if (
      !isHumanMissing(error, support.kind === "prop" ? "prop" : "performer", support.subject)
    )
      throw error;
    return (t: number): Frame => refuseHumanMotion(error, t);
  }
}

type MovingSupport =
  | IAutoMovieMotionHumanContactWindowPropSupport
  | IAutoMovieMotionHumanContactWindowPersonSupport;

type Frame = IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, IAutoMovieRigidTransform | null>;

/** Place a prop or person support at its film second. */
function bind(
  context: IHumanSupportFrameAtContext,
  support: MovingSupport,
): (t: number) => Frame {
  if (support.kind === "prop") {
    const reader: ReturnType<IHumanSupportFrameAtContext["prop"]> =
      context.prop(support.subject);
    const point: string | undefined = support.point;
    const siteAt: ReturnType<NonNullable<typeof reader.prepareSite>> | undefined =
      point === undefined ? undefined : reader.prepareSite?.(point);
    if (siteAt !== undefined) return siteAt;
    return (
      t: number,
    ): IAutoMovieResult.ISuccess<IAutoMovieRigidTransform, IAutoMovieMotionError> =>
      ({ success: true, value: reader.frame(t) });
  }
  const other: ReturnType<IHumanSupportFrameAtContext["performer"]> =
    context.performer(support.subject);
  const destination: ReturnType<typeof personContactSupport> =
    personContactSupport(support);
  const bone: AutoMovieHumanoidBone =
    destination.type === "bone"
      ? destination.bone
      : other.body.surfaces.regions[destination.region].bone;
  const index: number = AutoMovieCoreBoneIndex[bone];
  const bones: (t: number) => IAutoMovieResolvedBones = other.prepareBones();
  return (
    t: number,
  ): IAutoMovieResult.ISuccess<IAutoMovieRigidTransform, IAutoMovieMotionError> => {
    const posed: IAutoMovieResolvedBone = bones(t)[index]!;
    return { success: true, value: AutoMovieCoreRigidTransform.bone(posed) };
  };
}
