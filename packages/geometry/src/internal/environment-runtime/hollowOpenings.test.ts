import type { IAutoMovieEnvironmentHostOpening } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { segmentPiercesTriangle } from "../mesh-crossing/segmentPiercesTriangle";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { digestTestContent } from "../test/model/digestTestContent";
import { toTuple } from "../vectors/vector3";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentElementResults } from "./environmentElementResults";
import { environmentGround } from "./environmentGround";
import { measureSlabCuts } from "./measureSlabCuts";

const box = (x: number, y: number, w: number, h: number) =>
  [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
const rotation = prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
const deck = (openings: IAutoMovieEnvironmentHostOpening[]): IEnvironmentInput => ({
  scope: [], models: { next: new Map() }, source: { type: "environment", id: "set", openings,
    entries: [{ type: "place", id: "deck", content: { type: "mass", height: 0.2, finish: { color: "#777777" },
      outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 } } }],
  },
});
function cut(id: string, x: number): IAutoMovieEnvironmentHostOpening {
  return { id, hostId: "deck", kind: "hatch", from: null, to: null, fill: { type: "void", width: 1, height: 1 },
    host: { type: "tube", radius: 2.5, thickness: 0.2, frame: { position: { x, y: 0.1, z: 0 }, rotation } } };
}
function read(input: IEnvironmentInput, previous?: environmentElementResults.ISnapshot) {
  const value = environmentElementResults.evaluate(input, digestTestContent, previous);
  const fresh = environmentElementResults.evaluate(input, digestTestContent);
  assert.deepEqual(value.collisions, fresh.collisions);
  assert.deepEqual(value.drawings, fresh.drawings);
  assert.deepEqual(value.anchors, fresh.anchors);
  assert.deepEqual(value.patches, fresh.patches);
  assert.deepEqual(value.faults.map((f) => [f.segments, f.message]), fresh.faults.map((f) => [f.segments, f.message]));
  return value;
}

/** The deck placement is at the origin. Probe the actual part and solid frames independently. */
function ray(snapshot: environmentElementResults.ISnapshot, x: number): boolean[] {
  const at = { x, y: 0.1, z: 0.37 };
  const id = "set/deck/facade";
  const solid = snapshot.collisions.some(({ entryId, frame, geometry }) => {
    if (entryId !== id) return false;
    const local = prepareLocalPoint(frame);
    const point = local(at);
    if (geometry.kind === "box")
      return Math.abs(point.x) < geometry.halfExtents.x && Math.abs(point.z) < geometry.halfExtents.z;
    if (geometry.kind !== "hull") return false;
    const start = toTuple(local({ ...at, y: 1 }));
    const end = toTuple(local({ ...at, y: -1 }));
    return buildPhysicalHullFaces(geometry.points).faces.some(({ loop }) => {
      for (let i = 2; i < loop.length; ++i)
        if (segmentPiercesTriangle(start, end, [loop[0]!, loop[i - 1]!, loop[i]!].map(toTuple), 0)) return true;
      return false;
    });
  });
  const drawn = snapshot.drawings.find((row) => row.placement === id)!.model.parts.some(({ geometry, transform }) => {
    const local = transform ? prepareLocalPoint({ position: transform.translation, rotation: transform.rotation })
      : (p: typeof at) => p;
    if (geometry.type === "primitive" && geometry.shape.type === "box") {
      const point = local(at);
      return Math.abs(point.x) < geometry.shape.width / 2 && Math.abs(point.z) < geometry.shape.depth / 2;
    }
    assert.equal(geometry.type, "mesh");
    const { positions, indices } = geometry.mesh;
    assert.ok(indices, "Residual hull drawings need indexed faces");
    const start = toTuple(local({ ...at, y: 1 }));
    const end = toTuple(local({ ...at, y: -1 }));
    for (let i = 0; i < indices.length; i += 3) {
      const tri = [0, 1, 2].map((d) => {
        const j = 3 * indices[i + d]!;
        return [positions[j]!, positions[j + 1]!, positions[j + 2]!];
      });
      if (segmentPiercesTriangle(start, end, tri, 0)) return true;
    }
    return false;
  });
  return [solid, drawn];
}

