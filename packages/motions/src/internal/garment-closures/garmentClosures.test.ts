import { AutoMovieArchetypeShirt as Shirt } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentClosure, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieMotionGarmentClosures as Closures } from "../../garment/AutoMovieMotionGarmentClosures";

function fixture(): Shirt.IPrepared {
  const arm: Shirt.IArm = { upper: { x: 0, y: -1, z: 0 }, lower: { x: 0, y: -1, z: 0 }, elbow: 0.28 };
  const quarters: Shirt.IQuarters = { frontLeft: 0.24, frontRight: 0.24, backLeft: 0.24, backRight: 0.24 };
  const ease: Shirt.IQuarters = { frontLeft: 0.02, frontRight: 0.02, backLeft: 0.02, backRight: 0.02 };
  const result = Shirt.prepare({
    left: { shoulder: 0.2, arm: 0.28, ease: 0.06, length: 0.6, cuff: 0.24, passage: 0.22 },
    chest: quarters, chestEase: ease, hip: quarters, hipEase: ease, levels: [],
    allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
    torso: 0.65, hemHeight: 0.8, depth: 0.21, scoop: 0.04, halfNeck: 0.09,
    frontDrop: 0.08, backDrop: 0.03, placket: 0.025, band: 0.03,
    segments: 4, density: 0.16, stations: [0.1, 0.2, 0.4],
  }, { left: arm, right: arm });
  assert.ok(result.success);
  return result.value;
}

/** Translate the shirt and give the two facings parallel planes 4 mm apart. */
function move(shirt: Shirt.IPrepared, x: number): Float64Array {
  const pose: Float64Array = shirt.positions.slice();
  for (let k: number = 0; k < pose.length; k += 3) pose[k] = pose[k]! + x;
  const mesh = shirt.topology;
  for (const [i, name] of mesh.panels.entries())
    if (name.endsWith(".placket")) pose[mesh.particles[i]! * 3 + 2] = name === "left.placket" ? -0.004 : 0;
  return pose;
}

function vertex(shirt: Shirt.IPrepared, site: IAutoMovieGarmentClosure.ISite): number {
  const mesh = shirt.topology;
  const draw: number = mesh.flat.findIndex((p, i) =>
    mesh.panels[i] === site.panel && p.x === site.point.x && p.y === site.point.y);
  assert.ok(draw >= 0);
  return mesh.particles[draw]!;
}

function step(state: Closures.IState, pose: Float64Array, command: Closures.ICommand): Closures.IFrame {
  const frame = state.step(pose, 0.02, command);
  if (!frame.success) assert.fail(JSON.stringify(frame.errors));
  return frame.value;
}

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

// Roundoff in weighted metre positions and impulse sums.
const roundoff: number = 1e-12;

