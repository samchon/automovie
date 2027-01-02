import { AutoMovieGeometryMeshCrossingQuery, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { attachHumanProfile } from "../limb/attachHumanProfile";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { ARM_COLS } from "./ARM_COLS";
import { buildArmWithHand } from "./buildArmWithHand";
import { resolveHumanJoinWidths } from "./resolveHumanJoinWidths";

function section(sketch: IHumanSkinSketch, place: number) {
  const places = sketch.places!;
  const nearest = places.reduce((best, p, i) => Math.abs(p - place) < Math.abs(places[best]! - place) ? i : best, 0);
  return sketch.rows[nearest]!;
}

const fingers = ["index", "middle", "ring", "pinky"] as const;
type Finger = typeof fingers[number];

function centre(row: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.combine(row.map((p) => [1 / row.length, p]));
}

function atPlace(sketch: IHumanSkinSketch, place: number): AutoMovieVector3Tuple {
  const places = sketch.places!;
  const i = places.findIndex((p) => p >= place);
  if (places[i] === place) return centre(sketch.rows[i]!);
  const t = (place - places[i - 1]!) / (places[i]! - places[i - 1]!);
  return AutoMovieGeometrySolidVector.combine([[1 - t, centre(sketch.rows[i - 1]!)], [t, centre(sketch.rows[i]!)]]);
}

// Project every triangle edge clipped between the root exits and the first
// knuckles. Include collar triangles with palm vertices after smoothing.
function shaftSpans(
  roots: readonly AutoMovieVector3Tuple[],
  joint: AutoMovieVector3Tuple,
  points: readonly AutoMovieVector3Tuple[],
) {
  const origin = centre(roots);
  const axis = AutoMovieGeometrySolidVector.sub(joint, roots[1]!);
  const along = AutoMovieGeometrySolidVector.unit(axis)!;
  const across = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(along, AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(roots[3]!, roots[0]!), along)))!;
  const limit = AutoMovieGeometrySolidVector.dot(axis, along);
  const columns = points.map((p) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, origin), across));
  const heights = points.map((p) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, origin), along));
  return fingers.map(() => ({
    min: Infinity,
    max: -Infinity,
    edge(a: number, b: number) {
      const x = columns[a]!;
      const y = heights[a]!;
      const z = heights[b]!;
      if ((y < 0 && z < 0) || (y > limit && z > limit)) return;
      const at = (h: number) => x + (columns[b]! - x) * ((h - y) / (z - y));
      const first = y < 0 ? at(0) : y > limit ? at(limit) : x;
      const last = z < 0 ? at(0) : z > limit ? at(limit) : columns[b]!;
      this.min = Math.min(this.min, first, last);
      this.max = Math.max(this.max, first, last);
    },
  }));
}

