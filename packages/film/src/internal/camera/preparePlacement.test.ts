import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieShotRegion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICameraSample } from "./ICameraSample";
import { blendAround } from "./blendAround";
import { frameInputs } from "./frameInputs";
import { framesPerformer } from "./framesPerformer";
import { picturePoint } from "./picturePoint";
import { placeCamera } from "./placeCamera";
import { prepareBlendAround } from "./prepareBlendAround";
import { prepareKeyTrack } from "./prepareKeyTrack";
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
  subjects: [region("body", "actor")],
});

/** A region of the top and the base of a body. */
function region(id: string, body: string): IAutoMovieShotRegion {
  return { id, frames: [{ type: "body", body, frame: "top" }, { type: "body", body, frame: "base" }], hard: null, dead: null };
}

/** One body for each region, on the x axis. The top of its region lies at `top` from its base. */
function sample(
  filmSecond: number, places: number | readonly number[], top: IAutoMovieVector3 = { x: 0, y: 2, z: 0 }, framed: ReturnType<typeof frameInputs> = inputs,
): ICameraSample {
  const points: Map<object, IAutoMovieVector3> = new Map();
  for (const [body, keys] of [...framed.regions.values()].entries())
    for (const [i, key] of keys.entries()) {
      const x: number = [places].flat()[body]!;
      points.set(key, i ? { x, y: 0, z: 0 } : { x: x + top.x, y: top.y, z: top.z });
    }
  return { filmSecond, place: (key) => points.get(key) ?? null };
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

test("a placement that follows nothing of the scene needs the clock alone", (): void => {
  const fixed: Extract<Placement, { type: "fixed" }> = {
    type: "fixed", frame: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const aim: Extract<Placement, { type: "aim" }> = {
    type: "aim", origin: fixed, target: { type: "point", point: { x: 0, y: 0, z: 0 } },
    track: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 },
  };
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(aim, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);
  assert.deepEqual(plan.value({ filmSecond: 12, place: () => null }, NO_PARENT, placeCamera),
    plan.value(sample(12, 5), NO_PARENT, placeCamera));
  assert.deepEqual([fixed, aim].map(framesPerformer), [false, false]);
  const followed: Placement = { ...aim, target: { type: "frame", frame: { type: "body", body: "actor", frame: "top" } } };
  assert.deepEqual([from, move, followed].map(framesPerformer), [true, true, true]);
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
      region("body", "actor"),
      region("other", "second"),
    ],
  });
  const pair: Extract<Placement, { type: "pair" }> = {
    type: "pair", regions: ["body", "other"], points: [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 }],
    theta: 2, phi: 0, up: { x: 0, y: 1, z: 0 },
  };
  const at = (second: number): ICameraSample => sample(second, [0, 3], undefined, both);
  const plan: ReturnType<typeof preparePlacement> = preparePlacement({ ...move, to: pair }, both, gate, 10, [10, 14]);
  const alone: ReturnType<typeof preparePlacement> = preparePlacement(pair, both, gate, 10, [10, 14]);
  assert.ok(plan.success && alone.success);
  const [open, half, close] = [11, 12, 13].map((filmSecond): IAutoMovieResolvedCamera | null =>
    plan.value(at(filmSecond), NO_PARENT, placeCamera));
  assert.ok(open && half && close);
  assert.deepEqual(close, alone.value(at(12), NO_PARENT, placeCamera));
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
  // Upright in the picture is world +X, so the region must extend along X.
  const camera: IAutoMovieResolvedCamera | null =
    lying.value(sample(12, 0, { x: 2, y: 0, z: 0 }), NO_PARENT, placeCamera);
  assert.ok(camera);
  assert.ok(vclose(AutoMovieGeometryQuaternion.rotateVector(camera.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(camera.position, { x: 1, y: 0, z: 4 }, 1e-12));
  assert.ok(!preparePlacement({ ...from, up: from.bearing }, inputs, gate, 10, [10, 14]).success);
});

