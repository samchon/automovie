import type { IAutoMovieModelDrawing, IAutoMovieModelDrawingFinish } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { finishDrawn } from "../drawing-finish/finishDrawn";
import { finishRuler } from "../drawing-finish/finishRuler";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { meridianPoints } from "./meridianPoints";
import { modelDrawingMesh } from "./modelDrawingMesh";
import { prepareScaleProfile } from "./prepareScaleProfile";

const samples = [[0, 1], [0.5, 2], [1, 0.5]] as const;
const span: IAutoMovieModelDrawing.IRadialSpan = {
  samples, span: [0.25, 0.75], length: 2, radii: [1, 0.5],
};

test("cut positions interpolate the scale before the local taper and exact cuts do not repeat rows", () => {
  const expected = [{ x: 1.5, y: 0 }, { x: 1.5, y: 1 }, { x: 0.625, y: 2 }];
  assert.deepEqual(meridianPoints([span], "explicit"), expected);
  assert.deepEqual(meridianPoints([{ ...span, span: [0.5, 1] }], "explicit"),
    [{ x: 2, y: 0 }, { x: 0.25, y: 2 }]);
  const bore = [{ x: 0.25, y: 2 }, { x: 0.25, y: 0 }];
  const drawn = modelDrawingMesh({ type: "revolve", profile: [span, ...bore], closed: true });
  assert.deepEqual(drawn, modelDrawingMesh({
    type: "revolve", profile: [...expected, ...bore, expected[0]!],
  }));
  assert.ok(inspectMeshTopology(drawn).watertight);
  const base = { x: 0, y: 0 };
  assert.deepEqual(meridianPoints([base, expected[0]!, span, expected[2]!, ...bore], "explicit"),
    [base, ...expected, ...bore]);
});

test("a finish scales only one half axis of inherited ellipses, preserving the centre and unit offset", () => {
  const half = { x: 0.25, y: 1, z: 0.125 };
  const ruler = finishRuler(half, 0.25);
  const cell = { half, middle: { x: 0, y: 0, z: 0 } };
  const draw = (form: IAutoMovieModelDrawingFinish.IDrawn) => finishDrawn(form, ruler, cell);
  const ellipse = { type: "ellipse", centre: [0.25, 0.125] } as const;
  const form: IAutoMovieModelDrawingFinish.IDrawn = {
    type: "drawn", axis: "y", stations: [
      { at: 0, section: ellipse }, { at: [0.25, 2], scale: 0.75 }, { at: 1 },
    ],
  };
  for (const axis of ["u", "v"] as const) {
    const profiled = draw({ ...form, scale: { axis, samples } });
    assert.deepEqual(profiled, draw({ ...form, stations: form.stations.map((station, i) => {
      const by = [1, 2, 0.5][i]!;
      return { ...station, section: { ...ellipse, half: axis === "u" ? [by, 1] : [1, by] } };
    }) }));
  }
});

test("a scale profile refuses extrapolation, reversed cuts, nonpositive scales and duplicate positions", () => {
  for (const spanEnds of [[0, 0], [1, 0.5], [-1, 0.5], [0, 2]] as const)
    assert.throws(() => meridianPoints([{ ...span, span: spanEnds }], "explicit"), RangeError);
  for (const bad of [[[0, 1]], [[0, 1], [1, 0]], [[0, 2], [0, 1]], [[1, 1], [0, 1]]] as const)
    assert.throws(() => prepareScaleProfile({ samples: bad }), RangeError);
  const large = prepareScaleProfile({ samples: [[-Number.MAX_VALUE, 1], [Number.MAX_VALUE, 3]] });
  assert.equal(large(0), 2);
});