describe("garmentClosures", () => {
  it("tracks the centre of a button wider than the grip tolerance on either face", () => {
    const shirt = fixture();
    const bound = Closures.prepare(shirt.topology, shirt.closures, { type: "buttons", radius: 0.008 });
    assert.ok(bound.success);
    const pose = move(shirt, 0.3);
    const close: Closures.IButton = {
      type: "button", id: "placket.0", close: true, aperture: 0.009,
      grip: point(0.3, 0.9, -0.012), brace: point(0.3, 0.9, 0), end: point(0.3, 0.9, 0.01),
    };
    const closed = step(bound.value, pose, close);
    const z: number = closed.positions[3 * vertex(shirt, shirt.closures[0]!.right) + 2]!;
    const opened = step(closed.next, closed.positions, {
      ...close, close: false, grip: point(0.3, 0.9, z + 0.009),
      brace: point(0.3, 0.9, z), end: point(0.3, 0.9, z - 0.01),
    });
    assert.equal(opened.next.engaged.length, 0);
  });

  it("passes one button, balances the impulse and preserves the other openings through release", () => {
    const shirt = fixture();
    const bound = Closures.prepare(shirt.topology, shirt.closures, { type: "buttons", radius: 0.003 });
    assert.ok(bound.success);
    const pose = move(shirt, 0.3);
    const button: Closures.IButton = {
      type: "button", id: "placket.0", close: true, aperture: 0.004,
      grip: point(0.3, 0.9, -0.004), brace: point(0.3, 0.9, 0), end: point(0.3, 0.9, 0.005),
    };
    const before = pose.slice();
    for (const attempt of [
      { ...button, aperture: 0.002 },
      { ...button, end: point(0.32, 0.9, 0.005) },
      { ...button, end: point(0.3, 0.9, -0.01) },
      { ...button, grip: point(0, 0.9, 0) },
      { ...button, brace: point(0.3, 0.88, 0) },
    ]) assert.ok(!bound.value.step(pose, 0.02, attempt).success);
    const closed = step(bound.value, pose, button);
    assert.deepEqual(pose, before);
    assert.deepEqual(bound.value.engaged, []);
    assert.deepEqual(closed.next.engaged, ["placket.0"]);
    const site = shirt.closures[0]!;
    const a: number = vertex(shirt, site.left);
    const b: number = vertex(shirt, site.right);
    const z: number = closed.positions[3 * a + 2]!;
    assert.ok(nclose(z, closed.positions[3 * b + 2]!, roundoff));
    const impulse: number = closed.reactions[0]!.impulse.z;
    assert.ok(impulse > 0);
    assert.ok(nclose(impulse * 0.02, (z + 0.004) * shirt.topology.masses[a]!, roundoff));
    assert.ok(nclose(-impulse * 0.02, z * shirt.topology.masses[b]!, roundoff));
    for (let i: number = 0; i < pose.length; ++i)
      if (i !== 3 * a + 2 && i !== 3 * b + 2) assert.ok(nclose(pose[i]!, closed.positions[i]!, roundoff));
    const pause = step(closed.next, move(shirt, 0.4), { type: "release" });
    assert.ok(nclose(pause.positions[3 * a]!, 0.4, roundoff));
    const opened = step(pause.next, pause.positions, {
      ...button, close: false, grip: point(0.4, 0.9, z + 0.004),
      brace: point(0.4, 0.9, z), end: point(0.4, 0.9, z - 0.004),
    });
    assert.deepEqual(opened.next.engaged, []);
    assert.deepEqual(opened.positions, pause.positions);
    assert.deepEqual(step(opened.next, pose, { type: "release" }).positions, pose);
  });

  it("zips through unequal intervals, pauses on moving cloth, reverses, and refuses detachment atomically", () => {
    const shirt = fixture();
    const zipper: Closures.IZipper = { type: "zipper", width: 0.006 };
    const bound = Closures.prepare(shirt.topology, shirt.closures, zipper);
    assert.ok(bound.success);
    assert.ok(nclose(bound.value.stop, 0.3, roundoff));
    const pose = move(shirt, 0.2);
    const command: Closures.IZip = {
      type: "zip", travel: bound.value.stop,
      grip: point(0.2, 0.9, -0.002), brace: point(0.2, 0.9, 0),
    };
    const detached = pose.slice();
    detached[vertex(shirt, shirt.closures[1]!.right) * 3] = 0.22;
    assert.ok(!bound.value.step(detached, 0.02, command).success);
    for (const travel of [-0.01, 0.31, NaN])
      assert.ok(!bound.value.step(pose, 0.02, { ...command, travel }).success);
    assert.ok(!bound.value.step(pose, 0.02, { ...command, grip: point(0, 0.9, 0) }).success);
    const closed = step(bound.value, pose, command);
    assert.deepEqual(closed.next.engaged, ["placket.0", "placket.1", "placket.2"]);
    assert.ok(nclose(closed.slider!.y, 1.2, roundoff));
    const pause = step(closed.next, move(shirt, 0.25), { type: "release" });
    assert.ok(nclose(pause.slider!.x, 0.25, roundoff));
    const reverse = step(pause.next, pause.positions, {
      ...command, grip: pause.slider!, brace: point(0.25, 0.9, 0), travel: 0.15,
    });
    assert.ok(nclose(reverse.slider!.y, 1.05, roundoff));
    assert.deepEqual(reverse.next.engaged, ["placket.0", "placket.1"]);
    const opened = step(reverse.next, reverse.positions, {
      ...command, grip: reverse.slider!, brace: point(0.25, 0.9, 0), travel: 0,
    });
    assert.deepEqual(opened.next.engaged, []);
    assert.deepEqual(opened.positions, reverse.positions);
    assert.deepEqual(step(bound.value, pose, command).positions, closed.positions);
    const [first, middle, last] = shirt.closures;
    assert.ok(!Closures.prepare(shirt.topology, [first!, last!, middle!], zipper).success);
    assert.ok(!Closures.prepare(shirt.topology, [first!, first!], zipper).success);
  });
});
