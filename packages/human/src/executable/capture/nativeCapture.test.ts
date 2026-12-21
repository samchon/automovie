import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { deriveHumanLidMargins } from "../../internal/eye-rig/deriveHumanLidMargins";
import { bindRegisteredHumanSkin } from "../../internal/skin-rig/bindRegisteredHumanSkin";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { nativeCapture } from "./nativeCapture";

test("the registered reference closes both eyes through the decoded blink sweep", () => {
  const person = "f1-registered";
  const source = nativeCapture(person, (fields) => fields).construct();
  const { prepared } = bindRegisteredHumanSkin(source, person);
  const id = AutoMovieHumanPreparedSkin.identity(source.mesh, source.frames, source.options);
  const archive = AutoMovieHumanPreparedSkin.encode(prepared, id, 1024 ** 3);
  const decoded = AutoMovieHumanPreparedSkin.decode(archive, id, archive.length);
  const original = prepared.instantiate();
  const restored = decoded.instantiate();
  try {
    const { coordinates, owners } = decoded;
    const positions = Array.from(restored.positions());
    const indices = decoded.bodyMesh.indices!;
    const { margins, influence } = deriveHumanLidMargins({ coordinates, owners, positions, indices });
    assert.equal(margins.size, 2);
    const local: number[] = [];
    function lid(v: number): boolean {
      const owner = owners[coordinates[3 * v]!]!;
      return influence.has(v) || owner === "eye.pocket" || owner === "eye.pocket.mirror";
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]!;
      const b = indices[i + 1]!;
      const c = indices[i + 2]!;
      if (lid(a) || lid(b) || lid(c)) local.push(a, b, c);
    }
    assert.ok(local.length > 0);
    const crossings = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions, indices: local, normals: null, uvs: null, skin: null,
    });
    // The two paths follow mesh traversal order, which reverses on reflection.
    for (const pair of margins.values()) {
      const mean = (arc: number[]): number =>
        arc.reduce((sum, v) => sum + positions[3 * v + 1]!, 0) / arc.length;
      if (mean(pair[0]) < mean(pair[1])) pair.reverse();
    }
    const previous = new Map<number, number>();
    const failures: object[] = [];
    function ownersOf(triangle: number): string {
      return [...new Set(local.slice(3 * triangle, 3 * triangle + 3)
        .map((v) => owners[coordinates[3 * v]!]!))].join("+");
    }
    for (const weight of [0, 0.25, 0.5, 0.75, 1]) {
      const expressionWeights = { eyeBlinkLeft: weight, eyeBlinkRight: weight };
      for (const instance of [original, restored])
        assert.ok(instance.patch({ expressionWeights }).success);
      const posed = restored.positions();
      assert.deepEqual(posed, original.positions());
      const { crossings: hits } = crossings(posed);
      if (hits.length) {
        const pairs = new Map<string, number>();
        for (const { triangle, other } of hits) {
          const pair = ownersOf(triangle) + "/" + ownersOf(other);
          pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
        }
        failures.push({ weight, count: hits.length, pairs: [...pairs], first: hits[0] });
      }
      for (const [sign, [upper, lower]] of margins) {
        const mid = (posed[3 * upper[0]! + 2]! + posed[3 * upper.at(-1)! + 2]!) / 2;
        function height(arc: readonly number[]): number {
          for (let i = 1; i < arc.length; ++i) {
            const a = 3 * arc[i - 1]!;
            const b = 3 * arc[i]!;
            const start = posed[a + 2]!;
            const end = posed[b + 2]!;
            if (start <= mid && mid < end)
              return posed[a + 1]! + (mid - start) / (end - start) * (posed[b + 1]! - posed[a + 1]!);
          }
          throw new Error("The eyelid does not span the canthal midpoint.");
        }
        const gap = height(upper) - height(lower);
        assert.ok(gap < (previous.get(sign) ?? Infinity), JSON.stringify({ sign, weight, gap }));
        if (weight < 1) assert.ok(gap > 0);
        // Same 0.05 mm posterior drift bound as deriveHumanLidRig.test.
        else assert.ok(Math.abs(gap) <= 0.00005, JSON.stringify({ sign, gap }));
        previous.set(sign, gap);
      }
    }
    assert.deepEqual(failures, [], JSON.stringify(failures));
  } finally {
    original.dispose();
    restored.dispose();
  }
});
