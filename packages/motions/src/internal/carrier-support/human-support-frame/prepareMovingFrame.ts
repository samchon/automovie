import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanContactWindowPersonSupport,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { personContactSupport } from "../../law/personContactSupport";
import type { IAtContext as IHumanSupportFrameAtContext } from "./IAtContext";

/** Place a prop or person support at its film second. */
export function prepareMovingFrame(
  context: IHumanSupportFrameAtContext,
  support:
    | IAutoMovieMotionHumanContactWindowPropSupport
    | IAutoMovieMotionHumanContactWindowPersonSupport,
): (t: number) => IAutoMovieRigidTransform {
  if (support.kind === "prop") {
    const reader: ReturnType<IHumanSupportFrameAtContext["prop"]> =
      context.prop(support.subject);
    const point: string | undefined = support.point;
    const siteAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
      point === undefined ? undefined : reader.prepareSite?.(point);
    return (t: number): IAutoMovieRigidTransform => siteAt?.(t) ?? reader.frame(t);
  }
  const other: ReturnType<IHumanSupportFrameAtContext["performer"]> =
    context.performer(support.subject);
  const destination: ReturnType<typeof personContactSupport> =
    personContactSupport(support);
  const bone: AutoMovieHumanoidBone =
    destination.type === "bone"
      ? destination.bone
      : other.body.surfaces.regions[destination.region].bone;
  const index: number = AutoMovieEngineBoneIndex[bone];
  const bones: (t: number) => IAutoMovieResolvedBones = other.prepareBones();
  return (t: number): IAutoMovieRigidTransform => {
    const posed: IAutoMovieResolvedBone = bones(t)[index]!;
    return AutoMovieEngineRigidTransform.bone(posed);
  };
}
