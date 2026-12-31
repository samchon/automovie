import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieSkinRig } from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { prepareMirroredCouplings } from "./prepareMirroredCouplings";

/**
 * One rig and one bare blend for the swing, opening and closing samples.
 * Only the swing supplies fold offsets. The other samples use the bare
 * skin and each sample writes its own positions and derivatives.
 */
export function prepareBodyTargetPoser(mesh: IAutoMovieMesh, rig: IAutoMovieSkinRig): IHumanSkinPoser & {
  mirrored: ReturnType<typeof prepareMirroredCouplings>;
  blend: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto>;
} {
  const placed: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  let blend: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> | undefined;
  return {
    ...placed,
    mirrored: prepareMirroredCouplings(rig.rig.couplings ?? []),
    blend: (bones, out, weights, subset, offsets, matrices) => {
      blend ??= AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, skin: { ...mesh.skin!, correctives: undefined } }, placed.rest,
      );
      return blend(bones, out, weights, subset, offsets, matrices);
    },
  };
}
