import type { IAutoMovieModelDraw, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartOutline } from "./IPartOutline";
import { outlinePartModel } from "./outlinePartModel";
import { readPartFacts } from "./readPartFacts";

type Models = ReadonlyMap<string, IAutoMoviePartUse>;

const DRAWN: IAutoMovieModelDraw = {
  family: "drawn",
  units: {},
  bands: { width: { minimum: 1, maximum: 2, unit: "m", source: { type: "estimate", reason: "test fixture" } } },
};

const refer = (id: string, use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartUse => ({
  part: { type: "reference", target: "part-model", id }, ...use,
});
const hold = (uses: readonly IAutoMoviePartUse[], use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartUse => ({
  part: {
    type: "assembly", base: "0", joins: {}, ports: {},
    uses: Object.fromEntries(uses.map((one, i) => [String(i), one])),
  },
  ...use,
});

const outline = (models: Models, id: string): IPartOutline =>
  outlinePartModel(id, (other) => {
    const root = models.get(other);
    return root === undefined ? null : readPartFacts(root);
  });

/** Follow every way from the root, as often as it leads to a use. A way ends where it enters a model again. */
function follow(models: Models, id: string): IPartOutline {
  const told = { cyclic: false, draws: false };
  visit(models.get(id)!, true, true, []);
  return told;

  function visit(use: IAutoMoviePartUse, open: boolean, first: boolean, inside: readonly string[]): void {
    const reached: boolean = open && (first || (use.seed === undefined && use.draw?.seed === undefined));
    if (reached && use.draw?.bands !== undefined) told.draws = true;
    if (use.part.type === "assembly")
      for (const child of Object.values(use.part.uses)) visit(child, reached, false, inside);
    if (use.part.type !== "reference") return;
    const { id: next } = use.part;
    told.cyclic ||= next === id;
    const root = models.get(next);
    if (root !== undefined && !inside.includes(next)) visit(root, reached, false, [...inside, next]);
  }
}

test("an outline is what every way through the references tells", (): void => {
  const seen: Set<string> = new Set();
  // Four models, each of which refers to two others. A number decides which ones, and who has a seed or draws.
  for (let number: number = 0; number < 4096; ++number) {
    const bit = (at: number): number => (number * 2654435761 >>> 0) >>> at & 1;
    const seed = (at: number): Partial<IAutoMoviePartUse> => bit(at) ? { seed: 7 } : {};
    const models: Models = new Map(["a", "b", "c", "d"].map((id, i): [string, IAutoMoviePartUse] => {
      const names: readonly string[] = ["a", "b", "c", "d", "none"];
      const next = (shift: number): string => names[(number >>> 2 * i + shift) % 5]!;
      return [id, hold([refer(next(0), seed(i)), hold([refer(next(3), seed(i + 4))], seed(i + 8))], {
        ...seed(i + 12), ...(bit(i + 16) && { draw: DRAWN }),
      })];
    }));
    for (const id of models.keys()) {
      const told = outline(models, id);
      assert.deepEqual(told, follow(models, id), `${number} ${id}`);
      seen.add(JSON.stringify(told));
    }
  }
  assert.equal(seen.size, 4);
});

test("a use at two places counts by the one that the seed reaches", (): void => {
  const shared = refer("b");
  const b = hold([], { draw: DRAWN });
  for (const uses of [[hold([shared], { seed: 1 }), shared], [shared, hold([shared], { seed: 1 })]])
    assert.deepEqual(outline(new Map([["a", hold(uses)], ["b", b]]), "a"), { cyclic: false, draws: true });
  assert.deepEqual(outline(new Map([["a", hold([hold([shared], { seed: 1 })])], ["b", b]]), "a"), {
    cyclic: false, draws: false,
  });
});

test("a model is asked once by an outline however many references name it", (): void => {
  const models: Models = new Map([
    ["a", hold(Array.from({ length: 50 }, () => refer("b")))], ["b", hold([refer("c"), refer("c", { seed: 1 })])], ["c", hold([])],
  ]);
  const asked: string[] = [];
  outlinePartModel("a", (id) => {
    asked.push(id);
    return readPartFacts(models.get(id)!);
  });
  assert.deepEqual(asked, ["a", "b", "c"]);
});
