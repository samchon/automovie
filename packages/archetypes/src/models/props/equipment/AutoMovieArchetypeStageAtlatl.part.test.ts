import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";

test("stands an atlatl along +Y at its published length and reference mass", () => {
  const part = AutoMovieArchetypeStageAtlatl.part();
  const length = 0.6604;
  const width = 0.034925;
  assertObjectPart(part, {
    kg: AutoMovieArchetypeStageAtlatl.REFERENCE.mass!,
    size: [width, length, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "spur"]);
});

test("places the grip facing -Z near the butt and the spur pointing back along -Y", () => {
  const length = 0.6604;
  const gripSetback = 0.1016;
  const spurSetback = 0.0762;
  return readObjects({ atlatl: AutoMovieArchetypeStageAtlatl.part() }, ({ site }) => {
    assertTriple(site("atlatl", "grip").at, [0, 0.5 * gripSetback, 0], "grip");
    assertTriple(site("atlatl", "grip").out, [0, 0, -1], "grip out");
    assertTriple(
      site("atlatl", "spur").at,
      [0, length - spurSetback, 0.5 * AutoMovieArchetypeStageAtlatl.REFERENCE.thickness! + AutoMovieArchetypeStageAtlatl.REFERENCE.spurRise!],
      "spur",
    );
    assertTriple(site("atlatl", "spur").out, [0, -1, 0], "spur out");
  });
});

test("uses the same measured spur and grip in both declarations", () => {
  const sizes = {
    length: 0.59, width: 0.036, thickness: 0.014, gripSetback: 0.094, spurSetback: 0.06,
    spurWidth: 0.009, spurLength: 0.019, spurRise: 0.008, build: { point: 0.4 },
  };
  const { model, site } = prepareArchetype(AutoMovieArchetypeStageAtlatl.create({ ...sizes, mass: 0.25 }, 1));
  const part = AutoMovieArchetypeStageAtlatl.part({ ...sizes, kg: 0.25 });
  assert.ok(Math.abs(model.properties!.mass - 0.25) <= 1e-9);
  readObjects({ part }, (built) => {
    assert.ok(Math.abs(built.weigh("part").mass - 0.25) <= 1e-9);
    for (const [name, expected] of [
      ["grip", [0, 0.047, 0]], ["spur", [0, 0.53, 0.015]],
    ] as const) {
      const at = site(name);
      assertTriple([at.x, at.y, at.z], expected, name);
      assertTriple(built.site("part", name).at, expected, name);
    }
  });
  readPartPieces(part, (extent) => {
    const spur = extent("spur");
    assertTriple([spur.x.size, spur.y.size, spur.z.size], [0.009, 0.019, 0.008], "spur");
    assert.ok(Math.abs(extent("shaft").x.size - 0.036) <= 1e-9);
  });
});
