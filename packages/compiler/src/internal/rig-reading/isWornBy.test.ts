import type { IAutoMovieDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { createAdult } from "../test/createAdult";
import type { IDeclarationKey } from "./IDeclarationKey";
import { isWornBy } from "./isWornBy";

const human = createAdult("anna");
const ANNA = { type: "reference", target: "human", id: "anna" } as const;
const DECLARED: readonly IAutoMovieDeclaration[] = [
  human,
  createAdult("bea"),
  { type: "skin", id: "annaSkin", human: ANNA, detail: "draw" },
  { type: "dressing", id: "onSkin", wearer: { type: "reference", target: "skin", id: "annaSkin" }, layers: [] },
  { type: "dressing", id: "onHuman", wearer: ANNA, layers: [] },
  { type: "dressing", id: "onStand", wearer: { type: "surface", positions: [], indices: [], joints: {} }, layers: [] },
];

test("a dressing is worn by the figure and by its skin, and by nobody else", (): void => {
  const session = createSession({}, productionServices);
  assert.ok(session.database.submit("", DECLARED).success);
  const worn = (dressing: IDeclarationKey, body: IDeclarationKey): boolean => {
    const result = session.open("").run<boolean, never>({}, (context) => ({
      success: true, value: isWornBy(context, dressing, body),
    }));
    assert.ok(result.success);
    return result.value;
  };
  for (const id of ["onSkin", "onHuman"]) {
    assert.ok(worn({ target: "dressing", id }, { target: "human", id: "anna" }), id);
    assert.ok(worn({ target: "dressing", id }, { target: "skin", id: "annaSkin" }), id);
    assert.ok(!worn({ target: "dressing", id }, { target: "human", id: "bea" }), id);
  }
  assert.ok(!worn({ target: "dressing", id: "onStand" }, { target: "human", id: "anna" }));
  assert.ok(!worn({ target: "human", id: "anna" }, { target: "human", id: "anna" }));
  session.database.close();
});
