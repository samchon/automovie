import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkin } from "./IRegisteredHumanSkin";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { prepareHumanSkin } from "./prepareHumanSkin";
import { registeredBodyMesh } from "./registeredBodyMesh";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";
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
): IRegisteredHumanSkin {
  const { skeleton, bind, options } = construction;
  const rig: IRegisteredHumanSkinRig = registeredHumanSkinRig(
    skeleton,
    bind,
    options.skeletonId ?? identity,
  );
  let remap: Int32Array | null = null;
  let followed: Int16Array = new Int16Array(0);
  const bound: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    construction,
    rig,
    (map: Int32Array | null): void => {
      remap = map;
    },
    (pivots: Int16Array): void => {
      followed = pivots;
    },
  );
  if (!bound.bodyMesh.skin) throw new Error("Missing registered body weights.");
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  if (options.contact && !bound.bodyMesh.contact) notes.push({
    node: "skin",
    contract: "the skin gives way where it touches itself",
    detail: "No two parts of this skin have a surface to press on each other. The skin is drawn without its contact with itself, so its folds can pass through each other.",
  });

  // The drawing and its archive address normalized motion channels. The
  // anatomical binding additionally names the joint that each influence follows
  // among those that one channel moves together. Only the joint indices change.
  const { joints, boneIndices }: IAutoMovieMeshSkin = bound.bodyMesh.skin;
  const skin: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices"> = {
    joints: [...joints, ...rig.pivots.map(({ bone }) => bone)],
    boneIndices: Uint16Array.from(boneIndices, (slot: number, k: number): number => {
      const pivot: number = followed[k]!;
      return pivot >= 0 && rig.pivots[pivot]!.carrier === joints[slot] ? joints.length + pivot : slot;
    }),
  };
  const prepared: IAutoMovieHumanPreparedSkin = notes.length
    ? {
        ...bound,
        constructionDiagnostics: [...bound.constructionDiagnostics, ...notes],
      }
    : bound;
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
      skeleton,
      bind: identity,
      meshes,
      joints: registeredSkinJoints(rig, prepared, skin.joints),
      coordinates: { coordinate: prepared.coordinate, locate: prepared.locate },
    },
  };
}
