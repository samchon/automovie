import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentSeams } from "@automovie/core";
import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";

const left: Shirt.ISide = {
  shoulder: 0.2, chest: 0.26, arm: 0.28, ease: 0.06,
  length: 0.61, cuff: 0.24, passage: 0.22,
};
const size: Shirt.IParams = {
  left, hemHeight: 0.85, torso: 0.65, depth: 0.21, scoop: 0.04,
  frontDrop: 0.08, backDrop: 0.03, halfNeck: 0.09, placket: 0.025,
  band: 0.035, segments: 8, stations: [0.06, 0.25, 0.5], density: 0.16,
};
const spread: Shirt.IPose = {
  left: { upper: { x: 1, y: 0, z: 0 }, lower: { x: 1, y: 0, z: 0 }, elbow: 0.3 },
  right: { upper: { x: -1, y: 0, z: 0 }, lower: { x: -1, y: 0, z: 0 }, elbow: 0.3 },
};

function prepare(params: Shirt.IParams): Shirt.IPrepared {
  const result = Shirt.prepare(params, spread);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function torso(shirt: Shirt.IDraft): readonly IAutoMovieGarmentPanel[] {
  return shirt.pattern.panels.filter((panel) => !panel.id.endsWith(".sleeve") && !panel.id.endsWith(".cuff"));
}

function travel(flat: readonly IAutoMovieVector2[], run: readonly number[]): number {
  let total: number = 0;
  for (let i: number = 1; i < run.length; ++i) {
    const a: IAutoMovieVector2 = flat[run[i - 1]!]!;
    const b: IAutoMovieVector2 = flat[run[i]!]!;
    total += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return total;
}

// A picometre covers roundoff from summing the sampled metre-scale chords.
const roundoff: number = 1e-12;

describe("garmentShirt", () => {
  for (const scale of [1, 1.15])
    it(`preserves the torso at scale ${scale} through sleeve edits and articulated poses`, () => {
      const side: Shirt.ISide = { ...left, chest: left.chest * scale, shoulder: left.shoulder * scale };
      const long: Shirt.IPrepared = prepare({ ...size, left: side });
      const short: Shirt.IPrepared = prepare({
        ...size, left: { ...side, length: 0.255, cuff: 0.32, passage: 0.29 },
      });
      assert.deepEqual(torso(short), torso(long));
      for (const shirt of [short, long]) {
        const { topology: mesh, positions } = shirt;
        const seams = mesh.seams.filter((s) => s.id.endsWith(".armhole"));
        assert.equal(seams.length, 4);
        for (const seam of seams) {
          assert.ok(nclose(travel(mesh.flat, seam.a), travel(mesh.flat, seam.b), roundoff));
          assert.ok(travel(mesh.flat, seam.a) > size.depth);
          assert.deepEqual(seam.a.map((i) => mesh.particles[i]), seam.b.map((i) => mesh.particles[i]));
          const shoulder: number = Math.max(...seam.a.map((i) => Math.abs(positions[3 * mesh.particles[i]!]!)));
          assert.ok(nclose(shoulder, side.shoulder, roundoff));
        }
        const rim = mesh.rims.find((r) => r.names.includes("left.cuff"))!;
        const length: number = shirt === long ? 0.61 : 0.255;
        const radius: number = (shirt === long ? 0.24 : 0.32) / (2 * Math.PI);
        const y: number = 1.5 - 0.34 / (2 * Math.PI);
        const lifted = shirt.pose({ ...spread, left: {
          ...spread.left, upper: { x: 0, y: 1, z: 0 }, lower: { x: 0, y: 1, z: 0 },
        } });
        const crossed = shirt.pose({
          left: { ...spread.left, upper: { x: 0, y: 0, z: 1 }, lower: spread.right.lower },
          right: { ...spread.right, upper: { x: 0, y: 0, z: 1 }, lower: spread.left.lower },
        });
        assert.ok(lifted.success && crossed.success);
        for (const i of rim.particles) {
          const k: number = 3 * i;
          assert.ok(nclose(positions[k]!, side.shoulder + length, roundoff));
          assert.ok(nclose(lifted.value[k + 1]!, y + length, roundoff));
          assert.ok(nclose(Math.hypot(lifted.value[k]! - side.shoulder, lifted.value[k + 2]!), radius, roundoff));
          if (shirt === long) {
            assert.ok(nclose(crossed.value[k]!, side.shoulder - 0.31, roundoff));
            assert.ok(nclose(Math.hypot(crossed.value[k + 1]! - y, crossed.value[k + 2]! - 0.3), radius, roundoff));
          }
        }
        // The closest point on each regular cuff chord is its midpoint.
        // Check the inscribed aperture, including the space between vertices.
        const passingRadius: number = (shirt === long ? 0.22 : 0.29) / (2 * Math.PI);
        for (const [index, particle] of rim.particles.entries()) {
          const a: number = 3 * particle;
          const b: number = 3 * rim.particles[(index + 1) % rim.particles.length]!;
          const raised: Float64Array = lifted.value;
          assert.ok(Math.hypot(
            (raised[a]! + raised[b]!) / 2 - side.shoulder,
            (raised[a + 2]! + raised[b + 2]!) / 2,
          ) > passingRadius);
          if (shirt === long)
            assert.ok(Math.hypot(
              (crossed.value[a + 1]! + crossed.value[b + 1]!) / 2 - y,
              (crossed.value[a + 2]! + crossed.value[b + 2]!) / 2 - 0.3,
            ) > passingRadius);
        }
        for (const seam of seams)
          for (const draw of seam.a) {
            const k: number = 3 * mesh.particles[draw]!;
            for (let j: number = k; j < k + 3; ++j)
              assert.ok(nclose(crossed.value[j]!, positions[j]!, roundoff));
          }
        assert.equal(mesh.rims.length, 3);
        const opening = mesh.rims.find((r) => r.names.includes("neck"))!;
        assert.ok(["hem", "left.placket", "right.placket"].every((name) => opening.names.includes(name)));
        for (const closure of shirt.closures)
          for (const site of [closure.left, closure.right])
            assert.ok(mesh.flat.some((point, i) => mesh.panels[i] === site.panel &&
              nclose(point.x, site.point.x, roundoff) && nclose(point.y, site.point.y, roundoff)));
      }
    });

  it("grades one side independently and rejects a swapped cap by its balance marks", () => {
    const shirt: Shirt.IPrepared = prepare({ ...size, right: { ...left, shoulder: 0.22, chest: 0.29, ease: 0.08 } });
    const { flat, panels } = shirt.topology;
    const right: number = Math.max(...flat.map((v, i) => panels[i] === "right.front" ? Math.abs(v.x) : 0));
    assert.ok(nclose(right, 0.29, roundoff));
    const seams: IAutoMovieGarmentSeam[] = shirt.seams.map((s) => {
      if (s.id !== "left.front.armhole" && s.id !== "left.back.armhole") return s;
      const other = shirt.seams.find((t) => t.id === (s.id === "left.front.armhole" ? "left.back.armhole" : "left.front.armhole"))!;
      return { ...s, b: other.b };
    });
    const reversed = AutoMovieCoreGarmentSeams.compile(shirt.pattern, seams);
    assert.ok(!reversed.success && reversed.errors.some((e) => e.reason.includes("notch")));
  });

  it("refuses impossible cuff passage, cap reach and misplaced closures", () => {
    const bad = Shirt.draft({ ...size, left: { ...left, cuff: 0.2 }, stations: [0.2, 0.1] });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map((e) => e.path), ["stations[1]", "left.cuff"]);
    assert.ok(!Shirt.draft({ ...size, left: { ...left, length: 0.12 } }).success);
    assert.ok(!Shirt.draft({ ...size, left: { ...left, ease: 0.25 } }).success);
    // Four chords around a 240 mm cuff do not admit a 220 mm circular hand.
    assert.ok(!Shirt.draft({ ...size, segments: 2 }).success);
    const shirt: Shirt.IPrepared = prepare(size);
    assert.ok(!shirt.pose({ ...spread, left: { ...spread.left, upper: { x: 0, y: 0, z: 0 } } }).success);
  });
});
