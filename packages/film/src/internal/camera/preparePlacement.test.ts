import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieShotRegion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICameraSample } from "./ICameraSample";
import { blendAround } from "./blendAround";
import { evaluateCachedSlerp } from "./evaluateCachedSlerp";
import { frameInputs } from "./frameInputs";
import { framesPerformer } from "./framesPerformer";
import { picturePoint } from "./picturePoint";
import { placeCamera } from "./placeCamera";
import { prepareBlendAround } from "./prepareBlendAround";
import { prepareCachedSlerp } from "./prepareCachedSlerp";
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
    if (time === 11.5) {
      const expectedQuarter = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(22.5);
      const errDeg: number =
        (AutoMovieGeometryQuaternion.angleAfterNormalize(camera.rotation, expectedQuarter) * 180) / Math.PI;
      assert.ok(errDeg <= 0.5, `quarter turn error ${errDeg} deg > 0.5 deg`);
    }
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

  // Cold miss + static hits hold shortest orientation error <= 0.5 deg (exact at 0.5 midpoint).
  const atQuarter = plan.value(sample(11.5, 0), NO_PARENT, customPlace)!;
  const atHalf = plan.value(sample(12.0, 0), NO_PARENT, customPlace)!;
  const atThreeQuarter = plan.value(sample(12.5, 0), NO_PARENT, customPlace)!;
  for (const [cam, expectedDeg] of [
    [atQuarter, 22.5],
    [atHalf, 45],
    [atThreeQuarter, 67.5],
  ] as const) {
    const expected = rotAt(expectedDeg);
    const errDeg: number =
      (AutoMovieGeometryQuaternion.angleAfterNormalize(cam.rotation, expected) * 180) / Math.PI;
    assert.ok(errDeg <= 0.5, `expected ${expectedDeg} deg, err=${errDeg} deg`);
    if (expectedDeg === 45) assert.ok(errDeg < 1e-12, `midpoint must stay exact: ${errDeg}`);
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

test("camera cubic-corrected NLERP and orbit approximation stay within 0.5 deg and 0.5% local extent with zero per-frame trig", (): void => {
  // 1. Direct camera rotation cubic-corrected NLERP vs independent exact SLERP across [0, 180] deg.
  const rotY = (deg: number) =>
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(deg);
  let sawNonzeroSlerpErr: boolean = false;
  for (const fullDeg of [15, 45, 90, 120, 150, 175, 179]) {
    const q0 = rotY(0);
    const q1 = rotY(fullDeg);
    const entry = prepareCachedSlerp(q0.x, q0.y, q0.z, q0.w, q1.x, q1.y, q1.z, q1.w);
    const exactSlerp = AutoMovieGeometryQuaternion.prepareSlerp(q0, q1);
    let maxErrDeg: number = 0;
    for (let i: number = 0; i <= 32; ++i) {
      const t: number = i / 32;
      const approx = evaluateCachedSlerp(entry, t);
      const exact = exactSlerp(t);
      const errDeg: number =
        (AutoMovieGeometryQuaternion.angleAfterNormalize(approx, exact) * 180) / Math.PI;
      if (errDeg > maxErrDeg) maxErrDeg = errDeg;
      if (t === 0 || t === 0.5 || t === 1)
        assert.ok(errDeg < 1e-12, `exact anchor t=${t} at ${fullDeg} deg: ${errDeg}`);
    }
    assert.ok(maxErrDeg <= 0.5, `cubic NLERP exceeded 0.5 deg at ${fullDeg} deg: ${maxErrDeg}`);
    if (fullDeg === 90 && maxErrDeg > 1e-3) sawNonzeroSlerpErr = true;
  }
  assert.ok(sawNonzeroSlerpErr, "cubic NLERP must exhibit nonzero approximation on interior 90 deg turn");

  // Discriminating threshold check: plain un-corrected NLERP at 90 deg exceeds 0.5 deg (~0.92 deg).
  {
    const q0 = rotY(0);
    const q1 = rotY(90);
    const exactSlerp = AutoMovieGeometryQuaternion.prepareSlerp(q0, q1);
    let maxPlainDeg: number = 0;
    for (let i: number = 0; i <= 32; ++i) {
      const t: number = i / 32;
      const plain = AutoMovieGeometryQuaternion.normalize({
        x: q0.x + (q1.x - q0.x) * t,
        y: q0.y + (q1.y - q0.y) * t,
        z: q0.z + (q1.z - q0.z) * t,
        w: q0.w + (q1.w - q0.w) * t,
      });
      const errDeg: number =
        (AutoMovieGeometryQuaternion.angleAfterNormalize(plain, exactSlerp(t)) * 180) / Math.PI;
      if (errDeg > maxPlainDeg) maxPlainDeg = errDeg;
    }
    assert.ok(maxPlainDeg > 0.5, `plain NLERP control at 90 deg must exceed 0.5 deg, got ${maxPlainDeg}`);
  }

  // 2. Composed prepareBlendAround on non-origin centre (testing local orbit-radius normalization, never world origin):
  //    60 deg orbit + 4x distance zoom + roll runs 0 per-frame cos/sin/exp vs 3N+2N on exact path,
  //    with composed position error <= 0.5% of local orbit radius and shortest rotation error <= 0.5 deg.
  const exactBlendReference = (
    left: IAutoMovieResolvedCamera,
    right: IAutoMovieResolvedCamera,
    centre: IAutoMovieVector3,
    share: number,
  ): IAutoMovieResolvedCamera => {
    const sub = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: a.x - b.x, y: a.y - b.y, z: a.z - b.z,
    });
    const len = (a: IAutoMovieVector3): number => Math.hypot(a.x, a.y, a.z);
    const norm = (a: IAutoMovieVector3): IAutoMovieVector3 => {
      const l = len(a);
      return { x: a.x / l, y: a.y / l, z: a.z / l };
    };
    const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x,
    });
    const v0 = sub(left.position, centre);
    const v1 = sub(right.position, centre);
    const d0 = len(v0);
    const d1 = len(v1);
    const u0 = norm(v0);
    const u1 = norm(v1);
    const c = Math.max(-1, Math.min(1, dot(u0, u1)));
    const cr = cross(u0, u1);
    const s = len(cr);
    const angle = Math.atan2(s, c);
    const axisCrossU0 = cross({ x: cr.x / s, y: cr.y / s, z: cr.z / s }, u0);
    const turned = angle * share;
    const dir = norm({
      x: u0.x * Math.cos(turned) + axisCrossU0.x * Math.sin(turned),
      y: u0.y * Math.cos(turned) + axisCrossU0.y * Math.sin(turned),
      z: u0.z * Math.cos(turned) + axisCrossU0.z * Math.sin(turned),
    });
    const dist = Math.exp((1 - share) * Math.log(d0) + share * Math.log(d1));
    const position: IAutoMovieVector3 = {
      x: centre.x + dir.x * dist,
      y: centre.y + dir.y * dist,
      z: centre.z + dir.z * dist,
    };
    const q = AutoMovieGeometryQuaternion;
    const r0 = q.rotateVector(q.inverse(left.rotation), { x: -u0.x, y: -u0.y, z: -u0.z });
    const r1 = q.rotateVector(q.inverse(right.rotation), { x: -u1.x, y: -u1.y, z: -u1.z });
    const ray = norm({
      x: r0.x / -r0.z + (r1.x / -r1.z - r0.x / -r0.z) * share,
      y: r0.y / -r0.z + (r1.y / -r1.z - r0.y / -r0.z) * share,
      z: -1,
    });
    const base = q.prepareSlerp(left.rotation, right.rotation)(share);
    const cur = q.rotateVector(base, ray);
    const target = { x: -dir.x, y: -dir.y, z: -dir.z };
    const ac = cross(cur, target);
    const ad = dot(cur, target);
    const rotation = q.normalize(q.multiply(q.normalize({
      ...ac, w: ad < 0 ? dot(ac, ac) / (1 - ad) : 1 + ad,
    }), base));
    return { position, rotation };
  };

  const remoteCentre: IAutoMovieVector3 = { x: 100, y: 50, z: -80 };
  const angleRad: number = (60 * Math.PI) / 180;
  const orbitLeft: IAutoMovieResolvedCamera = {
    position: { x: remoteCentre.x, y: remoteCentre.y, z: remoteCentre.z + 2 },
    rotation: rotY(0),
  };
  const orbitRight: IAutoMovieResolvedCamera = {
    position: {
      x: remoteCentre.x + 8 * Math.sin(angleRad),
      y: remoteCentre.y,
      z: remoteCentre.z + 8 * Math.cos(angleRad),
    },
    rotation: rotY(60),
  };

  for (const sampleCount of [8, 16]) {
    let perFrameTranscendentals: number = 0;
    let setupTranscendentals: number = 0;
    let inSetup: boolean = true;
    const countedMath = {
      atan2(y: number, x: number): number {
        if (inSetup) ++setupTranscendentals; else ++perFrameTranscendentals;
        return Math.atan2(y, x);
      },
      cos(x: number): number {
        if (inSetup) ++setupTranscendentals; else ++perFrameTranscendentals;
        return Math.cos(x);
      },
      sin(x: number): number {
        if (inSetup) ++setupTranscendentals; else ++perFrameTranscendentals;
        return Math.sin(x);
      },
      log(x: number): number {
        if (inSetup) ++setupTranscendentals; else ++perFrameTranscendentals;
        return Math.log(x);
      },
      exp(x: number): number {
        if (inSetup) ++setupTranscendentals; else ++perFrameTranscendentals;
        return Math.exp(x);
      },
    };
    const fastOrbit = prepareBlendAround(orbitLeft, orbitRight, remoteCentre, countedMath)!;
    assert.ok(fastOrbit);
    inSetup = false;
    let maxPosPct: number = 0;
    let maxRotDeg: number = 0;
    for (let i: number = 1; i < sampleCount; ++i) {
      const share: number = i / sampleCount;
      const got = fastOrbit(share)!;
      const ref = exactBlendReference(orbitLeft, orbitRight, remoteCentre, share);
      const localRadius: number = Math.hypot(
        ref.position.x - remoteCentre.x,
        ref.position.y - remoteCentre.y,
        ref.position.z - remoteCentre.z,
      );
      const posErrPct: number =
        (Math.hypot(
          got.position.x - ref.position.x,
          got.position.y - ref.position.y,
          got.position.z - ref.position.z,
        ) /
          localRadius) *
        100;
      const rotErrDeg: number =
        (AutoMovieGeometryQuaternion.angleAfterNormalize(got.rotation, ref.rotation) * 180) / Math.PI;
      if (posErrPct > maxPosPct) maxPosPct = posErrPct;
      if (rotErrDeg > maxRotDeg) maxRotDeg = rotErrDeg;
    }
    assert.equal(perFrameTranscendentals, 0, `expected 0 per-frame transcendentals, got ${perFrameTranscendentals}`);
    assert.ok(setupTranscendentals <= 2, `setupTranscendentals=${setupTranscendentals}`);
    assert.ok(maxPosPct > 0 && maxPosPct <= 0.5, `maxPosPct=${maxPosPct}%`);
    assert.ok(maxRotDeg <= 0.5, `maxRotDeg=${maxRotDeg} deg`);
  }

  // Positive control: large 120 deg orbit + 12x zoom falls back to exact cos/sin/exp.
  const wideAngle: number = (120 * Math.PI) / 180;
  const wideRight: IAutoMovieResolvedCamera = {
    position: {
      x: remoteCentre.x + 24 * Math.sin(wideAngle),
      y: remoteCentre.y,
      z: remoteCentre.z + 24 * Math.cos(wideAngle),
    },
    rotation: rotY(120),
  };
  let fallbackPerFrame: number = 0;
  let fallbackSetup: boolean = true;
  const fallbackOrbit = prepareBlendAround(orbitLeft, wideRight, remoteCentre, {
    atan2: (y, x) => { if (!fallbackSetup) ++fallbackPerFrame; return Math.atan2(y, x); },
    cos: (x) => { if (!fallbackSetup) ++fallbackPerFrame; return Math.cos(x); },
    sin: (x) => { if (!fallbackSetup) ++fallbackPerFrame; return Math.sin(x); },
    log: (x) => { if (!fallbackSetup) ++fallbackPerFrame; return Math.log(x); },
    exp: (x) => { if (!fallbackSetup) ++fallbackPerFrame; return Math.exp(x); },
  })!;
  fallbackSetup = false;
  const wideGot = fallbackOrbit(0.25)!;
  const wideRef = exactBlendReference(orbitLeft, wideRight, remoteCentre, 0.25);
  assert.equal(fallbackPerFrame, 3);
  assert.ok(vclose(wideGot.position, wideRef.position, 1e-11));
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
