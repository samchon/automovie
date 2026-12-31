import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySkinning } from "./AutoMovieGeometrySkinning";

const still = { x: 0, y: 0, z: 0, w: 1 };
const origin = { x: 0, y: 0, z: 0 };
function bone(name: string, x = 0): IAutoMovieResolvedBone {
  return { bone: name, localRotation: still, worldRotation: still, worldPosition: { ...origin, x } };
}

function triangle(): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2], normals: null, uvs: null,
    skin: {
      joints: ["a", "b"], influences: 2, method: "linear",
      boneIndices: [0, 1, 0, 1, 0, 1], weights: [1, 0, 0, 1, 0.5, 0.5],
    },
  };
}

test("skin readers preserve all corner influences as attachment rows widen", () => {
  const joints = ["a", "b", "c"];
  const rest = joints.map((name) => bone(name));
  const moved = joints.map((name, i) => bone(name, 4 * i));
  const mesh = {
    ...triangle(), skin: null,
    positions: [0, 0, 0, 0.5, 0, 0, 0.25, 0.25, 0.125, 0, 1, 0],
  };
  for (const method of ["linear", "dual-quaternion"] as const) {
    const hang = AutoMovieGeometrySkinning.prepareHanging({
      ...triangle(),
      skin: { method, joints, influences: 1, boneIndices: [0, 1, 2], weights: [1, 1, 1] },
    });
    for (const anchor of [undefined, { x: 0.25, y: 0.25, z: 0 }]) {
      const attached = hang(mesh, anchor);
      const pose = AutoMovieGeometrySkinning.prepareSkinMesh(attached, rest);
      for (const bones of [rest, moved, rest]) {
        const expected = mesh.positions.slice();
        if (bones === moved) {
          // The three translations are 0, 4 and 8. At (x,y) the shares are (1-x-y,x,y).
          for (let i = 0; i < expected.length; i += 3)
            expected[i]! += 4 * (anchor?.x ?? expected[i]!) + 8 * (anchor?.y ?? expected[i + 1]!);
        }
        assert.deepEqual(Array.from(pose(bones)), expected);
      }
      assert.equal(attached.skin!.influences, 3);
      if (!anchor)
        assert.deepEqual(attached.skin!.weights, [1, 0, 0, 0.5, 0.5, 0, 0.5, 0.25, 0.25, 1, 0, 0]);
    }
  }
});

test("skin readers index rotation misses once and bind one anchor per rigid attachment", () => {
  const mesh = triangle();
  const hang = AutoMovieGeometrySkinning.prepareHanging(mesh);
  for (const count of [8, 16]) {
    let names = 0;
    const bones = Array.from({ length: count }, (_, i) => ({
      ...bone(String(i)), get bone() { ++names; return String(i); },
    }));
    const rotation = AutoMovieGeometrySkinning.prepareBoneRotation(bones);
    assert.equal(rotation("0", 0), still);
    assert.equal(names, 1);
    for (let i = 0; i < count; ++i) assert.equal(rotation(String(i), -1), still);
    assert.throws(() => rotation("missing", -1));
    assert.equal(names, count + 1);

    const source = {
      ...mesh, skin: null, indices: null,
      positions: Array.from({ length: count * 3 }, (_, i) => i / count),
    };
    const rest = [bone("a"), bone("b")];
    const bonesNow = [bone("a", 1), bone("b", 1)];
    const placed = AutoMovieGeometrySkinning.prepareSkinMesh(mesh, rest)(bonesNow);
    const posed = AutoMovieGeometrySkinning.prepareHanging(mesh, { rest, bones: bonesNow, positions: placed });
    const fromRest = posed(source, { ...origin, x: 1 });
    assert.deepEqual(AutoMovieGeometrySkinning.prepareSkinMesh(fromRest, rest)(bonesNow), source.positions);
    for (const x of [0, 1, 0]) {
      let reads = 0;
      const anchor = { get x() { ++reads; return x; }, y: 0, z: 0 };
      const hung = hang(source, anchor);
      assert.equal(reads, 1);
      assert.deepEqual(hung, AutoMovieGeometrySkinning.prepareHanging(mesh)(source, { ...origin, x }));
      assert.deepEqual(hung.positions, source.positions);
      for (let i = 0; i < count; ++i) {
        assert.equal(hung.skin!.boneIndices[2 * i], x);
        assert.equal(hung.skin!.weights[2 * i], 1);
      }
    }
  }
});

