import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameInputs } from "./frameInputs";
import { framesPerformer } from "./framesPerformer";
import { placeCamera } from "./placeCamera";
import { preparePlacement } from "./preparePlacement";

type Placement = Parameters<typeof preparePlacement>[0];
type Move = Extract<Placement, { type: "move" }>;
const gate: IAutoMovieFilmView.IProjection = { left: -1, right: 1, top: 0.5, bottom: -0.5, near: 1, far: 20 };
const from: Extract<Placement, { type: "single" }> = {
  type: "single", region: "body", bearing: { x: 0, y: 0, z: 1 },
  point: { x: 0.5, y: 0.5 }, top: 0.25, bottom: 0.75,
};
const move: Move = { type: "move", start: 1, end: 3, from, to: { ...from, bearing: { x: 1, y: 0, z: 0 } } };
const inputs: ReturnType<typeof frameInputs> = frameInputs({
  placement: move, focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0.1 },
  subjects: [{ id: "body", performer: "actor", joints: ["top", "base"], hard: null, dead: null }],
});

function sample(filmSecond: number, x: number): IAutoMoviePerformanceReader.ISample {
  const root: IAutoMovieResolvedCamera = {
    position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    filmSecond, shapes: [], flights: [], inHand: [], groupContacts: [], effects: [],
    performers: [{
      id: "actor", root, placement: null, bones: null, polygon: null, motion: null, clinical: null,
      velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null,
      frames: inputs.frames.map((frame, i): IAutoMoviePerformanceReader.IFrame => ({
        ...frame, world: {
          translation: { x, y: i === 0 ? 2 : 0, z: 0 }, rotation: root.rotation, scale: { x: 1, y: 1, z: 1 },
        },
      })),
    }],
  };
}

test("a move uses both current compositions only inside the shot-local interval", (): void => {
  let preparations: number = 0;
  const tracked: Move = {
    ...move, from: { ...from, get bearing(): IAutoMovieVector3 {
      ++preparations;
      return from.bearing;
    } },
  };
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(tracked, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);
  assert.equal(preparations, 1);
  for (const [time, x, cameraX, cameraZ, calls] of [
    [13, 7, 11, 0, 1], [12, 3, 5, 2, 2], [10, 0, 0, 4, 1],
    [14, 8, 12, 0, 1], [11, 1, 1, 4, 1], [11.5, 2, 3, 3, 2], [12, 3, 5, 2, 2],
  ] as const) {
    let count: number = 0;
    const camera: IAutoMovieResolvedCamera | null = plan.value(sample(time, x), null, (key) => {
      ++count;
      return placeCamera(key);
    });
    assert.ok(camera);
    assert.equal(count, calls);
    // Unit quaternion composition and a four-metre rotation round in binary64.
    assert.ok(vclose(camera.position, { x: cameraX, y: 1, z: cameraZ }, 1e-12));
    if (time === 12)
      assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(camera.rotation, { x: 0, y: 0, z: -1 }),
        { x: -Math.SQRT1_2, y: 0, z: -Math.SQRT1_2 }, 1e-12));
    if (time === 11.5)
      assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(camera.rotation, { x: 0, y: 0, z: -1 }),
        { x: -Math.sin(Math.PI / 8), y: 0, z: -Math.cos(Math.PI / 8) }, 1e-12));
  }
  assert.equal(preparations, 1);
});

test("a placement that follows no performer needs the clock alone", (): void => {
  const fixed: Extract<Placement, { type: "fixed" }> = {
    type: "fixed", frame: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const aim: Extract<Placement, { type: "aim" }> = {
    type: "aim", origin: fixed, target: { type: "point", point: { x: 0, y: 0, z: 0 } },
    track: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 },
  };
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(aim, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);
  assert.deepEqual(plan.value({ filmSecond: 12, performers: [] }, null, placeCamera),
    plan.value(sample(12, 5), null, placeCamera));
  assert.deepEqual([fixed, aim].map(framesPerformer), [false, false]);
  const joint: Placement = { ...aim, target: { type: "joint", performer: "actor", joint: "top" } };
  assert.deepEqual([from, move, joint].map(framesPerformer), [true, true, true]);
});

