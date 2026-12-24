import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameInputs } from "./frameInputs";
import { framesPerformer } from "./framesPerformer";
import { placeCamera } from "./placeCamera";
import { preparePlacement } from "./preparePlacement";

const NO_PARENT: ReadonlyMap<object, IAutoMovieRigidTransform> = new Map();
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
    const camera: IAutoMovieResolvedCamera | null = plan.value(sample(time, x), NO_PARENT, (key) => {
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
  assert.deepEqual(plan.value({ filmSecond: 12, performers: [] }, NO_PARENT, placeCamera),
    plan.value(sample(12, 5), NO_PARENT, placeCamera));
  assert.deepEqual([fixed, aim].map(framesPerformer), [false, false]);
  const joint: Placement = { ...aim, target: { type: "joint", performer: "actor", joint: "top" } };
  assert.deepEqual([from, move, joint].map(framesPerformer), [true, true, true]);
});

test("a move asks only the compositions it needs, and stays where another has no place", (): void => {
  const pair: Extract<Placement, { type: "pair" }> = {
    type: "pair", regions: ["body", "other"], points: [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 }],
    theta: 1, phi: 0, up: { x: 0, y: 1, z: 0 },
  };
  const opening: ReturnType<typeof preparePlacement> = preparePlacement({ ...move, to: pair }, inputs, gate, 10, [10, 11]);
  const closing: ReturnType<typeof preparePlacement> = preparePlacement({ ...move, from: pair }, inputs, gate, 10, [13, 13]);
  assert.ok(opening.success && closing.success);
  assert.ok(opening.value(sample(11, 0), NO_PARENT, placeCamera));
  assert.ok(closing.value(sample(13, 0), NO_PARENT, placeCamera));
  const middle: ReturnType<typeof preparePlacement> = preparePlacement(
    { ...move, from: pair, to: pair }, inputs, gate, 10, [12, 12],
  );
  assert.ok(!middle.success);
  assert.equal(middle.value, null);
  assert.deepEqual(middle.errors.map((error) => error.segments), [
    ["placement", "from", "regions", 1], ["placement", "to", "regions", 1],
  ]);
  assert.equal(preparePlacement(pair, inputs, gate, 10, [10, 14]).value, null);
  // The camera of `from` stands four metres in front of the middle of the body.
  for (const [faulty, segments] of [
    [{ ...move, end: 1 }, ["placement"]], [{ ...move, start: -1 }, ["placement"]],
    [{ ...move, to: pair }, ["placement", "to", "regions", 1]],
  ] as const) {
    const held: ReturnType<typeof preparePlacement> = preparePlacement(faulty, inputs, gate, 10, [10, 14]);
    assert.ok(!held.success && held.value);
    assert.deepEqual(held.errors.map((error) => error.segments), [segments]);
    assert.ok(vclose(held.value(sample(14, 0), NO_PARENT, placeCamera)!.position, { x: 0, y: 1, z: 4 }, 1e-12));
  }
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
    plan.value({ ...staged, filmSecond, performers }, NO_PARENT, placeCamera));
  assert.ok(open && half && close);
  assert.deepEqual(close, alone.value({ ...staged, performers }, NO_PARENT, placeCamera));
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

test("keys lead through any placements, hold outside and follow their easing", (): void => {
  const stand = (x: number): Extract<Placement, { type: "fixed" }> => ({
    type: "fixed", frame: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const [a, b, c] = [stand(0), stand(8), stand(8)];
  const keys: Extract<Placement, { type: "keys" }> = { type: "keys", keys: [
    { seconds: 1, placement: a, easing: "easeInOut" }, { seconds: 3, placement: b, easing: "step" },
    { seconds: 4, placement: c }, { seconds: 6, placement: from },
  ] };
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(keys, inputs, gate, 10, [10, 20]);
  assert.ok(plan.success);
  const at = (second: number): number => plan.value(sample(10 + second, 0), NO_PARENT, placeCamera)!.position.x;
  // Half of the way at half of the time, an eighth of it at a quarter.
  for (const [second, x] of [[0, 0], [1, 0], [1.5, 1], [2, 4], [2.5, 7], [3, 8], [3.9, 8], [4, 8], [5, 4], [6, 0], [9, 0]] as const)
    assert.ok(Math.abs(at(second) - x) < 1e-12, `${second}`);
  // The last key frames the body, so the camera ends where that placement alone puts it.
  const alone: ReturnType<typeof preparePlacement> = preparePlacement(from, inputs, gate, 10, [10, 20]);
  assert.ok(alone.success);
  assert.deepEqual(plan.value(sample(16, 3), NO_PARENT, placeCamera), alone.value(sample(16, 3), NO_PARENT, placeCamera));

  // Each fixed key may ride another anchor.
  const parents = new Map([[a, { position: { x: 0, y: 5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }]]);
  assert.equal(plan.value(sample(10, 0), parents, placeCamera)!.position.y, 5);
  assert.equal(plan.value(sample(13, 0), parents, placeCamera)!.position.y, 0);

  // Keys that make no way hold the camera at the first of them, which frames the body here.
  const reversed: ReturnType<typeof preparePlacement> = preparePlacement({ ...keys, keys: [...keys.keys].reverse() }, inputs, gate, 10, [10, 20]);
  const outside: ReturnType<typeof preparePlacement> = preparePlacement(
    { ...move, easing: { x1: 0.5, y1: 1.5, x2: 0.5, y2: 1 } }, inputs, gate, 10, [10, 14]);
  for (const held of [reversed, outside]) {
    assert.ok(!held.success && held.value);
    assert.deepEqual(held.value(sample(13, 3), NO_PARENT, placeCamera), alone.value(sample(13, 3), NO_PARENT, placeCamera));
  }
});

test("a single composition turns with its up guide", (): void => {
  const lying: ReturnType<typeof preparePlacement> = preparePlacement({ ...from, up: { x: 1, y: 0, z: 0 } }, inputs, gate, 10, [10, 14]);
  assert.ok(lying.success);
  const wide: IAutoMoviePerformanceReader.ISample = sample(12, 0);
  // Upright in the picture is world +X, so the region must extend along X.
  const [subject] = wide.performers;
  const turned = { ...wide, performers: [{ ...subject!, frames: subject!.frames.map((frame, i) => ({
    ...frame, world: { ...frame.world, translation: { x: i === 0 ? 2 : 0, y: 0, z: 0 } },
  })) }] };
  const camera: IAutoMovieResolvedCamera | null = lying.value(turned, NO_PARENT, placeCamera);
  assert.ok(camera);
  assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(camera.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(camera.position, { x: 1, y: 0, z: 4 }, 1e-12));
  assert.ok(!preparePlacement({ ...from, up: from.bearing }, inputs, gate, 10, [10, 14]).success);
});
