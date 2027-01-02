import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { archetypeExtent } from "./archetypeExtent";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

type Axis = "x" | "y" | "z";
type Extent = Readonly<Record<Axis, { readonly low: number; readonly high: number; readonly size: number }>>;
type Point = readonly [x: number, y: number, z: number];

/**
 * Admit one part and let a test measure the solids whose ids contain a name, at rest or with
 * the public controls at other values.
 *
 * @param read Receives the extent of such solids and the points of their drawn surfaces.
 * @param detail The detail at which it is drawn. A piece shows its own form only at `high`.
 */
export function readPartPieces(
  part: IAutoMoviePart,
  read: (
    extent: (piece: string, state?: Readonly<Record<string, number>>) => Extent,
    points: (piece: string) => readonly Point[],
  ) => void,
  detail: "low" | "high" = "low",
): void {
  const compiler = new AutoMovieCompiler();
  try {
    const model = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePart.model("thing", AutoMovieArchetypePart.use(part, { detail }))),
    );
    const solids = requireArchetypeFixture(compiler.model.product(model, { type: "solids" }));
    const reader = requireArchetypeFixture(
      compiler.model.prepare(model, { tables: ["extent", "mesh"], sites: [] }),
    );
    const named = (piece: string, solidsOnly: boolean): readonly string[] => {
      const ids = model.model.parts
        .filter(({ id }) => id.includes(piece) && (!solidsOnly || (solids[id]?.length ?? 0) > 0))
        .map(({ id }) => id);
      assert.ok(ids.length > 0, `no solid is named ${piece}`);
      return ids;
    };
    read((piece, state = {}) => {
      const ids = named(piece, true);
      const at = Object.fromEntries(Object.entries(state).map(([name, value]) => [name, [value]]));
      return {
        x: archetypeExtent(reader, "x", ids, at),
        y: archetypeExtent(reader, "y", ids, at),
        z: archetypeExtent(reader, "z", ids, at),
      };
    }, (piece) => named(piece, false).flatMap((id) => {
      const { positions } = requireArchetypeFixture(
        reader.read({ type: "mesh", part: id, state: {} }),
      ).mesh;
      return Array.from({ length: positions.length / 3 }, (_, i): Point =>
        [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!]);
    }));
  } finally {
    compiler.close();
  }
}
