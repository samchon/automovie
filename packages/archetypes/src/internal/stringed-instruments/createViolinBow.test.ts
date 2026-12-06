import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createViolinBow } from "./createViolinBow";

/** Birmingham City University's James Tubbs bow 10.31: 745 mm overall, 649 mm of hair, 61 g, a 23 mm head. */
const OVERALL: number = 0.745;
const HAIR: number = 0.649;
const MASS: number = 0.061;
const HEAD: number = 0.023;

function near(actual: number | undefined, expected: number, label: string): void {
  assert(actual !== undefined, `${label}: undefined`);
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createViolinBow", (): void => {
  test("runs the catalogue's overall length along +X at its mass, the head its height", (): void => {
    const bow = createViolinBow();
    near(archetypeExtent(bow, "x", ["stick"]).low, 0, "button end");
    near(archetypeExtent(bow, "x", ["stick"]).high, OVERALL, "tip");
    near(bow.body.mass, MASS, "mass");
    near(archetypeExtent(bow, "y", ["head"]).size, HEAD, "head height");
    near(archetypeExtent(bow, "y", ["stick"]).high, HEAD, "stick level with the head's top");
  });

  test("stretches the hair from the frog to the tip along the bottom", (): void => {
    const bow = createViolinBow();
    near(archetypeExtent(bow, "x", ["ribbon"]).size, HAIR, "hair length");
    near(archetypeExtent(bow, "x", ["ribbon"]).high, OVERALL, "hair at the tip");
    near(archetypeExtent(bow, "x", ["frog"]).high, OVERALL - HAIR, "hair leaves the frog");
    near(archetypeExtent(bow, "y", ["ribbon"]).low, 0, "hair on the bottom");
  });

  test("touches the string with the hair's underside at the frog and the tip, facing down", (): void => {
    const bow = createViolinBow();
    for (const [site, x] of [
      ["hairFrog", OVERALL - HAIR],
      ["hairTip", OVERALL],
    ] satisfies ["hairFrog" | "hairTip", number][]) {
      const contact = bow.affordance(site);
      assert.deepEqual(contact.frame.translation, { x, y: 0, z: 0 });
      near(AutoMovieEngineQuaternion.rotateVector(contact.frame.rotation, AutoMovieEngineVector3.create(0, 1, 0)).y, -1, `${site} faces the string`);
    }
  });

  test("holds the stick just past the frog in a precision grip", (): void => {
    const bow = createViolinBow({ id: "bow" });
    assert.equal(bow.id, "bow");
    const grip = bow.affordance("grip");
    assert.equal(grip.grip, "precision");
    assert(grip.frame.translation.x > OVERALL - HAIR, "past the frog");
    near(grip.frame.translation.y, (archetypeExtent(bow, "y", ["stick"]).low + archetypeExtent(bow, "y", ["stick"]).high) / 2, "on the stick's axis");
    near(grip.aperture,archetypeExtent(bow, "y", ["stick"]).size, "the stick's thickness");
  });
});