test("skin readers reuse topology and weights across pose edits and restored folds", () => {
  const rest = [bone("a"), bone("b")];
  const mesh = triangle();
  const weights = mesh.skin!.weights;
  let reads = 0;
  mesh.skin!.weights = new Proxy(weights, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  });
  mesh.skin!.correctives = {
    moved: [0, 1, 2],
    folds: [{
      center: origin, radius: { x: 2, y: 2, z: 2 }, plateau: 0.5, share: 0.5,
      passes: 1, from: 0.1, to: 1,
      swings: [{ bone: "b", parent: "a", axis: { ...origin, y: 1 }, toward: { ...origin, z: 1 } }],
    }],
  };
  const listed = Int32Array.of(0, 1, 2);
  const fold = AutoMovieGeometrySkinning.prepareFoldOffsets(mesh, rest);
  const offsets = AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest);
  const normals = AutoMovieGeometrySkinning.prepareSkinNormals(mesh, listed, rest);
  const jacobians = AutoMovieGeometrySkinning.prepareSkinJacobians(mesh, rest);
  const into = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest);
  const placed = AutoMovieGeometrySkinning.prepareSkinMesh(mesh, rest);
  const contact = AutoMovieGeometrySkinning.prepareSkinContact({ mesh, rest });
  const hold = AutoMovieGeometrySkinning.prepareSkinHold(mesh, [{
    joint: "a", pieces: [{ from: { ...origin, z: -1 }, to: { ...origin, z: -0.5 } }],
  }], rest);
  assert.deepEqual(fold.groups, AutoMovieGeometrySkinning.resolveSmoothVertices(mesh));
  const slopes = AutoMovieGeometrySkinning.prepareSkinSlopes(mesh)!;
  const independent = AutoMovieGeometrySkinning.prepareSkinSlopes(triangle())!;
  assert.deepEqual(slopes.joints, independent.joints);
  assert.deepEqual(slopes.ranges, independent.ranges);
  for (const extent of [1, 2, 1]) {
    const points = Array.from(mesh.positions);
    points[3] = extent;
    const values = new Float32Array(4 * slopes.joints.length);
    const expected = new Float32Array(values.length);
    independent.write(points, expected);
    slopes.write(points, values);
    assert.deepEqual(values, expected);
  }
  const turn = { ...origin, x: Math.SQRT1_2, w: Math.SQRT1_2 };
  const bent = [bone("a"), { ...bone("b", 1), localRotation: turn, worldRotation: turn }];
  function pose(bones: IAutoMovieResolvedBone[]) {
    const out = new Float64Array(9);
    into(bones, out);
    assert.deepEqual(placed(bones), Array.from(out));
    const off = offsets(bones);
    assert.deepEqual(fold.offsets(bones), off);
    const light = new Float64Array(9);
    normals(bones, off, light);
    const maps = jacobians(bones, listed, new Float64Array(27));
    const displacement = new Float64Array(9);
    hold(bones, displacement);
    const contactPositions = new Float32Array(9);
    const report = contact.evaluate({ bones, outPositions: contactPositions });
    assert.equal(report.displacedCount, 3);
    return { out, light, maps: maps.slice(), displacement, contactPositions };
  }
  const first = pose(rest);
  const changed = pose(bent);
  assert.notDeepEqual(changed.out, first.out);
  const afterBuild = reads;
  assert.ok(afterBuild > 0);
  for (const count of [8, 16]) {
    for (let i = 0; i < count; ++i)
      assert.deepEqual(pose(i % 2 ? bent : rest), i % 2 ? changed : first);
    assert.equal(reads, afterBuild);
  }
  assert.deepEqual(Array.from(first.out), AutoMovieGeometrySkinning.prepareSkinMesh(mesh, rest)(rest));
  assert.deepEqual(Array.from(changed.out), AutoMovieGeometrySkinning.prepareSkinMesh(mesh, rest)(bent));
});

