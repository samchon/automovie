import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { HumanAimReader } from "../HumanAimReader";
import { readHumanRegionTangent } from "./readHumanRegionTangent";

/**
 * The aim at the performer's own region.
 */
export function prepareSelfAim(
  own: IAutoMovieMotionHumanPerformanceAim.IOwn,
  name: AutoMovieHumanoidRegion,
  tangent?: IAutoMovieHumanoidSurfaces.ITangent,
): HumanAimReader {
  // The region's frame, or the surface point a tangent offset lays beside it.
  const region: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    readHumanRegionTangent(own.body, name, tangent);
  if (region === undefined)
    return (): never => {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target.region",
      value: name,
      feasible: {
        kind: "alternatives",
        values: Object.keys(own.body.surfaces.regions),
      },
      reason: `the performer's body has no region named ${name}`,
      fix: "aim at one of the regions the body declares",
    });
  };
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    );
  const bones: ReturnType<typeof own.prepareBones> = own.prepareBones([
    region.bone,
  ]);
  const index: number = AutoMovieEngineBoneIndex[region.bone];
  return (
    _: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPerformanceAim.IResult => {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(
      bones(posture)[index]!,
    );
    return { point: placed.point, normal: placed.normal };
  };
}
