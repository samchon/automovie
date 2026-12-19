import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeKeyboard } from "./AutoMovieArchetypeKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

/** The family that builds the desktop keyboard on its own. */
const OWN: Readonly<
  Record<"keyboard", (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
> = {
  keyboard: (seed) => AutoMovieArchetypeDesktopKeyboard.create({}, seed),
};

test("builds the desktop keyboard as its own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      ["keyboard"] as const,
      (kind, seed) => AutoMovieArchetypeKeyboard.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("builds the laptop's own open body and contacts, standing without the hinge that closes it", (): void => {
  for (const seed of [1, 7]) {
    const chosen = requireArchetypeFixture(
      AutoMovieArchetypeKeyboard.create({ kind: "laptop" }, seed),
    );
    const own = requireArchetypeFixture(AutoMovieArchetypeLaptop.create({}, seed));
    assert.equal(own.hasArticulations, true);
    assert.equal(chosen.hasArticulations, false);
    assert.deepEqual(chosen.body, own.body);
    assert.deepEqual(chosen.properties, own.properties);
    assert.equal(own.affordance("hinge").travel, AutoMovieArchetypeKeyboard.LID);
    assert.ok(own.affordances.some(({ rides }) => rides === "hinge"));
    assert.deepEqual(
      chosen.affordances,
      own.affordances
        .filter(({ id }) => id !== "hinge")
        .map(({ rides: _, ...still }) => still),
    );
  }
});

test("refuses a width beside every model's fixed figures, naming it", (): void => {
  for (const kind of AutoMovieArchetypeKeyboard.KINDS)
    for (const [model, figures] of Object.entries(AutoMovieArchetypeKeyboard.MODELS[kind])) {
      const built = AutoMovieArchetypeKeyboard.create(
        {
          kind,
          model,
          width: figures.width! * 2,
        } as AutoMovieArchetypeKeyboard.IParams,
        1,
      );
      assert.ok(!built.success, `${kind} ${model}`);
      assert.match(JSON.stringify(built.errors), /width/, `${kind} ${model}`);
    }
});
