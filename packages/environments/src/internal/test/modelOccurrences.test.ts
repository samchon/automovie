import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import { AutoMovieEnvironmentRide } from "../../templates/ride/AutoMovieEnvironmentRide";
import { plainBox } from "./place-changes/plainBox";

const panel = {
  type: "model", id: "panel", name: "panel", draw: { family: "panel", units: {} }, physics: null,
  parts: [{ id: "body", shape: { type: "box", width: 1, height: 2, depth: 0.04 } }],
} as const;
const path = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] };

for (const method of ["carrier", "building"] as const)
  test(method + " serializes one model definition and two separate uses", () => {
    const build = (depth: number) => {
      const second = {
        ...panel, location: { file: "place.ts", line: 20, column: 3 },
        parts: [{ id: "body", shape: { type: "box", width: 1, height: 2, depth } }],
      } as const;
      if (method === "carrier")
        return AutoMovieEnvironmentTrack.carrier({
          way: path, cars: [{ id: "left", model: panel, rest: 3 }, { id: "right", model: second, rest: 8 }],
        });
      return AutoMovieEnvironmentLayout.building({
        color: "#887766", wallThickness: 0.15, slabThickness: 0.1,
        levels: [{ id: "ground", height: 3,
          rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } } },
          openings: [panel, second].map((model, index) => ({
            id: index === 0 ? "left" : "right", kind: "window", between: { from: "hall", to: null },
            offset: index === 0 ? -1.5 : 1.5, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
            fill: { type: "model" as const, model },
          })),
        }],
      });
    };
    const uses = (depth: number) => {
      const source = build(depth);
      const items = source.type === "carrier" ? source.cars : source.levels[0]!.openings!;
      assert.deepEqual(items.map(({ id }) => id), ["left", "right"]);
      return items.map((item) => {
        const fill = "fill" in item ? item.fill : item;
        assert.ok(fill && "model" in fill);
        return fill.model;
      });
    };
    const changed = uses(0.08);
    assert.deepEqual(changed[0], panel);
    assert.ok(changed[1] && "type" in changed[1] && changed[1].type === "model");
    const same = uses(0.04);
    assert.deepEqual(same[0], panel);
    assert.deepEqual(JSON.parse(JSON.stringify(same[1])), {
      type: "reference", target: "model", id: "panel", location: { file: "place.ts", line: 20, column: 3 },
    });
    assert.deepEqual(uses(0.08), changed);
  });

test("a deck with dimensions survives removal of its supplied part", () => {
  const size = { width: 2, length: 3, thickness: 0.2 };
  const make = (platform: AutoMovieEnvironmentRide.ITrackedRideSpaceProps["platform"]) =>
    AutoMovieEnvironmentRide.trackedRideSpace({
      id: "loop", platform, path, rail: { gauge: 0.7, width: 0.1, height: 0.12 },
      cars: [{ id: "car", part: plainBox([1, 1, 1]), rest: 3 }],
      stations: [{ id: "dock", frame: { xyz: [3, 0, 4], xyzw: [0, 0, 0, 1] } }],
    });
  const supplied = { ...size, part: plainBox([3, 0.2, 3]) };
  const removed = { ...supplied, part: undefined };
  const base = make(size);
  const installed = make(supplied);
  assert.notDeepEqual(installed.places[1], base.places[1]);
  assert.deepEqual(installed.places[0], base.places[0]);
  assert.deepEqual(make(removed), base);
  assert.deepEqual(make(supplied), installed);
});
