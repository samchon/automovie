import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieFurnishingRelation } from "@automovie/interface";

import { AutoMovieCoreEnvironmentCompiler } from "../../environment/AutoMovieCoreEnvironmentCompiler";
import { checkFurnishingRelations } from "./checkFurnishingRelations";

describe("checkFurnishingRelations", (): void => {
  it("admits active relations in declaration order", (): void => {
    const found = checkFurnishingRelations(
      pieces([
        ["sofa", { kind: "wall", wall: "-z", offset: 1 }],
        ["lamp", { kind: "wall", wall: "-z", after: "sofa", gap: 0.1 }],
        ["cup", { kind: "facing", target: "sofa", distance: 0.4 }],
      ]),
      {},
    );
    assert.deepEqual(found, []);
  });

  it("collects every conflict of the active relations", (): void => {
    const found = checkFurnishingRelations(
      pieces([
        ["sofa", { kind: "at", at: { x: 0, z: 0 } }],
        ["early", { kind: "facing", target: "late", distance: -1 }],
        ["late", { kind: "wall", wall: "-z", gap: 1 }],
        ["other", { kind: "wall", wall: "+z", after: "late", offset: 1 }],
        ["none", { kind: "wall", wall: "+z", after: "gone", elevation: -1 }],
        ["far", { kind: "wall", wall: "+z", after: "sofa", gap: 0.5 }],
      ]),
      {},
    );
    assert.deepEqual(
      found.map(({ axis, value }) => [axis, value]),
      [
        ["early.place.distance", -1],
        ["early.place.target", "late"],
        ["late.place.gap", 1],
        ["other.place.offset", 1],
        ["other.place.after", "late"],
        ["none.place.elevation", -1],
        ["none.place.after", "gone"],
        ["far.place.after", "sofa"],
      ],
    );
  });

  it("skips an overridden piece and refuses a relation beside one", (): void => {
    const found = checkFurnishingRelations(
      pieces([
        ["sofa", { kind: "facing", target: "late", distance: -1 }],
        ["late", { kind: "wall", wall: "-z", gap: 1 }],
        ["near", { kind: "wall", wall: "-z", after: "sofa", gap: 0.2 }],
      ]),
      { sofa: { at: { x: 0, z: 0 } } },
    );
    assert.deepEqual(
      found.map(({ axis, value }) => [axis, value]),
      [
        ["late.place.gap", 1],
        ["near.place.after", "sofa"],
      ],
    );
  });

  it("refuses a non-finite distance or elevation", (): void => {
    const found = checkFurnishingRelations(
      pieces([
        ["sofa", { kind: "at", at: { x: 0, z: 0 } }],
        ["cup", { kind: "facing", target: "sofa", distance: Number.NaN }],
        ["board", { kind: "wall", wall: "+x", elevation: Number.POSITIVE_INFINITY }],
      ]),
      {},
    );
    assert.deepEqual(
      found.map(({ axis }) => axis),
      ["cup.place.distance", "board.place.elevation"],
    );
  });

  it("reports the same findings through the public checkRelations wrapper", (): void => {
    const content = pieces([
      ["sofa", { kind: "at", at: { x: 0, z: 0 } }],
      ["cup", { kind: "facing", target: "sofa", distance: -2 }],
    ]);
    const direct = checkFurnishingRelations(content, {});
    assert.ok(direct.length > 0);
    assert.deepEqual(
      AutoMovieCoreEnvironmentCompiler.checkRelations(content, {}),
      direct,
    );
  });
});

function pieces(
  entries: readonly (readonly [string, IAutoMovieFurnishingRelation])[],
): Readonly<Record<string, { readonly place: IAutoMovieFurnishingRelation }>> {
  return Object.fromEntries(
    entries.map(([id, place]) => [id, { place }]),
  );
}