test("around blends direction, log distance and picture place about a region", (): void => {
  const startPose: Extract<Placement, { type: "single" }> = {
    type: "single", region: "body", bearing: { x: 0, y: 0, z: 1 },
    point: { x: 0.3, y: 0.5 }, top: 0.25, bottom: 0.75,
  };
  const endPose: Extract<Placement, { type: "single" }> = {
    type: "single", region: "body", bearing: { x: 1, y: 0, z: 0 },
    point: { x: 0.7, y: 0.5 }, top: 0.375, bottom: 0.625,
  };
  const orbit: Move = { type: "move", start: 1, end: 3, from: startPose, to: endPose, around: "body" };
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(orbit, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);
  const at11 = plan.value(sample(11, 0), NO_PARENT, placeCamera)!;
  const at12 = plan.value(sample(12, 0), NO_PARENT, placeCamera)!;
  const at13 = plan.value(sample(13, 0), NO_PARENT, placeCamera)!;
  const centre: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const d0: number = Math.hypot(at11.position.x - centre.x, at11.position.y - centre.y, at11.position.z - centre.z);
  const dHalf: number = Math.hypot(at12.position.x - centre.x, at12.position.y - centre.y, at12.position.z - centre.z);
  const d1: number = Math.hypot(at13.position.x - centre.x, at13.position.y - centre.y, at13.position.z - centre.z);
  assert.ok(Math.abs(dHalf - Math.sqrt(d0 * d1)) < 1e-12);
  // Halfway between (0,0,1) and (1,0,0) lies at 45 degrees in XZ.
  assert.ok(Math.abs((at12.position.x - centre.x) / dHalf - Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs((at12.position.z - centre.z) / dHalf - Math.SQRT1_2) < 1e-12);
  const pic = picturePoint({ camera: at12, projection: gate }, centre);
  assert.ok(pic && Math.abs(pic.x - 0.5) < 1e-12 && Math.abs(pic.y - 0.5) < 1e-12);

  // Opposite directions leave the way open and return null during the move.
  const opposite: Move = {
    type: "move", start: 1, end: 3, around: "body",
    from, to: { ...from, bearing: { x: 0, y: 0, z: -1 } },
  };
  const oppPlan = preparePlacement(opposite, inputs, gate, 10, [10, 14]);
  assert.ok(oppPlan.success);
  assert.equal(oppPlan.value(sample(12, 0), NO_PARENT, placeCamera), null);

  // An absent region is reported and falls back to the direct blend.
  const missing: Move = { ...move, around: "unknown" };
  const missPlan = preparePlacement(missing, inputs, gate, 10, [10, 14]);
  assert.ok(!missPlan.success && missPlan.value);
  assert.deepEqual(missPlan.errors.map((error) => error.segments), [["placement", "around"]]);
  assert.ok(vclose(missPlan.value(sample(12, 3), NO_PARENT, placeCamera)!.position, { x: 5, y: 1, z: 2 }, 1e-12));

  // Keys support per-segment around; fixed keys with around still frame a performer.
  const fixedA: Extract<Placement, { type: "fixed" }> = {
    type: "fixed", frame: { position: { x: 0, y: 1, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const fixedB: Extract<Placement, { type: "fixed" }> = {
    type: "fixed", frame: { position: { x: 4, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
  };
  const keyAround: Extract<Placement, { type: "keys" }> = {
    type: "keys", keys: [
      { seconds: 1, placement: fixedA, around: "body" },
      { seconds: 3, placement: fixedB, around: "unknown" },
    ],
  };
  assert.equal(framesPerformer(keyAround), true);
  // Last key's around has no effect.
  const keyPlan = preparePlacement(keyAround, inputs, gate, 10, [10, 14]);
  assert.ok(keyPlan.success);
  const keyMid = keyPlan.value(sample(12, 0), NO_PARENT, placeCamera)!;
  assert.ok(vclose(keyMid.position, { x: 4 * Math.SQRT1_2, y: 1, z: 4 * Math.SQRT1_2 }, 1e-12));

  // Absent region on a non-final key is reported with its key path and falls back to direct blend.
  const missingKeyAround: Extract<Placement, { type: "keys" }> = {
    type: "keys",
    keys: [
      { seconds: 1, placement: fixedA, around: "unknown" },
      { seconds: 3, placement: fixedB },
    ],
  };
  const missKeyPlan = preparePlacement(missingKeyAround, inputs, gate, 10, [10, 14]);
  assert.ok(!missKeyPlan.success && missKeyPlan.value);
  assert.deepEqual(missKeyPlan.errors.map((error) => error.segments), [
    ["placement", "keys", 0, "around"],
  ]);
  assert.ok(vclose(missKeyPlan.value(sample(12, 0), NO_PARENT, placeCamera)!.position, { x: 2, y: 1, z: 2 }, 1e-12));

  // Behind-camera centre returns null during the around blend.
  const facingAway: Extract<Placement, { type: "fixed" }> = {
    type: "fixed",
    frame: {
      position: { x: 0, y: 1, z: 4 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
    },
  };
  const behindMove: Move = {
    type: "move",
    start: 1,
    end: 3,
    from: facingAway,
    to: fixedB,
    around: "body",
  };
  const behindPlan = preparePlacement(behindMove, inputs, gate, 10, [10, 14]);
  assert.ok(behindPlan.success);
  assert.equal(behindPlan.value(sample(12, 0), NO_PARENT, placeCamera), null);
});

test("forProjection rebinds framing gates identically to fresh preparePlacement", (): void => {
  const plan = preparePlacement(move, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);
  const wideGate: IAutoMovieFilmView.IProjection = {
    left: -2,
    right: 2,
    top: 1,
    bottom: -1,
    near: 1,
    far: 20,
  };
  const rebound = plan.value.forProjection(wideGate);
  const fresh = preparePlacement(move, inputs, wideGate, 10, [10, 14]);
  assert.ok(rebound && fresh.success);
  for (const [time, x] of [
    [10, 0],
    [11.5, 2],
    [12, 3],
    [13, 7],
  ] as const) {
    const a = rebound(sample(time, x), NO_PARENT, placeCamera)!;
    const b = fresh.value(sample(time, x), NO_PARENT, placeCamera)!;
    assert.ok(vclose(a.position, b.position, 1e-12));
    assert.ok(
      vclose(
        AutoMovieGeometryQuaternion.rotateVector(a.rotation, { x: 0, y: 0, z: -1 }),
        AutoMovieGeometryQuaternion.rotateVector(b.rotation, { x: 0, y: 0, z: -1 }),
        1e-12,
      ),
    );
  }
  assert.equal(plan.value.forProjection(gate), plan.value);
});

test("prepareKeyTrack resolves left-side step limits via binary search without linear scan", (): void => {
  const track = prepareKeyTrack([
    { seconds: 1, easing: "step" },
    { seconds: 3, easing: "linear" },
    { seconds: 5, easing: "step" },
    { seconds: 7 },
  ]);
  assert.ok(track);
  assert.deepEqual(track(3, "left"), { from: 0, to: 0, share: 0 });
  assert.deepEqual(track(3), { from: 1, to: 1, share: 0 });
  assert.deepEqual(track(5, "left"), { from: 2, to: 2, share: 0 });
  assert.deepEqual(track(7, "left"), { from: 2, to: 2, share: 0 });
  assert.deepEqual(track(7), { from: 3, to: 3, share: 0 });
  assert.deepEqual(track(1, "left"), { from: 0, to: 0, share: 0 });
});

test("prepareBlendAround hoists share-independent geometry with zero per-sample endpoint reads and Object.is parity", (): void => {
  const leftBase: IAutoMovieResolvedCamera = {
    position: { x: 0, y: 1, z: 4 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const rightBase: IAutoMovieResolvedCamera = {
    position: { x: 6, y: 2, z: 0 },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  };
  const centreBase: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  let reads: number = 0;
  const watchVec = (vec: IAutoMovieVector3): IAutoMovieVector3 => ({
    get x(): number { ++reads; return vec.x; },
    get y(): number { ++reads; return vec.y; },
    get z(): number { ++reads; return vec.z; },
  });
  const watchQuat = (q: IAutoMovieResolvedCamera["rotation"]): IAutoMovieResolvedCamera["rotation"] => ({
    get x(): number { ++reads; return q.x; },
    get y(): number { ++reads; return q.y; },
    get z(): number { ++reads; return q.z; },
    get w(): number { ++reads; return q.w; },
  });
  const trackedLeft: IAutoMovieResolvedCamera = { position: watchVec(leftBase.position), rotation: watchQuat(leftBase.rotation) };
  const trackedRight: IAutoMovieResolvedCamera = { position: watchVec(rightBase.position), rotation: watchQuat(rightBase.rotation) };
  const trackedCentre: IAutoMovieVector3 = watchVec(centreBase);

  const prepared = prepareBlendAround(trackedLeft, trackedRight, trackedCentre);
  assert.ok(prepared);
  const afterPrepare: number = reads;
  assert.ok(afterPrepare > 0);

  for (const share of [0, 0.75, 0.25, 1, 0.5, 0.125, 0.875]) {
    const actual = prepared(share);
    const expected = blendAround(leftBase, rightBase, centreBase, share);
    assert.ok(actual && expected);
    assert.ok(Object.is(actual.position.x, expected.position.x));
    assert.ok(Object.is(actual.position.y, expected.position.y));
    assert.ok(Object.is(actual.position.z, expected.position.z));
    assert.ok(Object.is(actual.rotation.x, expected.rotation.x));
    assert.ok(Object.is(actual.rotation.y, expected.rotation.y));
    assert.ok(Object.is(actual.rotation.z, expected.rotation.z));
    assert.ok(Object.is(actual.rotation.w, expected.rotation.w));
  }
  assert.equal(reads, afterPrepare);

  // Null rejection gates are preserved identically.
  assert.equal(prepareBlendAround({ ...leftBase, position: centreBase }, rightBase, centreBase), null);
  assert.equal(prepareBlendAround(leftBase, { ...rightBase, position: centreBase }, centreBase), null);
  assert.equal(prepareBlendAround(leftBase, { ...rightBase, position: { x: 0, y: 1, z: -4 } }, centreBase), null);
  assert.equal(
    prepareBlendAround(
      { ...leftBase, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180) },
      rightBase,
      centreBase,
    ),
    null,
  );
  assert.equal(prepareBlendAround({ ...leftBase, position: { x: 1.5e308, y: 1.5e308, z: 1.5e308 } }, rightBase, centreBase), null);
});

test("preparePlacement reuses prepared around geometry on static orbits and rebuilds when centre moves by 1 ULP", (): void => {
  const fixedA: Extract<Placement, { type: "fixed" }> = {
    type: "fixed",
    frame: { position: { x: 0, y: 1, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const fixedB: Extract<Placement, { type: "fixed" }> = {
    type: "fixed",
    frame: { position: { x: 6, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
  };
  const orbit: Move = { type: "move", start: 1, end: 3, from: fixedA, to: fixedB, around: "body" };
  const plan = preparePlacement(orbit, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);

  function nextFloat64(value: number): number {
    const f64: Float64Array = Float64Array.of(value);
    const u64: BigUint64Array = new BigUint64Array(f64.buffer);
    u64[0] = u64[0]! + 1n;
    return f64[0]!;
  }

  let leftWReads: number = 0;
  let callIndex: number = 0;
  const countingPlace: typeof placeCamera = (key) => {
    const resolved = placeCamera(key);
    if (!resolved) return null;
    const isLeft: boolean = callIndex++ % 2 === 0;
    if (!isLeft) return resolved;
    const wVal: number = resolved.rotation.w;
    return {
      position: resolved.position,
      rotation: {
        x: resolved.rotation.x,
        y: resolved.rotation.y,
        z: resolved.rotation.z,
        get w(): number {
          ++leftWReads;
          return wVal;
        },
      },
    };
  };

  // Frame 1 (cold miss): preparePlacement validates (1 read) + prepareBlendAround prepares (>= 2 reads).
  leftWReads = 0;
  const first = plan.value(sample(11.2, 0), NO_PARENT, countingPlace);
  assert.ok(first);
  assert.ok(leftWReads >= 2, `cold miss reads=${leftWReads}`);

  // Frames 2..10 (static endpoints & centre): exact hit reads left.rotation.w once for validation only.
  for (let i: number = 2; i <= 10; ++i) {
    leftWReads = 0;
    const t: number = 11 + (i * 0.15);
    const cam = plan.value(sample(t, 0), NO_PARENT, countingPlace);
    assert.ok(cam);
    assert.equal(leftWReads, 1, `static hit frame ${i} reads=${leftWReads}`);
    const ref = blendAround(fixedA.frame, fixedB.frame, { x: 0, y: 1, z: 0 }, (t - 11) / 2);
    assert.ok(ref);
    assert.ok(Object.is(cam.position.x, ref.position.x));
    assert.ok(Object.is(cam.position.y, ref.position.y));
    assert.ok(Object.is(cam.position.z, ref.position.z));
    assert.ok(Object.is(cam.rotation.x, ref.rotation.x));
    assert.ok(Object.is(cam.rotation.y, ref.rotation.y));
    assert.ok(Object.is(cam.rotation.z, ref.rotation.z));
    assert.ok(Object.is(cam.rotation.w, ref.rotation.w));
  }

  // Positive control 1: moving centre triggers rebuild.
  leftWReads = 0;
  const moved = plan.value(sample(12, 0.5), NO_PARENT, countingPlace);
  assert.ok(moved);
  assert.ok(leftWReads >= 2, `moving centre reads=${leftWReads}`);
  const movedRef = blendAround(fixedA.frame, fixedB.frame, { x: 0.5, y: 1, z: 0 }, 0.5);
  assert.ok(movedRef && Object.is(moved.position.x, movedRef.position.x));

  // Positive control 2: 1-ULP shift in centre.x triggers rebuild.
  leftWReads = 0;
  const ulpX: number = nextFloat64(0.5);
  const ulp = plan.value(sample(12.25, ulpX), NO_PARENT, countingPlace);
  assert.ok(ulp);
  assert.ok(leftWReads >= 2, `1-ULP centre reads=${leftWReads}`);
});

test("preparePlacement caches direct slerp parameters on static key pairs and rebuilds when rotation changes", (): void => {
  const fixedA: Extract<Placement, { type: "fixed" }> = {
    type: "fixed",
    frame: { position: { x: 0, y: 1, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const fixedB: Extract<Placement, { type: "fixed" }> = {
    type: "fixed",
    frame: {
      position: { x: 6, y: 1, z: 0 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    },
  };
  const directMove: Move = { type: "move", start: 1, end: 3, from: fixedA, to: fixedB };
  const plan = preparePlacement(directMove, inputs, gate, 10, [10, 14]);
  assert.ok(plan.success);

  let rightYAngle: number = 90;
  const rotAt = (deg: number) =>
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(deg);
  let calls: number = 0;
  const customPlace: typeof placeCamera = (key) => {
    const base = placeCamera(key);
    if (!base) return null;
    const isRight: boolean = calls++ % 2 === 1;
    if (!isRight) return base;
    return { position: base.position, rotation: rotAt(rightYAngle) };
  };

  // Cold miss + static hits should produce exact shortest-arc slerp angles.
  const atQuarter = plan.value(sample(11.5, 0), NO_PARENT, customPlace)!;
  const atHalf = plan.value(sample(12.0, 0), NO_PARENT, customPlace)!;
  const atThreeQuarter = plan.value(sample(12.5, 0), NO_PARENT, customPlace)!;
  for (const [cam, expectedDeg] of [
    [atQuarter, 22.5],
    [atHalf, 45],
    [atThreeQuarter, 67.5],
  ] as const) {
    const expected = rotAt(expectedDeg);
    assert.ok(
      AutoMovieGeometryQuaternion.angleAfterNormalize(cam.rotation, expected) < 1e-12,
    );
  }

  // Positive control: changing right endpoint rotation rebuilds slerp and changes orientation.
  rightYAngle = 150;
  const rebuilt = plan.value(sample(12.0, 0), NO_PARENT, customPlace)!;
  assert.ok(
    AutoMovieGeometryQuaternion.angleAfterNormalize(rebuilt.rotation, rotAt(75)) < 1e-12,
  );
  assert.ok(
    AutoMovieGeometryQuaternion.angleAfterNormalize(rebuilt.rotation, atHalf.rotation) > 0.4,
  );
});

test("forProjection lazily binds only queried keys on multi-key tracks and preserves null rejection", (): void => {
  let gateBindings: number = 0;
  const keyCount: number = 20;
  const keyList = Array.from({ length: keyCount }, (_: unknown, i: number) => {
    const angle: number = (i / (keyCount - 1)) * (Math.PI / 2);
    const bearing: IAutoMovieVector3 = {
      x: Math.sin(angle),
      y: 0,
      z: Math.cos(angle),
    };
    const goal: Extract<Placement, { type: "single" }> = {
      ...from,
      get bearing(): IAutoMovieVector3 {
        ++gateBindings;
        return bearing;
      },
    };
    return { seconds: i, placement: goal };
  });
  const trackPlacement: Extract<Placement, { type: "keys" }> = {
    type: "keys",
    keys: keyList,
  };
  const plan = preparePlacement(trackPlacement, inputs, gate, 10, [10, 30]);
  assert.ok(plan.success);
  assert.equal(gateBindings, keyCount);

  const wideGate: IAutoMovieFilmView.IProjection = {
    left: -2,
    right: 2,
    top: 1,
    bottom: -1,
    near: 1,
    far: 20,
  };
  gateBindings = 0;
  const rebound = plan.value.forProjection(wideGate);
  assert.ok(rebound);
  // Only the first key is checked on forProjection to confirm at least one gate exists.
  assert.equal(gateBindings, 1);

  // Evaluating one frame at t = 20.5 binds only segment keys 10 and 11 (3 total, not 20).
  const lazyMid = rebound(sample(20.5, 2), NO_PARENT, placeCamera)!;
  assert.ok(lazyMid);
  assert.equal(gateBindings, 3);
  const fresh = preparePlacement(trackPlacement, inputs, wideGate, 10, [10, 30]);
  assert.ok(fresh.success);
  const freshMid = fresh.value(sample(20.5, 2), NO_PARENT, placeCamera)!;
  assert.ok(vclose(lazyMid.position, freshMid.position, 1e-12));

  // Positive control 1: evaluating a different segment binds its two keys on demand.
  gateBindings = 0;
  const lazyLate = rebound(sample(25.5, 3), NO_PARENT, placeCamera)!;
  assert.equal(gateBindings, 2);
  const freshLate = fresh.value(sample(25.5, 3), NO_PARENT, placeCamera)!;
  assert.ok(vclose(lazyLate.position, freshLate.position, 1e-12));

  // Positive control 2: when every gate key fails the new projection, forProjection returns null.
  const narrowPair: Extract<Placement, { type: "pair" }> = {
    type: "pair",
    regions: ["body", "body"],
    points: [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }],
    theta: 3.0,
    phi: 0,
    up: { x: 0, y: 1, z: 0 },
  };
  const pairMove: Move = {
    type: "move",
    start: 1,
    end: 3,
    from: narrowPair,
    to: narrowPair,
  };
  const pairPlan = preparePlacement(pairMove, inputs, gate, 10, [10, 14]);
  assert.ok(pairPlan.success);
  // A much wider gate increases the angle between rays past pi - theta/2, making all keys fail.
  const ultraWideGate: IAutoMovieFilmView.IProjection = {
    left: -10,
    right: 10,
    top: 5,
    bottom: -5,
    near: 1,
    far: 20,
  };
  assert.equal(pairPlan.value.forProjection(ultraWideGate), null);
});