test("skin envelopes read each rest point twice and retain their workspace across palette edits", () => {
  const workspace = AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(1);
  for (const count of [8, 16]) {
    const points = new Float64Array(3 * count);
    const palette = new Float64Array(24 * count);
    for (let i = 0; i < count; ++i)
      for (const k of [0, 5, 10, 15, 19]) palette[24 * i + k] = 1;
    const usedJoints = Int32Array.from({ length: count }, (_, i) => i);
    for (const radius of [1, 2, 1]) {
      let reads = 0;
      points[0] = -radius;
      points[3] = radius;
      const restSphere = AutoMovieGeometrySkinning.prepareRestSphere(new Proxy(points, {
        get(target, key) { ++reads; return Reflect.get(target, key, target); },
      }), count);
      assert.equal(reads, 6 * count);
      assert.equal(restSphere.radius, radius);
      palette[12] = radius;
      const input: AutoMovieGeometrySkinning.ISkinEnvelopeInput = {
        paletteMethod: "dual-quaternion", palette, usedJoints, restSphere,
        pairs: Int32Array.of(0, 1), widest: 2,
      };
      const expected = AutoMovieGeometrySkinning.computePoseEnvelope(input, AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(count));
      assert.deepEqual(AutoMovieGeometrySkinning.computePoseEnvelope(input, workspace), expected);
      const allocated: Float64Array = workspace.reaches;
      let accesses = 0;
      const observed = new Proxy(palette, {
        get(target, key) { ++accesses; return Reflect.get(target, key, target); },
      });
      assert.deepEqual(AutoMovieGeometrySkinning.computePoseEnvelope({ ...input, palette: observed }, workspace), expected);
      assert.equal(workspace.reaches, allocated);
      assert.ok(accesses <= 16 * count + 8);
    }
  }
});

test("skin envelopes preserve finite radii and centres outside the squared range", () => {
  for (const r of [1e-200, 1e200, Number.MAX_VALUE / 2]) {
    const sphere = AutoMovieGeometrySkinning.prepareRestSphere([r, 0, 0, r * 2, 0, 0], 2);
    assert.equal(sphere.center.x, r * 1.5);
    assert.equal(sphere.radius, Math.max(sphere.center.x - r, 2 * r - sphere.center.x));
  }
});

test("a skin without folds may be written over its own rest points", () => {
  const rest = [bone("a"), bone("b")];
  const turn = { ...origin, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const bent = [bone("a", 2), { ...bone("b", 3), localRotation: turn, worldRotation: turn }];
  for (const method of ["linear", "dual-quaternion"] as const) {
    const mesh = triangle();
    mesh.skin!.method = method;
    const own = Float64Array.from(mesh.positions);
    const over = AutoMovieGeometrySkinning.prepareSkinMeshInto({ ...mesh, positions: own as unknown as number[] }, rest);
    for (const bones of [bent, rest, bent])
      assert.deepEqual(over(bones, own), AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest)(bones, new Float64Array(9)));
  }
});

test("skin heat shares coincident bone rays and agrees with an independent mesh query", () => {
  const { positions, indices } = triangle();
  const mesh = { positions, indices: indices! };
  const bar = [{ ...origin, z: -1 }, { ...origin, z: -2 }] as const;
  for (const count of [8, 16, 8]) {
    const bones = Array.from({ length: count }, () => [bar]);
    let casts = 0;
    const result = AutoMovieGeometrySkinning.weighBones(mesh, bones, undefined, undefined, {
      blocked: () => { ++casts; return false; },
    });
    assert.deepEqual(result, AutoMovieGeometrySkinning.weighBones(mesh, bones));
    assert.equal(casts, 3);
  }
});

test("a name that a pose holds twice reads the hinted place, and the first one without a right hint", () => {
  const turned = { x: 0, y: 0, z: 1, w: 0 };
  const rotation = AutoMovieGeometrySkinning.prepareBoneRotation([bone("b"), bone("a"), { ...bone("a"), worldRotation: turned }]);
  assert.equal(rotation("a", 2), turned);
  for (const hint of [-1, 0, 1, 3]) assert.equal(rotation("a", hint), still);
  assert.equal(rotation("a", 2), turned);
});
