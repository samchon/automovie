import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFork } from "./AutoMovieArchetypeFork";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";

test("stands a spoon on its butt with its bowl open to the front", () => {
  assertObjectPart(AutoMovieArchetypeSpoon.part(), { kg: 0.04, size: [undefined, 0.15, undefined], tolerance: 1e-4 });
  readObjects({ spoon: AutoMovieArchetypeSpoon.part() }, ({ site, extent }) => {
    const face = site("spoon", "face");
    assertTriple(face.at, [0, 0.13, 0], "middle of the bowl");
    assertTriple(face.out, [0, 0, 1], "the bowl opens to the front");
    assertTriple(site("spoon", "grip").at, [0, 0.055, 0], "the whole handle is held");
    // The bowl is a fifth of its 4 cm deep and hangs behind the handle's axis.
    assert.ok(Math.abs(extent("spoon").min.z + 0.008) <= 1e-9, "depth of the bowl");
  });
});

test("mounts one other handle on a spoon and a fork", () => {
  const handle: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.015, height: 0.1, depth: 0.01 },
      material: "wood",
      weight: { type: "measured", kg: 0.012 },
    },
    ports: { base: { frame: { xyz: [0, -0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: { frame: { xyz: [0, 0.01, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  readObjects({ spoon: AutoMovieArchetypeSpoon.part({ handle }), fork: AutoMovieArchetypeFork.part({ handle }) }, ({ site }) => {
    // It hangs below the bowl at 11 cm and below the blade at 14.5 cm.
    assertTriple(site("spoon", "grip").at, [0, 0.11 - 0.06, 0], "spoon");
    assertTriple(site("fork", "grip").at, [0, 0.145 - 0.06, 0], "fork");
  });
});
