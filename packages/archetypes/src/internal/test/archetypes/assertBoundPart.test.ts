import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IWorkedPart } from "./IWorkedPart";
import { assertBoundPart } from "./assertBoundPart";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Turn = readonly [number, number, number, number];

const IDENTITY: Turn = [0, 0, 0, 1];
const Y_TO_POS_Z: Turn = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];

/** Two blocks of 1 kg that stand `size` to either side, with a grip that looks up. */
function dumbbell(
  size: Measure,
  { turn = IDENTITY, spread = 1 }: {
    readonly turn?: Turn;
    readonly spread?: number;
  } = {},
): IAutoMoviePartAssembly {
  const block = () => AutoMovieArchetypePart.leaf({
    element: {
      material: "steel",
      color: "#444444",
      weight: { type: "measured", kg: 1 },
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY), "base") },
  });
  const base = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], IDENTITY), "both");
  const gripFrame = AutoMovieArchetypeLocalFrame.quaternion([0, 0.1, 0], turn);
  return AutoMovieArchetypePart.assemble({
    base: "weights",
    uses: {
      weights: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(
        {
          base,
          leftMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([spread, size]), 0.05, 0], IDENTITY), "support"),
          rightMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-spread, size]), 0.05, 0], IDENTITY), "support"),
          grip: AutoMovieArchetypeLocalFrame.port(gripFrame, "support"),
        },
        { grip: { frame: gripFrame, surface: { type: "point" } } },
      )),
      left: AutoMovieArchetypePart.use(block()),
      right: AutoMovieArchetypePart.use(block()),
    },
    joins: {
      leftMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("weights", "leftMount"), AutoMovieArchetypePart.ref("left", "base")),
      rightMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("weights", "rightMount"), AutoMovieArchetypePart.ref("right", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("weights", "base"),
      grip: AutoMovieArchetypePart.ref("weights", "grip"),
    },
    sites: { grip: AutoMovieArchetypePart.ref("weights", "grip") },
  });
}

/** A cube of 1 kg has 1/6 of 0.1² about each axis, and 0.3² for its distance. */
const WORKED: IWorkedPart = {
  mass: 2,
  center: [0, 0.05, 0],
  inertia: { xx: 0.01 / 3, yy: 0.18 + 0.01 / 3, zz: 0.18 + 0.01 / 3, xy: 0, xz: 0, yz: 0 },
  sites: { grip: { at: [0, 0.1, 0], out: [0, 1, 0] } },
};

test("accepts equal forms that meet the values worked out by hand", () =>
  assertBoundPart("m", 0.3, (size) => dumbbell(size), WORKED));

test("rejects a site that is turned under its old name", () => {
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) =>
      dumbbell(size, typeof size === "number" ? {} : { turn: Y_TO_POS_Z }), WORKED),
    /of the named size/,
  );
  // Both forms are wrong alike, so only the value worked out by hand tells it.
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) => dumbbell(size, { turn: Y_TO_POS_Z }), WORKED),
    /literal: grip out y is .* and not 1/,
  );
});

test("rejects a wrong inertia of equal mass and center", () => {
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) =>
      dumbbell(size, typeof size === "number" ? {} : { spread: 1.01 }), WORKED),
    /of the named size/,
  );
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) => dumbbell(size, { spread: 1.01 }), WORKED),
    /literal: inertia yy is .* and not 0\.18/,
  );
});
