import { nclose } from "@automovie/config";
import type { IAutoMovieModelAnchor, IAutoMovieModelElement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { length } from "../vectors/vector3";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import { modelAttempt } from "./modelAttempt";

const DOWN = { x: 0, y: -1, z: 0 } as const;

const FLOOR: IAutoMovieModelAnchor = { part: null };

const base: IModelInput = {
  id: "stand", family: "stand", name: "stand", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [], connections: [], joints: [], materials: [], images: [], fragments: [], lines: [],
  physics: { mass: 5, material: "wood" }, sites: [],
};

/** A round leg of a length that turns outward about its top by an unknown angle. */
function leg(id: string, size: number, bearing: number): IAutoMovieModelElement {
  const top: IAutoMovieModelAnchor = { part: null, offset: { y: 0.9 }, axes: "model" };
  const turn = { x: Math.cos(bearing), y: 0, z: -Math.sin(bearing) };
  return { id, shape: { type: "strut", radius: 0.01, round: true, from: top,
    to: { ...top, moves: [{ by: id, turn }], reach: { y: -size } } } };
}

test("a tripod of three unequal legs stands on three feet", (): void => {
  const sizes = { a: 1, b: 1.1, c: 1.2 };
  const feet = Object.keys(sizes);
  const record = assembleTestModel({ ...base,
    parts: Object.entries(sizes).map(([id, size], k) => leg(id, size, k * 2 * Math.PI / 3)),
    unknowns: feet.map((id) => ({ id, min: 0, max: 80, start: 20 })),
    equations: feet.map((id) => ({ type: "on", of: { part: id, farthest: DOWN }, plane: FLOOR })),
    sites: feet.map((id) => ({ id: `${id}Foot`, at: { part: id, farthest: DOWN } })),
  });
  for (const { frame } of record.model.affordances)
    assert.ok(nclose(frame.translation.y, 0, 1e-9));
});

test("the two legs of a folding ladder meet a brace of a stated length", (): void => {
  const side = (id: string, way: 1 | -1): IAutoMovieModelElement => ({ id, shape: { type: "strut", radius: 0.02,
    from: { part: null, moves: [{ by: "height", slide: { x: 0, y: 1, z: 0 } }] },
    to: { part: null, axes: "model", moves: [{ by: "height", slide: { x: 0, y: 1, z: 0 } },
      { by: id, turn: { x: way, y: 0, z: 0 } }], reach: { y: -2 } } } });
  const end = (part: string): IAutoMovieModelAnchor => ({ part, align: { y: "max" } });
  const half = (part: string): IAutoMovieModelAnchor => ({ part, station: { at: 0.5 } });
  const record = assembleTestModel({ ...base, parts: [side("front", 1), side("rear", -1)],
    unknowns: [{ id: "height", min: 0.5, max: 2, start: 1.8 }, { id: "front", min: 0, max: 80, start: 15 },
      { id: "rear", min: 0, max: 80, start: 15 }],
    equations: [
      { type: "distance", of: half("front"), from: half("rear"), distance: 0.6 },
      { type: "on", of: end("front"), plane: FLOOR },
      { type: "on", of: end("rear"), plane: FLOOR },
    ],
    sites: [{ id: "frontEnd", at: end("front") }, { id: "rearEnd", at: end("rear") }],
  });
  const [front, rear] = record.model.affordances.map(({ frame }) => frame.translation);
  assert.ok(nclose(front!.y, 0, 1e-9) && nclose(rear!.y, 0, 1e-9));
  // The brace joins the middles, so the feet stand twice as far apart.
  assert.ok(nclose(length({ x: front!.x - rear!.x, y: 0, z: front!.z - rear!.z }), 1.2, 1e-8));
});

test("a foot that cannot reach the floor with the first three is named, and the model is given", (): void => {
  const heights = [0, 0, 0, 0.02];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  const at = (k: number): IAutoMovieModelAnchor => ({ part: "seat",
    offset: { x: 0.2 * corners[k]![0], y: -0.45 + heights[k]!, z: 0.2 * corners[k]![1] } });
  const input: IModelInput = { ...base,
    parts: [{ id: "seat", shape: { type: "box", width: 0.5, height: 0.04, depth: 0.5 } }],
    connections: [{ parent: { part: null, axes: "model", moves: [
      { by: "height", slide: { x: 0, y: 1, z: 0 } },
      { by: "pitch", turn: { x: 1, y: 0, z: 0 } },
      { by: "roll", turn: { x: 0, y: 0, z: 1 } },
    ] }, child: { part: "seat" } }],
    unknowns: [{ id: "height", min: 0, max: 1 }, { id: "pitch", min: -45, max: 45 }, { id: "roll", min: -45, max: 45 }],
    equations: heights.map((_, k) => ({ type: "on", of: at(k), plane: { part: null, turn: { x: 10 } } })),
  };
  const result = modelAttempt("model.assembly", () => assembleTestModel(input));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["equations", 3]]);
  assert.match(result.errors[0]!.reason, /is missing/);
});
