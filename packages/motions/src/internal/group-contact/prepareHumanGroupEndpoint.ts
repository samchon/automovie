import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanGroupEndpoint as IEndpoint } from "./IHumanGroupEndpoint";
import { refuseHumanGroupContact as refuse } from "./refuseHumanGroupContact";

export function prepareHumanGroupEndpoint(
  axis: string,
  cast: ReadonlyMap<string, IAutoMovieMotionHumanSegment.IPerson>,
  input: IAutoMovieMotionHumanPerformance.IGroupContactEndpoint,
): IEndpoint {
  const body = cast.get(input.subject)?.performer.body;
  const surface = body?.surfaces.regions[input.region];
  if (body === undefined || surface === undefined)
    throw refuse(
      axis, [input.subject, input.region], "a contact must name a surface region of a group member",
    );
  const index = AutoMovieEngineBoneIndex[surface.bone];
  if (body.rest[index] === undefined)
    throw refuse(axis, input.region, "the contact region's bone must belong to the admitted rig");
  const read = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
    surface,
  );
  return {
    ...input,
    bone: surface.bone,
    local: surface.point,
    point: (bones) => read(bones[index]!),
  };
}
