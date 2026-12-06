import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tangent } from "./tangent";

test("runs along the rim right-handed about the axis: axis × inward, of unit length", (): void => {
  // A wheel turning about +Y whose centre lies toward -X of the contact:
  // Y × (-X) = +Z, however long the given directions are.
  const rim: IAutoMovieVector3 = tangent({
    type: "ring",
    axis: { x: 0, y: 3, z: 0 },
    inward: { x: -2, y: 0, z: 0 },
    radius: 0.2,
  });
  assert.ok(vclose(rim, { x: 0, y: 0, z: 1 }, 1e-12));
});

test("lies across both the axis and the direction to the centre", (): void => {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({ x: 1, y: 2, z: -1 });
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({ x: 1, y: 0, z: 1 });
  const rim: IAutoMovieVector3 = tangent({ type: "ring", axis, inward, radius: 0.3 });
  assert.ok(Math.abs(AutoMovieEngineVector3.dot(rim, axis)) < 1e-12);
  assert.ok(Math.abs(AutoMovieEngineVector3.dot(rim, inward)) < 1e-12);
  assert.ok(Math.abs(AutoMovieEngineVector3.length(rim) - 1) < 1e-12);
});
