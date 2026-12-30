import type { IAutoMovieDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { createAdult } from "../test/createAdult";
import { rigBindings } from "../test/rigBindings";
import { sequence } from "../test/sequence";
import type { IDeclarationKey } from "./IDeclarationKey";
import type { IWornRelations } from "./IWornRelations";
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
    const result = session.open("").run<boolean, never>({}, (context) => {
      const names = isWornBy(context, rigBindings(session.database).relations);
      return { success: true, value: names.wearer(dressing) === names.figure(body) };
    });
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

test("a new reading observes a changed wearer even when the skin keeps its name", () => {
  const session = createSession({}, productionServices);
  const skin = { target: "skin", id: "annaSkin" } as const;
  const dressing = { target: "dressing", id: "onSkin" } as const;
  try {
    for (const id of ["anna", "bea", "anna"]) {
      assert.ok(session.database.submit("", DECLARED.map((one) =>
        one.type === "skin" ? { ...one, human: { ...ANNA, id } } : one)).success);
      const result = session.open("").run<boolean, never>({}, (context) => {
        const names = isWornBy(context, rigBindings(session.database).relations);
        const current = names.figure({ target: "human", id });
        assert.equal(names.figure(skin), current);
        assert.equal(names.wearer(dressing), current);
        assert.equal(names.wearer(dressing), current);
        assert.notEqual(names.figure({ ...skin, scope: [{ type: "dressing", id: "other" }] }), current);
        return { success: true, value: true };
      });
      assert.ok(result.success);
    }
  } finally {
    session.database.close();
  }
});

test("isWornBy follows caller-supplied relation descriptors without hardcoded declaration kinds (H4)", (): void => {
  const session = createSession({}, productionServices);
  try {
    const custom: IWornRelations = {
      coverField: { model: "base" },
      wearerField: { rig: "carrier" },
    };
    assert.ok(
      session.database.submit("", [
        sequence("core", "core"),
        {
          type: "model",
          id: "shell",
          base: { type: "reference", target: "sequence", id: "core" },
          materials: [],
          parts: [],
        } as unknown as IAutoMovieDeclaration,
        {
          type: "rig",
          id: "cloak",
          carrier: { type: "reference", target: "model", id: "shell" },
          links: [],
        } as unknown as IAutoMovieDeclaration,
      ]).success,
    );
    const result = session.open("").run<boolean, never>({}, (context) => {
      const names = isWornBy(context, custom);
      assert.equal(
        names.wearer({ target: "rig", id: "cloak" }),
        names.figure({ target: "sequence", id: "core" }),
      );
      assert.equal(
        names.figure({ target: "model", id: "shell" }),
        names.figure({ target: "sequence", id: "core" }),
      );
      // With empty descriptors no hardcoded skin/dressing rule triggers.
      const none = isWornBy(context, { coverField: {}, wearerField: {} });
      assert.equal(none.wearer({ target: "dressing", id: "onSkin" }), null);
      return { success: true, value: true };
    });
    assert.ok(result.success);
  } finally {
    session.database.close();
  }
});
