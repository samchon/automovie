import type { IAutoMovieModelBend, IAutoMovieModelProducts } from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import type { IBentPart } from "./IBentPart";
import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import type { IModelPiece } from "./IModelPiece";
import type { IModelPlacement } from "./IModelPlacement";
import { bendIndex } from "./bendIndex";
import { placementExtent } from "./placementExtent";

/** Hang the links and their attachments. Return the bends that need a stop measured. */
export function makeBends(
  { input, layout, issues, owners, add }: IJointMaking,
  pieces: readonly IModelPiece[],
): readonly IAutoMovieModelBend[] {
  const bends = input.bends;
  if (!bends?.length) return [];
  const stopped: IAutoMovieModelBend[] = [];
  const piecesByElement: Map<string, IModelPiece[]> = new Map();
  for (const piece of pieces) {
    const id: string = piece.element.id;
    let list: IModelPiece[] | undefined = piecesByElement.get(id);
    if (!list) {
      list = [];
      piecesByElement.set(id, list);
    }
    list.push(piece);
  }
  for (const bend of bends) {
    const { part } = bend;
    const path: IMadeJoint["path"] = layout.path(bend);
    const placed: IModelPlacement = layout.placed.get(part)!;
    const { hinges, owners: moved, by }: IBentPart = placed.bend!;
    // The held link rides what carries the part itself.
    const carried: string | null = owners.get(part) ?? null;
    if (!add(hinges.map((hinge): IMadeJoint => ({
      id: hinge.id,
      kind: "hinge",
      parent: () => hinge.parent ?? carried,
      frame: compose(placed.frame, hinge.frame),
      direction: { x: 0, y: 1, z: 0 },
      range: [0 - hinge.travel, hinge.travel],
      ...(by && { follows: { by, rows: hinge.rows } }),
      path,
    })), path)) continue;
    if (bend.stop) stopped.push(bend);
    const own: readonly IModelPiece[] = piecesByElement.get(part) ?? [];
    for (const [i, owner] of moved.entries())
      if (owner !== null) owners.set(own[i]!.part.id, owner);
    for (const [i, name] of (bend.carries ?? []).entries()) {
      const other: IModelPlacement | undefined = layout.placed.get(name);
      if (!other || owners.has(name)) {
        issues.tell(
          "model.bend",
          "reference",
          [...path, "carries", i],
          `${name} is ${other ? "carried by a joint already" : "no part"}, so it does not go along.`,
          name,
        );
        continue;
      }
      const { min, max }: IAutoMovieModelProducts.IExtent = placementExtent([
        other,
      ]);
      const owner: string | null = moved[bendIndex(placed, part, {
        x: (min.x + max.x) / 2,
        y: (min.y + max.y) / 2,
        z: (min.z + max.z) / 2,
      })] ?? carried;
      if (owner !== null) owners.set(name, owner);
    }
  }
  return stopped;
}
