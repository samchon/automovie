import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";

/**
 * Resolve every span and its part anchors before admitting the pose.
 * Other rigid placements cannot affect the explicitly supplied contact frames.
 * Keep the producer's part order for span dependencies and any later drawing.
 */
export function prepareLinkedArchetypeParts<Link extends string>(
  model: IAutoMovieModel,
  entity: IAutoMovieEntity<Link>,
  rest: Readonly<Record<Link, IAutoMovieRigidTransform>>,
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
) {
  const required = new Set<string>();
  for (const span of spans) {
    required.add(span.id);
    for (const end of [span.from, span.to])
      if (end.type === "part" && end.part !== null) required.add(end.part);
  }
  const early: number[] = [];
  const late: number[] = [];
  model.parts.forEach((part, index) =>
    (required.has(part.id) ? early : late).push(index),
  );
  function prepare(indices: readonly number[]) {
    return AutoMovieCoreEntity.prepareDrawFromLinks(
      { ...model, parts: indices.map((index) => model.parts[index]!) },
      entity,
      rest,
    );
  }
  const anchors = prepare(early);
  const display = prepare(late);
  return (links: Readonly<Record<Link, IAutoMovieRigidTransform>>) => {
    const parts = model.parts.slice();
    if (early.length !== 0)
      anchors(links).parts.forEach((part, i) => { parts[early[i]!] = part; });
    return {
      parts,
      complete(admitted: IAutoMovieModelPart[]): void {
        // The pose reader retains the rest array for future articulations.
        // Keep its placements in sync without overwriting resolved spans.
        display(links).parts.forEach((part, i) => {
          const index = late[i]!;
          parts[index] = part;
          admitted[index] = part;
        });
      },
    };
  };
}
