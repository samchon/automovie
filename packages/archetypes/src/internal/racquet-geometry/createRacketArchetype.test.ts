import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { createRacketArchetype } from "./createRacketArchetype";

const KINDS = ["tennis", "badminton", "squash", "tableTennis", "padel"] satisfies ("tennis" | "badminton" | "squash" | "tableTennis" | "padel")[];

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

function drawn(racket: ReturnType<typeof createRacketArchetype>) {
  const { length, headLength, headWidth, handleLength, gripDiameter } = racket.dimensions;
  assert(length !== undefined && headLength !== undefined && headWidth !== undefined && handleLength !== undefined && gripDiameter !== undefined, "drawn dimensions");
  return { length, headLength, headWidth, handleLength, gripDiameter };
}

describe("createRacketArchetype", (): void => {
  test("runs every kind from the butt at the origin to the head's tip at the drawn length", (): void => {
    for (const kind of KINDS)
      for (const seed of [1, 2, 3]) {
        const racket = createRacketArchetype({ kind }, seed);
        const d = drawn(racket);
        near(archetypeExtent(racket, "y", ["head"]).high, d.length, `${kind} ${seed} length`);
        near(archetypeExtent(racket, "y", ["head"]).size, d.headLength, `${kind} ${seed} head length`);
        near(archetypeExtent(racket, "x", ["head"]).size, d.headWidth, `${kind} ${seed} head width`);
        near(archetypeExtent(racket, "y", ["handle"]).high, d.handleLength, `${kind} ${seed} handle`);
        near(archetypeExtent(racket, "x", ["handle"]).size, d.gripDiameter, `${kind} ${seed} grip`);
      }
  });

  test("bridges the handle and the head with a throat only where they do not meet", (): void => {
    for (const kind of KINDS)
      for (const seed of [1, 2, 3]) {
        const racket = createRacketArchetype({ kind }, seed);
        const d = drawn(racket);
        assert.equal(racket.parts.some((part) => part.id === "throat"), d.length - d.headLength > d.handleLength, `${kind} ${seed} throat`);
      }
  });

  test("grips the handle at its middle and faces the head's centre forward", (): void => {
    for (const kind of KINDS) {
      const racket = createRacketArchetype({ kind }, 4);
      const d = drawn(racket);
      const grip = racket.affordance("grip");
      near(grip.frame.translation.y, d.handleLength / 2, `${kind} grip`);
      assert.equal(grip.length, d.handleLength);
      assert.equal(grip.aperture, d.gripDiameter);
      const face = racket.affordance("face");
      near(face.frame.translation.y, d.length - d.headLength / 2, `${kind} face centre`);
      near(AutoMovieArchetypeFrame.axis(face.frame, "y").z, 1, `${kind} face normal`);
      assert.equal(face.width, d.headWidth);
      assert.equal(face.depth, d.headLength);
    }
  });

  test("names each kind and sounds a table tennis bat as wood", (): void => {
    assert.equal(createRacketArchetype({ kind: "tableTennis" }, 1).acoustic, "wood");
    assert.equal(createRacketArchetype({ kind: "tableTennis" }, 1).name, "table tennis bat");
    assert.equal(createRacketArchetype({ kind: "tennis" }, 1).acoustic, "plastic");
  });

  test("draws the tennis head as a rim and a string bed over a hidden collider", (): void => {
    const racket = createRacketArchetype({ kind: "tennis" }, 1);
    for (const id of ["head-rim", "head-strings"]) assert(racket.parts.some((part) => part.id === id), id);
  });
});
