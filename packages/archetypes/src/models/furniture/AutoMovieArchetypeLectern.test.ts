import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeLectern } from "./AutoMovieArchetypeLectern";

for (const params of [
  { mass: 22, width: 0.58, height: 1.16, depth: 0.4, slope: 15, slab: 0.02 },
  { mass: 30, width: 0.72, height: 1.3, depth: 0.46, slope: 25, slab: 0.025 },
])
  test(`the ${params.slope} degree lectern has a paper stop above the speaker edge and a recessed foot`, () => {
    const create = AutoMovieArchetypeLectern.create;
    const low = create({ ...params, detail: "low" });
    const high = create({ ...params, detail: "high" });
    const { drawings, ...physical } = high;
    assert.deepEqual(create(params), low);
    assert.deepEqual(physical, low);
    assert.ok(drawings?.length);
    const detail = assertArchetypeDetail(low, high);
    const { width, height, depth, slope, slab } = params;
    const radians = slope * Math.PI / 180;
    const c = AutoMovieGeometryMath.cos(radians);
    const s = AutoMovieGeometryMath.sin(radians);
    const run = depth * c;
    const rear = height - slab * c;
    assertDrawnBounds(detail, "cabinet", [-width / 2, 0, -run / 2 - 0.008], [width / 2, rear, run / 2]);
    const foot = detail.after("cabinet").filter(({ y }) => Math.abs(y) < 1e-9);
    assertNear(Math.max(...foot.map(({ z }) => Math.abs(z))), run / 2 - 0.02, "foot setback");
    const face = prepareArchetype(high).site("face");
    assertNear(face.y, height - depth * s, "speaker edge");
    assertNear(face.z, run / 2 + slab * s, "overhang");
    assert.ok(detail.drawn.has("surface"));
    const edge = detail.after("surface").map(({ x, y, z }) => ({
      x, up: (y - face.y) * c + (z - face.z) * s, back: (y - face.y) * s - (z - face.z) * c,
    }));
    const stop = edge.filter(({ up }) => up > 1e-9);
    assertNear(Math.max(...stop.map(({ up }) => up)), 0.6 * slab, "paper stop");
    assertNear(Math.min(...stop.map(({ back }) => back)), 0.15 * slab, "stop setback");
    assertNear(Math.max(...stop.map(({ x }) => x)), 0.46 * width, "stop end");
    assertNear(Math.min(...edge.map(({ up }) => up)), -slab, "board thickness");
  });

test("a nested lectern keeps its parent connection on the board even when a raised stop is drawn", () => {
  function attach(detail: "low" | "high", height: number, wrapped: boolean) {
    const lectern = AutoMovieArchetypeLectern.create({ mass: 22, height, depth: 0.4, slope: 15, slab: 0.02, detail });
    const carrier: IAutoMovieModelDeclaration = {
      type: "model", id: "carrier", name: "Carrier", physics: null,
      draw: { family: "carrier", units: {} },
      parts: [{ id: "desk", shape: { type: "assembly", model: lectern } }],
    };
    const mount: IAutoMovieModelDeclaration = {
      type: "model", id: "mount", name: "Mount", physics: null,
      draw: { family: "mount", units: {} },
      parts: [
        { id: "child", shape: { type: "assembly", model: wrapped ? carrier : lectern } },
        { id: "pin", shape: { type: "sphere", radius: 0.002 } },
      ],
      connections: [{
        parent: {
          part: { path: wrapped ? ["child", "desk", "surface"] : ["child", "surface"] },
          align: { y: "max", z: "max" },
        },
        child: { part: "pin" },
      }],
    };
    const { model } = prepareArchetype(mount);
    const pin = model.parts.find(part => part.name === "pin")?.transform;
    const surface = model.parts.find(part => part.name === "surface");
    assert.ok(pin && surface);
    const face = prepareArchetype(lectern).site("face");
    assertNear(pin.translation.y, face.y, "board height");
    assertNear(pin.translation.z, face.z, "board edge");
    return { pin, geometry: surface.geometry };
  }
  for (const wrapped of [false, true]) {
    const low = attach("low", 1.16, wrapped);
    const high = attach("high", 1.16, wrapped);
    assert.deepEqual(high.pin, low.pin);
    assert.notDeepEqual(high.geometry, low.geometry);
    const raised = attach("high", 1.3, wrapped);
    assertNear(raised.pin.translation.y - high.pin.translation.y, 0.14, "parent follows height edit");
  }
});