test("clips inline tube cuts on the named deck before combining their footprints", () => {
  const missed = read(deck([cut("a", 10)]));
  assert.match(missed.faults[0]!.message, /misses/);
  assert.deepEqual(missed.collisions, read(deck([])).collisions);
  assert.ok(!missed.anchors.some((a) => a.path[0] === "openings"));
  const pair = read(deck([cut("a", 0.5), cut("b", 1)]), missed);
  assert.equal(pair.faults.length, 1);
  assert.match(pair.faults[0]!.message, /overlaps/);
  assert.deepEqual(pair.faults[0]!.segments, ["openings", 1, "outline"]);
  const ground = environmentGround(pair.state.patches, new Set(["set/deck"]));
  const at = (x: number) => ground({ x, z: 0.5, spaceId: "set/deck" });
  assert.equal(at(-0.25)?.height, 0.2);
  assert.equal(at(0.25), null);
  assert.equal(at(1.25), null);
  assert.equal(at(1.75)?.height, 0.2);
  let volume = 0;
  for (const { geometry, entryId } of pair.collisions) {
    if (entryId !== "set/deck/facade") continue;
    if (geometry.kind === "hull") volume += solidHullMass(buildPhysicalHullFaces(geometry.points))!.volume;
    if (geometry.kind === "box") {
      const h = geometry.halfExtents;
      volume += 8 * h.x * h.y * h.z;
    }
  }
  assert.ok(Math.abs(volume - 6.9) < 1e-9, String(volume));
  const undo = read(deck([cut("a", 10)]), pair);
  assert.deepEqual(undo.drawings, missed.drawings);
  for (const x of [0.25, 0.75, 1.25]) {
    assert.deepEqual(ray(missed, x), [true, true]);
    assert.deepEqual(ray(pair, x), [false, false]);
    assert.deepEqual(ray(undo, x), [true, true]);
  }
  assert.deepEqual(ray(pair, 1.75), [true, true]);
  assert.equal(at(1.25), null);
  const outside = measureSlabCuts(box(0, 0, 4, 4), 0.2, [
    { id: "a", ring: [{ x: 0, y: 1 }, { x: 0, y: -2 }, { x: 3, y: -2 }] },
    { id: "b", ring: [{ x: 4, y: 1 }, { x: 4, y: -2 }, { x: 1, y: -2 }] },
  ]);
  assert.deepEqual(outside.faults, []);
});

test("joins only the named matching cuts in an atrium and retains the third deck", () => {
  const house = (both: boolean): IEnvironmentInput => ({
    scope: [], models: { next: new Map() }, source: { type: "environment", id: "wing", entries: [{
      type: "place", id: "house", content: { type: "building", finish: { color: "#999999" },
        wallThickness: 0.2, slabThickness: 0.1, levels: ["hall", "gallery", "deck"].map((id) => ({
          id, height: 3, rooms: [{ id: "bay", outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 } }],
        })),
      },
    }], openings: (both ? ["gallery/bay/floor", "hall/bay/ceiling"] : ["gallery/bay/floor"]).map((path) => ({
      id: path, kind: "hatch", hostId: "house/" + path,
      from: ["house", "hall", "bay"], to: ["house", "gallery", "bay"],
      fill: { type: "void", width: 1, height: 1 },
    })) },
  });
  const one = read(house(false));
  const two = read(house(true), one);
  assert.deepEqual(two.faults, []);
  assert.equal(one.links.length, 0);
  assert.ok(two.links.length > 0);
  assert.deepEqual(two.state.rooms.map((r) => r.faces.flatMap((f) => f.openings).length), [1, 1, 0]);
  const ground = environmentGround(two.state.patches, new Set(two.spaces.map((s) => s.id)));
  assert.equal(ground({ spaceId: "wing/house/gallery/bay", x: 0, z: 0.5 }), null);
  assert.ok(ground({ spaceId: "wing/house/deck/bay", x: 0, z: 0.5 }));
  assert.deepEqual(read(house(false), two).links, one.links);
});

test("skips boolean intersection on disjoint host openings in lowerHostOpenings", () => {
  const readsByN: number[] = [];
  for (const n of [8, 16]) {
    let ringReads: number = 0;
    const openings: IAutoMovieEnvironmentHostOpening[] = Array.from({ length: n }, (_, i) => {
      const x0 = i * 3 + 0.5;
      return {
        id: `h${i}`,
        host: {
          type: "wall",
          thickness: 0.2,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        kind: "window",
        from: null,
        to: null,
        fill: { type: "void", width: 1, height: 1 },
        outline: [
          { x: x0, y: 0.5 },
          { x: x0 + 1, y: 0.5 },
          { x: x0 + 1, y: 1.5 },
          { x: x0, y: 1.5 },
        ].map(({ x, y }) => ({
          get x() {
            ++ringReads;
            return x;
          },
          y,
        })),
      };
    });
    const input: IEnvironmentInput = {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "set",
        openings,
        entries: [],
      },
    };
    const snap = environmentElementResults.evaluate(input, digestTestContent);
    assert.deepEqual(snap.faults, []);
    readsByN.push(ringReads);
  }
  // Linear O(N) vs quadratic O(N^2) overlap checks: doubling N from 8 to 16 stays well below 2.5x.
  assert.ok(readsByN[1]! <= readsByN[0]! * 2.5, `expected linear scaling on disjoint host openings, got N=8: ${readsByN[0]}, N=16: ${readsByN[1]}`);
});
