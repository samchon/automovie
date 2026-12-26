import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieRigSolidMesh,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { listHumanBodyPieces } from "../listHumanBodyPieces";

interface ISurface {
  readonly solid: IAutoMovieRigSolidMesh;
  readonly part: THREE.SkinnedMesh;
}

interface IBinding {
  readonly pieces: readonly THREE.SkinnedMesh[];
  readonly surfaces: readonly ISurface[];
  check(): void;
}

/**
 * Retain the wearer and its physical drawings through fitting and inspection.
 *
 * A world transform cannot distinguish two coincident groups. Record every
 * distinct edge up to the model once. Changing a parent or replacing a part
 * breaks the binding until the original chain is restored.
 */
export function prepareHumanWearerBinding(
  skin: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
): IBinding {
  const { object, parts } = instance.model;
  const body: THREE.Object3D | undefined = parts.get("body");
  if (!(body instanceof THREE.SkinnedMesh)) throw new Error("Missing skinned wearer.");
  if (instance.disposed || instance.shapeRevision !== 0)
    throw new Error("The garment needs the original prepared rest shape.");
  const { revision, bodyMesh } = skin;
  const parents: Map<THREE.Object3D, THREE.Object3D> = new Map();
  const path = new Set<THREE.Object3D>();
  const pieces: THREE.SkinnedMesh[] = listHumanBodyPieces(body).filter(
    (part): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh,
  );
  for (const piece of pieces) retain(piece);
  const surfaces: ISurface[] = [];
  for (const { solids } of skin.model.rig?.rig.links ?? []) for (const solid of solids) {
    if (solid.kind !== "mesh") continue;
    const part = parts.get(solid.id);
    if (!(part instanceof THREE.SkinnedMesh))
      throw new Error(`Missing garment obstacle ${solid.id}.`);
    retain(part);
    surfaces.push({ solid, part });
  }
  return {
    pieces,
    surfaces,
    check(): void {
      if (instance.disposed || instance.shapeRevision !== 0 ||
          skin.revision !== revision || skin.bodyMesh !== bodyMesh)
        throw new Error("Changed garment rest shape on the wearer.");
      if (instance.model.object !== object || instance.model.parts.get("body") !== body ||
          !body.matrixWorld.equals(object.matrixWorld))
        throw new Error("Changed garment wearer.");
      for (const [piece, parent] of parents)
        if (piece.parent !== parent) throw new Error(`Detached garment wearer part ${piece.name}.`);
      for (const { solid, part } of surfaces)
        if (instance.model.parts.get(solid.id) !== part || !part.matrixWorld.equals(object.matrixWorld))
          throw new Error(`Changed garment obstacle ${solid.id}.`);
    },
  };

  function retain(piece: THREE.Object3D): void {
    path.clear();
    let node: THREE.Object3D = piece;
    while (node !== object && !parents.has(node)) {
      const parent: THREE.Object3D | null = node.parent;
      if (!parent) throw new Error(`Detached garment wearer part ${piece.name}.`);
      path.add(node);
      parents.set(node, parent);
      node = parent;
    }
    if (path.has(node)) throw new Error(`Parent cycle on garment wearer part ${piece.name}.`);
  }
}
