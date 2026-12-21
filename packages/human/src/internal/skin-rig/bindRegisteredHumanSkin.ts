import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IRegisteredHumanConstruction } from "../registered-construction/IRegisteredHumanConstruction";
import type { IRegisteredHumanSkin } from "./IRegisteredHumanSkin";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { prepareHumanSkin } from "./prepareHumanSkin";
import { registeredBodyMesh } from "./registeredBodyMesh";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";
import { registeredSkinJoints } from "./registeredSkinJoints";
import { registeredSkinMesh } from "./registeredSkinMesh";
import { registeredToePalette } from "./registeredToePalette";

export function bindRegisteredHumanSkin(
  construction: IRegisteredHumanConstruction | IRegisteredHumanConstruction.IPacked,
  identity: string,
): IRegisteredHumanSkin {
  const { skeleton, bind, mesh, frames, options } = construction;
  const rig: IRegisteredHumanSkinRig = registeredHumanSkinRig(skeleton, bind, options.skeletonId ?? identity);
  let remap: Int32Array | null = null;
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    mesh, frames, options, (map: Int32Array | null): void => { remap = map; }, rig,
  );
  const { model, eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics } = prepared;
  if (options.contact && !prepared.bodyMesh.contact)
    throw new RangeError("The registered skin has no self-contact regions.");
  if (!prepared.bodyMesh.skin) throw new Error("Missing registered body weights.");

  // The drawing and its archive address normalized motion channels. The
  // anatomical binding additionally identifies which toe each row follows.
  // Share all base buffers and weights. Only the joint indices change.
  const skin: IAutoMovieMeshSkin = registeredToePalette(prepared.bodyMesh.skin, {
    owners: prepared.owners,
    coordinates: prepared.coordinates,
    bodyMesh: viewPreparedMesh(prepared.bodyMesh),
  });
  const bodyMesh: IAutoMovieMesh = registeredBodyMesh(prepared.bodyMesh, skin);
  const meshes: IAutoMovieModelProducts.IBindMesh[] = [
    registeredSkinMesh("body", bodyMesh, remap),
    ...eyeMeshes.map(({ name, mesh: eye }) => registeredSkinMesh(name, eye, null)),
    ...mouthMeshes.map(({ name, mesh: mouth }) => registeredSkinMesh(name, mouth, null)),
  ];
  return {
    prepared,
    skin: {
      model, bodyMesh, eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics,
      skeleton, bind: identity, meshes,
      joints: registeredSkinJoints(rig, prepared, skin.joints),
      coordinates: { coordinate: prepared.coordinate, locate: prepared.locate },
    },
  };
}
