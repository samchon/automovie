import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeFrog } from "./AutoMovieArchetypeFrog";

test("Frog selects a detailed trunk without changing physical parts", () => {
  const frog = AutoMovieArchetypeFrog.part({ length: 0.09, massKg: AutoMovieArchetypeFrog.REFERENCE.mass });
  assertPartDualDetail({ frog });
  assertPartDetail(frog, {
    ports: ["base"],
    state: { leftHindJoint2: -20, rightForeJoint2: 25 },
    label: "Frog",
  });
});

test("Frog preserves custom IJointedBuild bodies, colors and zero mass verbatim", () => {
  const custom = AutoMovieArchetypeFrog.part({
    length: 0.09,
    massKg: 0,
    colors: { skin: "#6b5a36" },
    build: {
      bodies: [
        {
          id: "trunk",
          color: "skin",
          shape: { type: "ellipsoid", radii: [0.3, 0.2, 0.5], at: [0, 0.36, 0] },
        },
      ],
    },
  });
  assert.equal(custom.totalKg, 0);
  assert.ok(custom.uses.trunk !== undefined);
  assert.equal(custom.uses.head, undefined);
  assert.equal((custom.uses.trunk!.part as { readonly element: { readonly color?: string } }).element.color, "#6b5a36");
});
