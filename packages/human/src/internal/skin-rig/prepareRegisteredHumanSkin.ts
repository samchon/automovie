import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import { shoulderBorder } from "../figure-rig/shoulderBorder";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { prepareHumanSkin } from "./prepareHumanSkin";
import { registeredHumanSkinRig } from "./registeredHumanSkinRig";

/**
 * Prepare the drawing and its findings. Only the anatomical binding needs
 * to follow the pivots and invert the retained rows of the meshes.
 */
export function prepareRegisteredHumanSkin(
  construction: IRegisteredHumanConstruction | IRegisteredHumanConstruction.IPacked,
  identity: string,
  assembly: "standalone" | "session" = "standalone",
  readBorder: typeof shoulderBorder = shoulderBorder,
): {
  prepared: IAutoMovieHumanPreparedSkin;
  rig: IRegisteredHumanSkinRig;
  remap: Int32Array | null;
  followed: Int16Array;
} {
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
    assembly,
    readBorder,
  );
  if (!bound.bodyMesh.skin) throw new Error("Missing registered body weights.");
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  if (options.contact && !bound.bodyMesh.contact) notes.push({
    node: "skin",
    contract: "the skin gives way where it touches itself",
    detail: "No two parts of this skin have a surface to press on each other. The skin is drawn without its contact with itself, so its folds can pass through each other.",
  });

  const prepared: IAutoMovieHumanPreparedSkin = notes.length
    ? {
        ...bound,
        constructionDiagnostics: [...bound.constructionDiagnostics, ...notes],
      }
    : bound;
  return { prepared, rig, remap, followed };
}
