import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";

/** The model publication names the solids. Only the fitted opening adds these passage inputs. */
export function installationKey({
  worldFrame, mountFrameInModel, cut, wallThickness, endpoints, passageSite, basePassage, controls, scale,
}: IAutoMovieGeometryPartSpaceCompiled.IOpening): object {
  return { worldFrame, mountFrameInModel, cut, wallThickness, endpoints, passageSite, basePassage, controls, scale };
}
