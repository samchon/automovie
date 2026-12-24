import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

const basket = (piece?: AutoMovieArchetypeScenicBasket.Piece) =>
  AutoMovieArchetypeScenicBasket.create({
    kind: "coilBasket",
    width: 0.5,
    height: 0.4,
    depth: 0.3,
    mass: 1,
    ...(piece === undefined ? {} : { piece }),
  });

describe("AutoMovieArchetypeScenicBasket", () => {
  test("is whole, with a lid that lifts, unless a piece is asked for", () => {
    assert.deepEqual(basket("whole"), basket());
    assert.deepEqual(names(basket().joints), ["lift"]);
  });

  test("shares its parts between the open basket and the lid", () => {
    const open = basket("open");
    const lid = basket("lid");
    assert.ok(compiles(open));
    assert.ok(compiles(lid));
    assert.deepEqual(
      names([...open.parts, ...lid.parts]),
      names(basket().parts),
    );
    assert.deepEqual(names(open.sites), ["edge", "inside"]);
    assert.deepEqual(names(lid.sites), ["lidGrip", "seat", "top"]);
    assert.deepEqual([...(open.joints ?? []), ...(lid.joints ?? [])], []);
  });
});