test("a trimmed or held move refuses only the compositions it needs", (): void => {
  const pair: Extract<Placement, { type: "pair" }> = {
    type: "pair", regions: ["body", "other"], points: [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 }],
    theta: 1, phi: 0, up: { x: 0, y: 1, z: 0 },
  };
  const opening: ReturnType<typeof preparePlacement> = preparePlacement({ ...move, to: pair }, inputs, gate, 10, [10, 11]);
  const closing: ReturnType<typeof preparePlacement> = preparePlacement({ ...move, from: pair }, inputs, gate, 10, [13, 13]);
  assert.ok(opening.success && closing.success);
  assert.ok(opening.value(sample(11, 0), null, placeCamera));
  assert.ok(closing.value(sample(13, 0), null, placeCamera));
  const middle: ReturnType<typeof preparePlacement> = preparePlacement(
    { ...move, from: pair, to: pair }, inputs, gate, 10, [12, 12],
  );
  assert.ok(!middle.success);
  assert.deepEqual(middle.errors.map((error) => error.segments), [
    ["placement", "from", "regions", 1], ["placement", "to", "regions", 1],
  ]);
  assert.equal(preparePlacement(pair, inputs, gate, 10, [10, 14]).success, false);
  assert.equal(preparePlacement({ ...move, end: 1 }, inputs, gate, 10, [10, 14]).success, false);
  assert.equal(preparePlacement({ ...move, start: -1 }, inputs, gate, 10, [10, 14]).success, false);
});

test("a move blends from one region to a pair of regions", (): void => {
  const both: ReturnType<typeof frameInputs> = frameInputs({
    placement: move, focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0.1 },
    subjects: [
      { id: "body", performer: "actor", joints: ["top", "base"], hard: null, dead: null },
      { id: "other", performer: "second", joints: ["top", "base"], hard: null, dead: null },
    ],
  });
  const pair: Extract<Placement, { type: "pair" }> = {
    type: "pair", regions: ["body", "other"], points: [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 }],
    theta: 2, phi: 0, up: { x: 0, y: 1, z: 0 },
  };
  const staged: ReturnType<typeof sample> = sample(12, 0);
  const performers: IAutoMoviePerformanceReader.ISample["performers"] = [
    staged.performers[0]!, { ...sample(12, 3).performers[0]!, id: "second" },
  ];
  const plan: ReturnType<typeof preparePlacement> = preparePlacement({ ...move, to: pair }, both, gate, 10, [10, 14]);
  const alone: ReturnType<typeof preparePlacement> = preparePlacement(pair, both, gate, 10, [10, 14]);
  assert.ok(plan.success && alone.success);
  const [open, half, close] = [11, 12, 13].map((filmSecond): IAutoMovieResolvedCamera | null =>
    plan.value({ ...staged, filmSecond, performers }, null, placeCamera));
  assert.ok(open && half && close);
  assert.deepEqual(close, alone.value({ ...staged, performers }, null, placeCamera));
  assert.ok(vclose(half.position, {
    x: (open.position.x + close.position.x) / 2, y: (open.position.y + close.position.y) / 2,
    z: (open.position.z + close.position.z) / 2,
  }, 1e-12));
});

test("a pair names the part of its goal that fixes no camera", (): void => {
  const pair: Extract<Placement, { type: "pair" }> = {
    type: "pair", regions: ["body", "body"], points: [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 }],
    theta: 2 * Math.PI, phi: 0, up: { x: 0, y: 1, z: 0 },
  };
  const refused: ReturnType<typeof preparePlacement> = preparePlacement(pair, inputs, gate, 10, [10, 14]);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map((error) => error.segments), [["placement"]]);
});
