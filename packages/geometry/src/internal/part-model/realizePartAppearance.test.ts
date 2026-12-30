import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeStrut,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { rotateVector } from "../rotation/quaternion";

const axis = {
  type: "strut",
  from: { part: null, offset: { x: 1, y: 2, z: 3 } },
  to: { part: null, offset: { x: 4, y: 6, z: 3 } },
} as const;

// Read the published drawing in the original span's axes after reversing the use transform.
function draw(
  shape: IAutoMovieModelShapeStrut,
  drawing: NonNullable<IAutoMoviePartLeaf["drawing"]>,
  factor = 1,
  mirror?: "y",
) {
  const result = AutoMovieGeometryModel.assemblePart({
    id: "bar", detail: "high",
    root: {
      scale: factor, mirror,
      part: {
        type: "leaf", ports: {},
        element: { shape, color: "#888888", roughness: 0.4, weight: { type: "measured", kg: 1 } },
        drawing,
      },
    },
  });
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  const base = result.value.scene.parts[0]!;
  const appearance = AutoMovieGeometryModel.realizePartAppearance(result.value);
  assert.ok(appearance.success, JSON.stringify(appearance.success || appearance.errors));
  assert.deepEqual(appearance.warnings ?? [], []);
  const part = appearance.value.parts[0]!;
  assert.ok(part.geometry.type === "mesh" && part.transform);
  const { positions } = part.geometry.mesh;
  const { translation, rotation } = part.transform;
  const points: { along: number; across: number; depth: number; radius: number }[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const point = rotateVector(rotation, { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! });
    const x = (point.x + translation.x) / factor - 1;
    const y = (point.y + translation.y) / (mirror ? -factor : factor) - 2;
    const across = (point.z + translation.z) / factor - 3;
    const depth = 0.8 * x - 0.6 * y;
    points.push({ along: 0.6 * x + 0.8 * y, across, depth, radius: Math.sqrt(across * across + depth * depth) });
  }
  assert.ok(points.length > 0);
  assert.deepEqual(part.transform, base.transform);
  assert.equal(result.value.scene.parts[0], base);
  return points;
}

test("places a rectangular strut finish along its trimmed section axes", () => {
  const points = draw({
    ...axis, section: { width: 0.4, depth: 0.2, across: { x: 0, y: 0, z: 1 } }, rim: "both",
  }, { type: "finish", bodies: [{ form: { type: "block", edge: 0.01, cut: true } }] }, 2, "y");
  assert.ok(nclose(Math.max(...points.map((p) => p.across)), 0.2, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.depth)), 0.1, 1e-12));
  assert.ok(nclose(Math.min(...points.map((p) => p.along)), 0.075, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.along)), 4.925, 1e-12));
});

test("keeps a tapered strut bore and the extended rim in a mirrored wall finish", () => {
  const points = draw({ ...axis, wall: {
    from: { outer: 0.2, inner: 0.15 }, to: { outer: 0.1, inner: 0.06 },
    overlap: { normal: { x: 0, y: 1, z: 0 }, depth: 0.05 },
  } }, { type: "finish", bodies: [{ form: {
    type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
  } }] }, 2, "y");
  for (const [end, inner, outer] of [[-0.2, 0.15, 0.2], [5, 0.06, 0.1]] as const) {
    const rim = points.filter((p) => nclose(p.along, end, 1e-12)).map((p) => p.radius);
    assert.ok(rim.length > 0);
    assert.ok(nclose(Math.min(...rim), inner, 1e-12));
    assert.ok(nclose(Math.max(...rim), outer, 1e-12));
  }
});

test("centres an explicit revolve on a round strut of stated radial length", () => {
  const points = draw({ ...axis, radius: 0.1, length: { radii: 8 } }, {
    type: "revolve", profile: [{ x: 0.1, y: -0.4 }, { x: 0.1, y: 0.4 }],
  });
  assert.ok(nclose(Math.min(...points.map((p) => p.along)), 0, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.along)), 0.8, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.radius)), 0.1, 1e-12));
});
