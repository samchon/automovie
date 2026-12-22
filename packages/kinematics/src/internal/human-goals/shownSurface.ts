import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IGoalContext } from "./IGoalContext";
import type { IPartnerHold } from "./IPartnerHold";

/** The world frame of a body surface as the reference of its performer shows it, null without a pose. */
export function shownSurface(
  context: Pick<IGoalContext, "base">,
  performer: string,
  { bone, frame }: IPartnerHold.ISurface,
  instant: Reader.IInstant,
): Frame | null {
  const actor = context.base(performer, instant);
  const posed = actor?.bones?.[Index[bone]];
  return actor && posed ? Rigid.prepareCompose(Rigid.prepareCompose(actor.root)(Rigid.bone(posed)))(frame) : null;
}
