import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutput,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { openPartFixture } from "./openPartFixture";
import { posedPiece } from "./posedPiece";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Apply the same measurements independently to the model and to the part used on its own. */
export function readModelAndPart<Id extends string, D extends string>(
  declaration: IAutoMovieModelDeclaration<Id, D>,
  part: IAutoMoviePartAssembly,
  check: (item: {
    model: IAutoMovieModelPublication.IRest;
    reader: IAutoMovieModelReader;
    piece: ReturnType<typeof posedPiece>;
    site: (name: string, state?: IAutoMovieModelReader.IState) => readonly [number, number, number];
    source: "create" | "part";
    outputs: readonly IAutoMovieModelOutput[];
    fills: IAutoMovieModelProducts["fills"];
  }) => void,
): void {
  const fixture = openPartFixture({ item: part });
  try {
    const { compiler } = fixture;
    for (const source of ["create", "part"] as const) {
      const publication = requireArchetypeFixture(
        source === "create"
          ? compiler.model.compile(declaration)
          : compiler.model.compile({ target: "part-model", id: "item" }),
      );
      const { model } = publication;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["mesh", "pose"], sites: model.affordances.map(({ id }) => id),
      }));
      check({
        model, reader, source, piece: posedPiece(model, reader),
        get outputs() {
          return requireArchetypeFixture(compiler.model.product(publication, { type: "scene" })).outputs ?? [];
        },
        get fills() {
          return requireArchetypeFixture(compiler.model.product(publication, { type: "fills" }));
        },
        site: (name, state = {}) => {
          const result = reader.read({ type: "pose", state });
          assert.deepEqual(result.warnings ?? [], []);
          const pose = requireArchetypeFixture(result);
          const place = pose.affordances.find(({ id }) => id === name);
          assert.ok(place, `${source} has no ${name}`);
          const { x, y, z } = place.frame.translation;
          return [x, y, z];
        },
      });
    }
  } finally {
    fixture.close();
  }
}
