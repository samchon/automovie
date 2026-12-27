import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeShear } from "./AutoMovieArchetypeShear";

test("keeps the fixed blade and both finger openings", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("shear-tool", root)));

  const baseDimensions = {
    bladeLength: 0.09,
    bladeWidth: 0.014,
    thickness: 0.0025,
    shankLength: 0.055,
    bladeKg: 0.03,
    ringBore: 0.022,
    rimWidth: 0.005,
    handleKg: 0.02,
    opening: 38,
  } as const;

  const baseHandle = AutoMovieArchetypeShear.ringHandle({
    ringBore: baseDimensions.ringBore,
    rimWidth: baseDimensions.rimWidth,
    kg: baseDimensions.handleKg,
  });
  const grippedHandle = AutoMovieArchetypeShear.ringHandle({
    ringBore: baseDimensions.ringBore,
    rimWidth: baseDimensions.rimWidth,
    kg: baseDimensions.handleKg,
    gripMaterial: "rubber",
  });
  const heavyHandle = AutoMovieArchetypeShear.ringHandle({
    ringBore: 0.026,
    rimWidth: 0.007,
    kg: 0.045,
    material: "brass",
  });

  const makeShear = (
    overrides?: Partial<AutoMovieArchetypeShear.IParams>,
  ): IAutoMoviePartUse =>
    A.use(
      AutoMovieArchetypeShear.create({
        ...baseDimensions,
        ...overrides,
      }),
    );

  try {
    requireArchetypeFixture(session.add(A.model("shear-tool", makeShear())));
    assert.equal(changes(makeShear()), false);

    // Right vs left handedness, grip-only metadata edits on an unchanged ring geometry,
    // and full handle replacement each produce distinct declarations.
    for (const next of [
      () => makeShear({ handedness: "left" }),
      () => makeShear({ fingerHandle: baseHandle, thumbHandle: grippedHandle }),
      () => makeShear({ fingerHandle: heavyHandle, thumbHandle: baseHandle }),
      () => makeShear({ opening: 50 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

// Open until AC21/AC22/AC24 pose the shear hinge and verify open finger rings and fixed blade tip.
test.todo("keeps the fixed blade tip stationary and both ring openings clear across the full pivot travel");
