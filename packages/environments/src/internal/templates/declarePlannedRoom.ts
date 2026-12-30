import type { IAutoMovieEnvironmentFurnishing, IAutoMovieEnvironmentRelation } from "@automovie/interface";

import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import type { AutoMovieEnvironmentRoom } from "../../templates/room/AutoMovieEnvironmentRoom";

export function declarePlannedRoom(
  { room, slots }: AutoMovieEnvironmentRoom.IPlan,
): IAutoMovieEnvironmentFurnishing {
  // Follow only omissions. Unknown names and cycles still reach the compiler.
  const omitted = new Set<string>();
  const dependents = new Map<string, string[]>();
  const pieces: AutoMovieEnvironmentFixture.IProps[] = [];
  for (const [id, slot] of Object.entries(slots)) {
    const { model, relation, clear, prop } = slot;
    if (slot.optional && model === undefined) {
      omitted.add(id);
      continue;
    }
    pieces.push({ id, model: model!, relation, clear, prop });
    for (const name of references(relation)) {
      const list = dependents.get(name);
      if (list) list.push(id);
      else dependents.set(name, [id]);
    }
  }
  // Set iteration visits newly omitted names once, including forward references.
  for (const id of omitted)
    for (const dependent of dependents.get(id) ?? []) omitted.add(dependent);
  return {
    type: "furnishing", room,
    pieces: pieces.filter(({ id }) => !omitted.has(id)).map(AutoMovieEnvironmentFixture.piece),
  };
}

function references(relation: IAutoMovieEnvironmentRelation): readonly string[] {
  switch (relation?.type) {
    case "at":
    case "wall":
      return [];
    case "outline":
      return typeof relation.of === "string" ? [relation.of] : Array.isArray(relation.of) ? relation.of : [];
    case "beside":
      return relation.across === undefined ? [relation.piece] : [relation.piece, relation.across];
    case "next":
    case "on":
      return [relation.piece];
    default:
      return [];
  }
}
