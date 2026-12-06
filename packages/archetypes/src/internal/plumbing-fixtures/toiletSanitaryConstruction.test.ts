import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";
import { toiletSanitaryConstruction } from "./toiletSanitaryConstruction";

// A 0.7 m long toilet, seat 0.43 m up and 0.45 m deep, so the hinge is 0.25 m
// from the wall; the bowl stops a 25 mm ring under the seat, at 0.405 m; the
// 0.18 m tank stands 19 mm off the wall up to 0.75 m.
const DRAWN: SanitaryConstructionDrawn = { seat: 0.43, width: 0.36, length: 0.7, seatDepth: 0.45, tankDepth: 0.18, tankWidth: 0.5, tankTop: 0.75 };

describe("toiletSanitaryConstruction", (): void => {
  test("stacks the ring on the bowl, stands the lid open at the hinge and sets the tank 19 mm off the wall", (): void => {
    const toilet = built();
    box(toilet.parts, "bowl", [0.36, 0.405, 0.681], { x: 0, y: 0.2025, z: 0.3595 });
    box(toilet.parts, "ring", [0.36, 0.025, 0.45], { x: 0, y: 0.4175, z: 0.475 });
    box(toilet.parts, "lid", [0.36, 0.45, 0.02], { x: 0, y: 0.655, z: 0.24 });
    box(toilet.parts, "tank", [0.5, 0.345, 0.18], { x: 0, y: 0.5775, z: 0.109 });
  });

  test("seats the user at the bowl's front edge and swings the lid a quarter turn about +X", (): void => {
    const toilet = built();
    const seat = toilet.affordance("seat");
    near(seat.frame.translation, { x: 0, y: 0.43, z: 0.7 });
    assert.deepEqual([seat.width, seat.depth], [0.36, 0.45]);
    const lid = toilet.affordance("lid");
    near(lid.frame.translation, { x: 0, y: 0.43, z: 0.25 });
    assert.equal(lid.travel, 90);
    assert.deepEqual(lid.parts, ["lid"]);
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSanitary.Dimension> = new AutoMovieArchetypeDrawSession(
    "sanitary",
    AutoMovieArchetypeSanitary.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "ceramic", name: "toilet", draw });
  toiletSanitaryConstruction(builder, DRAWN);
  return builder.build(30);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: readonly [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate): boolean => candidate.id === id);
  assert.ok(part && part.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  [width, height, depth].forEach((got: number, axis: number): void =>
    assert.ok(Math.abs(got - (sides[axis] ?? NaN)) <= 1e-12, `${id}: ${got}, ${sides[axis]} expected`),
  );
  near(part.transform?.translation, centre);
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
