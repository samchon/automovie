import type { IAutoMovieModelDeclaration, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";

import { prepareArchetype } from "./prepareArchetype";
import { requireArchetypeFixture } from "./requireArchetypeFixture";
import { showsPart } from "./showsPart";

/** Read the vertices of a named part and of its copies as drawn, in the model's frame, without the clear pieces. */
export function drawnPoints<Id extends string, D extends string>(
  declaration: IAutoMovieModelDeclaration<Id, D>,
  prepared?: { model: ReturnType<typeof prepareArchetype<Id, D>>["model"]; reader: IAutoMovieModelReader },
): (part: string) => readonly IAutoMovieVector3[] {
  const { model, reader } = prepared ?? prepareArchetype(declaration, { tables: ["mesh"], sites: [] });
  const clear = new Set(model.materials.filter(({ opacity }) => opacity === 0).map(({ id }) => id));
  return (name) => model.parts
    .filter((part) => showsPart(declaration, name, part.name, model.dimensions) &&
      (part.material === null || !clear.has(part.material)))
    .flatMap(({ id }) => {
      const { positions } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} })).mesh;
      return Array.from({ length: positions.length / 3 }, (_, i) =>
        ({ x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! }));
    });
}
