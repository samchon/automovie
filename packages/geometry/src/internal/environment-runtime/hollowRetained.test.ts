import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { digestTestContent } from "../test/model/digestTestContent";
import { dot } from "../vectors/vector3";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentElementResults } from "./environmentElementResults";

type Snapshot = environmentElementResults.ISnapshot;
const stone = { color: "#777777", material: "stone" } as const;

function read(input: IEnvironmentInput, previous?: Snapshot): Snapshot {
  const result = environmentElementResults.evaluate(input, digestTestContent, previous);
  if (previous) {
    const fresh = environmentElementResults.evaluate(input, digestTestContent);
    assert.deepEqual(result.collisions, fresh.collisions);
    assert.deepEqual(result.drawings, fresh.drawings);
    assert.deepEqual(result.patches, fresh.patches);
    assert.deepEqual(result.portals, fresh.portals);
    assert.deepEqual(result.links, fresh.links);
    assert.deepEqual(result.faults.map((f) => [f.segments, f.message]), fresh.faults.map((f) => [f.segments, f.message]));
  }
  return result;
}

function materialAt(value: Snapshot, id: string, p: IAutoMovieVector3): boolean {
  return value.collisions.some(({ entryId, frame, geometry }) => {
    if (entryId !== id) return false;
    const q = prepareLocalPoint(frame)(p);
    if (geometry.kind === "hull")
      return buildPhysicalHullFaces(geometry.points).faces.every((face) => dot(face.normal, q) <= face.offset + 1e-9);
    if (geometry.kind !== "box") return false;
    const h = geometry.halfExtents;
    return Math.abs(q.x) <= h.x && Math.abs(q.y) <= h.y && Math.abs(q.z) <= h.z;
  });
}

function volume(value: Snapshot, id: string) {
  let sum = 0;
  for (const { entryId, geometry } of value.collisions) {
    if (entryId !== id) continue;
    if (geometry.kind === "hull") sum += solidHullMass(buildPhysicalHullFaces(geometry.points))!.volume;
    if (geometry.kind === "box") {
      const h = geometry.halfExtents;
      sum += 8 * h.x * h.y * h.z;
    }
  }
  return sum;
}

test("keeps the rock inside a concave swept section across a retained edit", () => {
  const input = (notch: number): IEnvironmentInput => ({
    scope: [], models: { next: new Map() }, source: { type: "environment", id: "mine", entries: [
      { id: "duct", type: "place", content: { type: "enclosed", sweep: {
        path: [{ x: -2, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }], finish: stone,
        section: [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 },
          { x: notch, y: 1 }, { x: notch, y: 2 }, { x: -1, y: 2 }],
      } } },
      { id: "rock", type: "place", content: { type: "mass", height: 4, finish: stone, hollows: [["duct"]],
        outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
      } },
    ] },
  });
  const previous = read(input(0));
  const id = "mine/rock/facade";
  assert.deepEqual(previous.faults, []);
  assert.ok(Math.abs(volume(previous, id) - 132) < 1e-8);
  const point = { x: 0.3, y: 2.4, z: 0.25 };
  assert.equal(materialAt(previous, id, point), true);
  assert.equal(materialAt(previous, id, { ...point, y: 1.4 }), false);
  const same = read(input(0), previous);
  assert.equal(same.counts.elementsLowered, 0);
  const edited = read(input(0.5), same);
  assert.equal(materialAt(edited, id, point), false);
  assert.ok(Math.abs(volume(edited, id) - 130) < 1e-8);
  assert.equal(materialAt(previous, id, point), true);
  assert.deepEqual(read(input(0), edited).collisions, previous.collisions);
});

test("keeps a bent passage unchanged when its section starts on another corner", () => {
  const points = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  for (const offset of [0, 1, 2]) {
    const result = read({ scope: [], models: { next: new Map() }, source: {
      type: "environment", id: "mine", entries: [
        { id: "duct", type: "place", content: { type: "enclosed", sweep: {
          path: [{ x: 0, y: 1, z: 0 }, { x: 3, y: 1, z: 0 }, { x: 3, y: 1, z: 4 }],
          section: [...points.slice(offset), ...points.slice(0, offset)], finish: stone,
        } } },
        { id: "rock", type: "place", content: { type: "mass", height: 3, finish: stone, hollows: [["duct"]],
          outline: { type: "rectangle", x: -1, z: -1, width: 6, depth: 6 },
        } },
      ],
    } });
    assert.deepEqual(result.faults, []);
    const removed = 108 - volume(result, "mine/rock/facade");
    // Half a square metre along the centroid, which runs 1/3 inside the turn of 3 m and 4 m.
    assert.ok(Math.abs(removed - 19 / 6) < 1e-8, String(removed));
  }
});

test("keeps a thin residual and a thin notch on opposite sides of the same plane", () => {
  const delta = 2 ** -41;
  for (const leave of [true, false]) {
    const result = read({ scope: [], models: { next: new Map() }, source: {
      type: "environment", id: "set",
      entries: [{ id: "block", type: "place", content: { type: "mass", height: 1, finish: stone,
        outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
      } }],
      openings: [{ id: "through", hostId: "block", from: null, to: null, kind: "hatch",
        fill: { type: "void", width: 1, height: 1 },
        outline: (leave ? [0, 1 - delta] : [1 - delta, 2]).flatMap((x, i) =>
          i === 0 ? [{ x, y: 1 }, { x, y: 0 }] : [{ x, y: 0 }, { x, y: 1 }]),
      }],
    } });
    assert.deepEqual(result.faults, []);
    assert.equal(volume(result, "set/block/facade"), leave ? delta : 1 - delta);
    const top = result.patches.find((row) => row.support.spaceId === "set/block")!;
    const xs = top.support.boundary.map((p) => p.x);
    assert.equal(Math.max(...xs) - Math.min(...xs), leave ? delta : 1 - delta);
  }
});

test("detects a gallery through a concave notch inside the host bounds", () => {
  const result = read({ scope: [], models: { next: new Map() }, source: {
    type: "environment", id: "mine", entries: [
      { id: "room", type: "place", content: { type: "enclosed", extrude: { height: 1, base: 1,
        outline: { type: "rectangle", x: 0.5, z: 0.5, width: 1, depth: 1 } } } },
      { id: "rock", type: "place", content: { type: "mass", height: 3, finish: stone, hollows: [["room"]],
        outline: { type: "polygon", vertices: [
          { x: -1, z: -1 }, { x: 3, z: -1 }, { x: 3, z: 1 },
          { x: 1, z: 1 }, { x: 1, z: 3 }, { x: -1, z: 3 },
        ] },
      } },
    ],
  } });
  assert.equal(result.faults.length, 1);
  assert.match(result.faults[0]!.message, /breaks through the outline/);
});
