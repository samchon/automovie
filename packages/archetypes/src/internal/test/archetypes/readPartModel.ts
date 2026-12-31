import type {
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

/** Compile one part as a model and inspect its published names and geometry. */
export function readPartModel(
  part: IAutoMoviePartAssembly,
  check: (item: {
    model: IAutoMovieModelPublication.IRest;
    reader: IAutoMovieModelReader;
    piece: ReturnType<typeof posedPiece>;
    site: (name: string, state?: IAutoMovieModelReader.IState) => readonly [number, number, number];
    outputs: readonly IAutoMovieModelOutput[];
    fills: IAutoMovieModelProducts["fills"];
  }) => void,
): void {
  const fixture = openPartFixture({ item: part });
  try {
    const { compiler } = fixture;
    const publication = requireArchetypeFixture(
      compiler.model.compile({ target: "part-model", id: "item" }),
    );
    const { model } = publication;
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["mesh", "pose"],
        sites: model.affordances.map(({ id }) => id),
      }),
    );
    check({
      model,
      reader,
      piece: posedPiece(model, reader),
      get outputs() {
        return requireArchetypeFixture(
          compiler.model.product(publication, { type: "scene" }),
        ).outputs ?? [];
      },
      get fills() {
        return requireArchetypeFixture(
          compiler.model.product(publication, { type: "fills" }),
        );
      },
      site: (name, state = {}) => {
        const result = reader.read({ type: "pose", state });
        assert.deepEqual(result.warnings ?? [], []);
        const pose = requireArchetypeFixture(result);
        const place = pose.affordances.find(({ id }) => id === name);
        assert.ok(place, `part has no ${name}`);
        const { x, y, z } = place.frame.translation;
        return [x, y, z];
      },
    });
  } finally {
    fixture.close();
  }
}
