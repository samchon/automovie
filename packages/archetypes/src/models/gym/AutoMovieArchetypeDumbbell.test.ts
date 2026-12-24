import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDensity } from "../core/AutoMovieArchetypeDensity";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeDumbbell } from "./AutoMovieArchetypeDumbbell";

const location = { file: "src/models/gym/AutoMovieArchetypeDumbbell.test.ts", line: 11, column: 18 };
/** A light, a middle and a heavy one, each with a handle of its own. */
const SETS = [
  { mass: 4, handle: 0.11, diameter: 0.028, squat: 1.2 },
  { mass: 14, handle: 0.125, diameter: 0.032, squat: 0.9 },
  { mass: 45, handle: 0.14, diameter: 0.035, squat: 0.8 },
] as const;

describe("AutoMovieArchetypeDumbbell", (): void => {
  test("grows two equal steel heads until the whole weighs what is stated", (): void => {
    const radii: number[] = [];
    for (const params of SETS) {
      const { model, reader, affordance } = prepareArchetype(
        AutoMovieArchetypeDumbbell.create({ location, kind: "fixed", ...params }),
      );
      const left = archetypeExtent(reader, "x", ["head-left"]);
      const right = archetypeExtent(reader, "x", ["head-right"]);
      const radius = archetypeExtent(reader, "z", ["head-left"]).size / 2;
      const handle = model.masses.handle!;
      const solid = Math.PI * (params.diameter / 2) ** 2 * params.handle * AutoMovieArchetypeDensity.STEEL;
      assert.ok(Math.abs(handle / solid - 1) <= 0.01, `steel handle: ${handle} of ${solid}`);
      assertNear(model.properties!.mass, params.mass, "mass");
      assertNear(model.masses["head-left"]!, (params.mass - handle) / 2, "left head's mass");
      assertNear(model.masses["head-right"]!, model.masses["head-left"]!, "equal heads");
      assertNear(left.size, params.squat * radius, "head thickness");
      // Head and handle are cylinders of one steel, so their masses go as their volumes.
      assertNear(
        model.masses["head-left"]! / handle,
        (radius ** 2 * left.size) / ((params.diameter / 2) ** 2 * params.handle), "head for its size",
      );
      assertNear(left.low, params.handle / 2, "left head on the handle's end");
      assertNear(right.high, -params.handle / 2, "right head on the handle's end");
      assertNear(affordance("grip").length!, params.handle, "grip");
      assertNear(affordance("grip").aperture!, params.diameter, "handle");
      radii.push(radius);
    }
    assert.ok(radii[0]! < radii[1]! && radii[1]! < radii[2]!, "a heavier one is larger");
  });

  test("refuses a dumbbell without a handle or a weight", (): void => {
    const create = (params: Partial<AutoMovieArchetypeDumbbell.IParams>) =>
      AutoMovieArchetypeDumbbell.create({ location, kind: "fixed", ...SETS[1], ...params });
    assertArchetypeRefused(create({ handle: 0 }), /Measured handle dimensions/);
    assertArchetypeRefused(create({ mass: 0 }), /Complete dumbbell mass/);
  });
});
