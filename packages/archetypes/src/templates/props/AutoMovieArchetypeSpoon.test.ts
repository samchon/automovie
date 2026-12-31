import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";

test("stands a spoon on its butt with its bowl open to the front", () => {
  assertObjectPart(AutoMovieArchetypeSpoon.part(), { kg: 0.04, size: [undefined, 0.15, undefined], tolerance: 1e-4 });
  readObjects({ spoon: AutoMovieArchetypeSpoon.part() }, ({ site }) => {
    const face = site("spoon", "face");
    assertTriple(face.at, [0, 0.13, 0], "middle of the bowl");
    assertTriple(face.out, [0, 0, 1], "the bowl opens to the front");
    assertTriple(site("spoon", "grip").at, [0, 0.055, 0], "the handle is held");
  });
});

test("honours authored spoon dimensions and measured mass", () =>
  assertObjectPart(AutoMovieArchetypeSpoon.part({ length: 0.2, bowl: 0.05, gripDiameter: 0.012, kg: 0.05 }), {
    kg: 0.05,
    size: [0.05, 0.2, 0.05],
    tolerance: 1e-4,
  }));

test("supports oval spoon bowl via bowlWidth and bowlDepth", () =>
  assertObjectPart(
    AutoMovieArchetypeSpoon.part({ length: 0.2, bowl: 0.065, bowlWidth: 0.044, bowlDepth: 0.011, kg: 0.06 }),
    { kg: 0.06, size: [0.044, 0.2, 0.011], tolerance: 1e-4 },
  ));