function hand(name: "averageWoman" | "averageMan" | "child" | "heavyMan", reverseStart?: number) {
  const { sketches, notes } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
  const parts = Object.keys(sketches);
  const owners = new Map(parts.map((part, i) => [part, i]));
  const builder = new HumanQuadManifoldBuilder();
  const arm = sketches.arm!;
  assert.ok(arm.profile?.palmAt && arm.deltoid);
  // The fitted cap can precede 0.96. Start on its proximal side.
  const start = arm.places![0]!;
  assert.ok(start < arm.deltoid[0]);
  const shoulder = section(arm, start);
  const loop = Array.from({ length: ARM_COLS }, (_, i) => {
    const column = reverseStart === undefined ? i : (reverseStart + ARM_COLS - i) % ARM_COLS;
    const [x, y, z] = shoulder[Math.floor(column * shoulder.length / ARM_COLS)]!;
    return builder.addVertexXYZ(x, y, z, owners.get("arm")!, start, i / ARM_COLS);
  });
  // Each drawing must consult its own proximal phalanges even
  // when an earlier hand had identical dimensions.
  const reads = { index: 0, middle: 0, ring: 0, pinky: 0 };
  function measured(part: Finger): IHumanSkinSketch {
    const sketch = sketches[part]!;
    return attachHumanProfile({
      ...sketch,
      rows: new Proxy(sketch.rows, {
        get(rows, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) {
            const place = sketch.places![Number(key)]!;
            if (place >= 1 && place <= 2) ++reads[part];
          }
          return Reflect.get(rows, key);
        },
      }),
    }, sketch.profile);
  }
  const input = { ...sketches };
  for (const finger of fingers) input[finger] = measured(finger);
  const seams = new Set<number>();
  buildArmWithHand(builder, "left", loop, input, owners, seams, resolveHumanJoinWidths(input), 1.18);
  builder.smoothVertices(seams, 2, 0.3);
  const mesh = builder.finalize(parts, notes, true, false);
  for (const finger of fingers) assert.ok(reads[finger] > 0, `${name} skipped ${finger}`);
  const wrist = mesh.boundaries!.wrist!;
  assert.equal(wrist.length, 2 * ARM_COLS);
  const links = new Map<number, number>();
  for (let i = 0; i < wrist.length; ++i) links.set(wrist[i]!, wrist[(i + 1) % wrist.length]!);
  assert.equal(links.size, wrist.length);
  for (let i = 0; i < mesh.indices.length; ++i) {
    const a = mesh.indices[i]!;
    const b = mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!;
    if (links.get(a) === b) links.delete(a);
  }
  assert.equal(links.size, 0, `${name} wrist must include the intervening column at the wrap`);
  const inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(mesh.positions), indices: mesh.indices, normals: null, uvs: null, skin: null,
  });
  assert.deepEqual(inspect(mesh.positions).crossings, []);

  const points = Array.from(mesh.owners, (_, v): AutoMovieVector3Tuple => [
    -1000 * mesh.positions[3 * v + 2]!, 1000 * mesh.positions[3 * v + 1]!, 1000 * mesh.positions[3 * v]!,
  ]);
  const roots = fingers.map((finger) => atPlace(sketches[finger]!, 1.45));
  const spans = shaftSpans(roots, atPlace(sketches.middle!, 2), points);
  const shafts = new Map(fingers.map((finger, i) => [owners.get(finger)!, spans[i]!]));

  // Recover each web from the shared palm vertices in the two finger collars.
  const collars = new Map(fingers.map((finger) => [owners.get(finger)!, new Set<number>()]));
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const face = [mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!];
    const digits = new Set(face.map((v) => mesh.owners[v]!).filter((owner) => collars.has(owner)));
    assert.ok(digits.size <= 1, `${name} joined shafts at ${i}`);
    for (const digit of digits) {
      for (const [k, v] of face.entries()) {
        if (mesh.owners[v] === owners.get("arm")) collars.get(digit)!.add(v);
        shafts.get(digit)!.edge(v, face[(k + 1) % 3]!);
      }
    }
  }

  // At the root exits, project the web onto the line between the two
  // section centres. The web should open into the gap between the
  // facing walls. The two fingers need not have equal breadth.
  for (let i = 1; i < fingers.length; ++i) {
    const first = fingers[i - 1]!;
    const second = fingers[i]!;
    const one = collars.get(owners.get(first)!)!;
    const other = collars.get(owners.get(second)!)!;
    const common = [...one].filter((v) => other.has(v));
    const path = mesh.boundaries![`${first}.web`]!;
    assert.deepEqual(new Set(path), new Set(common));
    assert.ok(mesh.openBoundaries!.includes(`${first}.web`));
    const web = common.map((v) => points[v]!);
    const gap = spans[i]!.min - spans[i - 1]!.max;
    const detail = Math.max(sketches[first]!.detail, sketches[second]!.detail);
    assert.ok(Number.isFinite(gap) && gap > detail, JSON.stringify({ name, first, second, gap, detail }));
    assert.ok(web.length >= 2, `${name} ${first}/${second} have no common web edge`);
    const a = section(sketches[first]!, 1.45);
    const b = section(sketches[second]!, 1.45);
    const origin = centre(a);
    const across = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(centre(b), origin))!;
    const project = (p: AutoMovieVector3Tuple) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, origin), across);
    const left = Math.max(...a.map(project));
    const right = Math.min(...b.map(project));
    const middle = project(centre(web));
    assert.ok(left < middle && middle < right, JSON.stringify({ name, first, second, left, right, middle }));
  }
  return { mesh, reads };
}

test("fresh hands keep all three webs between the facing finger walls when the hand breadth changes", () => {
  const broad = hand("heavyMan");
  const narrow = hand("averageWoman");
  const again = hand("heavyMan");
  assert.notDeepEqual(broad.mesh.positions, narrow.mesh.positions);
  assert.notEqual(again.mesh.positions, broad.mesh.positions);
  assert.deepEqual(again, broad);
});

test.each(["averageMan", "child"] as const)("the webs of %s emerge between adjacent finger roots", (name) => {
  hand(name);
});

test("redistributing the palm leaves the thumb opening clear with reversed shoulder winding", () => {
  // Starting the reversed loop at column 14 exposed two crossings when
  // the finger web adjustment reached the strips at the thumb opening.
  hand("heavyMan", 14);
});
