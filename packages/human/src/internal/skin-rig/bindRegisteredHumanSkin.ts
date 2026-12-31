import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { shoulderBorder } from "../figure-rig/shoulderBorder";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkin } from "./IRegisteredHumanSkin";
import { prepareRegisteredHumanSkin } from "./prepareRegisteredHumanSkin";
import { registeredBodyMesh } from "./registeredBodyMesh";
import { registeredSkinJoints } from "./registeredSkinJoints";
import { registeredSkinMesh } from "./registeredSkinMesh";

/**
 * Bind a registered skin to its skeleton and list the rows of its meshes.
 *
 * What the binding does not do as asked stands in the diagnostics of the
 * prepared skin, and the skin is bound all the same.
 */
export function bindRegisteredHumanSkin(
  construction: IRegisteredHumanConstruction | IRegisteredHumanConstruction.IPacked,
  identity: string,
  readBorder: typeof shoulderBorder = shoulderBorder,
): IRegisteredHumanSkin {
  const { prepared, rig, remap, followed } = prepareRegisteredHumanSkin(
    construction,
    identity,
    "session",
    readBorder,
  );
  // The drawing and its archive address normalized motion channels. The
  // anatomical binding additionally names the joint that each influence follows
  // among those that one channel moves together. Only the joint indices change.
  const { joints, boneIndices }: IAutoMovieMeshSkin = prepared.bodyMesh.skin!;
  const skin: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices"> = {
    joints: [...joints, ...rig.pivots.map(({ bone }) => bone)],
    boneIndices: Uint16Array.from(
      boneIndices,
      (slot: number, k: number): number => {
        const pivot: number = followed[k]!;
        return pivot >= 0 && rig.pivots[pivot]!.carrier === joints[slot]
          ? joints.length + pivot
          : slot;
      },
    ),
  };
  const { model, eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics } = prepared;
  const bodyMesh: IAutoMovieMesh = registeredBodyMesh(prepared.bodyMesh, skin);
  const meshes: IAutoMovieModelProducts.IBindMesh[] = [
    registeredSkinMesh("body", bodyMesh, remap),
    ...eyeMeshes.map(({ name, mesh: eye }) => registeredSkinMesh(name, eye, null)),
    ...mouthMeshes.map(({ name, mesh: mouth }) => registeredSkinMesh(name, mouth, null)),
  ];
  return {
    prepared,
    skin: {
      model,
      bodyMesh,
      eyeMeshes,
      mouthMeshes,
      constructionDiagnostics,
      pieceDiagnostics,
      skeleton: construction.skeleton,
      bind: identity,
      meshes,
      joints: registeredSkinJoints(rig, prepared, skin.joints),
      coordinates: { coordinate: prepared.coordinate, locate: prepared.locate },
    },
  };
}
