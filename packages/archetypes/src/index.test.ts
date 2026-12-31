import assert from "node:assert/strict";
import { test } from "vitest";

import * as root from "./index";
import { AutoMovieArchetypePart } from "./primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "./primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "./primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "./primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFit } from "./primitives/physics/AutoMovieArchetypeFit";
import { AutoMovieArchetypeMatter } from "./primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "./primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBar } from "./primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "./primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeCord } from "./primitives/media/AutoMovieArchetypeCord";

test("the package entry exposes the migrated two-layer primitives", () => {
  assert.equal(root.AutoMovieArchetypePart, AutoMovieArchetypePart);
  assert.equal(root.AutoMovieArchetypeMeasure, AutoMovieArchetypeMeasure);
  assert.equal(root.AutoMovieArchetypeLocalFrame, AutoMovieArchetypeLocalFrame);
  assert.equal(root.AutoMovieArchetypeContact, AutoMovieArchetypeContact);
  assert.equal(root.AutoMovieArchetypeFit, AutoMovieArchetypeFit);
  assert.equal(root.AutoMovieArchetypeMatter, AutoMovieArchetypeMatter);
  assert.equal(root.AutoMovieArchetypeUnits, AutoMovieArchetypeUnits);
  assert.equal(root.AutoMovieArchetypeBar, AutoMovieArchetypeBar);
  assert.equal(root.AutoMovieArchetypeSketch, AutoMovieArchetypeSketch);
  assert.equal(root.AutoMovieArchetypeCord, AutoMovieArchetypeCord);
  for (const operation of ["coat", "attach", "ground", "ball", "slot", "course"] as const)
    assert.equal(typeof root.AutoMovieArchetypePart[operation], "function", operation);
});
