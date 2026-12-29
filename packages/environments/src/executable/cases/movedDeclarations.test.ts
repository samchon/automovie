import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentDeclaration, IAutoMovieEnvironmentEntry } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentFeature,
  AutoMovieEnvironmentRide,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSite,
  AutoMovieEnvironmentSpace,
} from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { plainDoor } from "../../internal/test/place-changes/plainDoor";
import type { IEnvironmentCaptureFault } from "../internal/capture-subjects/IEnvironmentCaptureFault";
import { noteFaults } from "../internal/capture-subjects/noteFaults";
import { environmentCaptureSubjects } from "../internal/environmentCaptureSubjects";

test("keeps paths and frames of the moved places", () => {
  const station = { xyz: [1.4, 0, 5], xyzw: [0, 0, 0, 1] } as const;
  const ride = AutoMovieEnvironmentRide.trackedRideSpace({
    id: "coaster",
    path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }], join: "straight" },
    rail: { gauge: 1.2, width: 0.1, height: 0.12 },
    platform: { length: 3, width: 1.5, thickness: 0.18 },
    cars: [{ id: "carrier", part: plainBox([1, 0.6, 2]), rest: 4 }],
    stations: [{ id: "platform", frame: station, at: 5 }],
  });
  assert.deepEqual(ride.places.map(({ name }) => name), ["carrier", "stops/platform"]);
  assert.deepEqual(ride.places[0]!.along, { way: "track", rest: 4 });
  assert.equal(ride.places[0]!.frame, undefined);
  assert.deepEqual(ride.places[1]!.frame, station);
  assert.deepEqual(ride.ways?.[0]?.stops, [{ id: "platform", at: 5, place: "stops/platform" }]);

  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const room = AutoMovieEnvironmentSpace.compose({
    id: "room",
    places: [AutoMovieEnvironmentSite.placement({ name: "door", use: plainDoor(), frame })],
  });
  assert.deepEqual(room.places.map(({ name, frame }) => ({ name, frame })), [{ name: "door", frame }]);
});

const room = { type: "size", width: 8, depth: 6 } as const;
const relation = { type: "at", at: { x: 0, z: 1.5 } } as const;
const box = plainBox([1, 1, 1]);
const counter = { id: "counter", model: box, relation };
const { color: _color, ...unpainted } = box.element;

function cafe(content: ReturnType<typeof AutoMovieEnvironmentRoom.furnishedRoom>): IAutoMovieEnvironmentEntry {
  return { type: "place", id: "cafe", content };
}

const cases: Record<string, readonly IAutoMovieEnvironmentEntry[]> = {
  overlap: [cafe(AutoMovieEnvironmentRoom.furnishedRoom({
    room, pieces: [counter, { id: "table", model: box, relation: { type: "at", at: { x: 0.75, z: 1.5 } } }],
  }))],
  missing: [cafe(AutoMovieEnvironmentRoom.plannedRoom({
    room, slots: {
      counter: { model: box, relation },
      table: { model: { type: "reference", target: "part-model", id: "absent" },
        relation: { type: "at", at: { x: 2, z: 0 } } },
    },
  }))],
  ground: [
    cafe(AutoMovieEnvironmentRoom.furnishedRoom({ room, pieces: [counter] })),
    { type: "place", id: "ground", content: AutoMovieEnvironmentFeature.terrain({
      width: -1, depth: 4, tolerance: 0.01, relief: { type: "plane" },
      finish: { color: "#aaaaaa", roughness: 0.5 },
    }) },
  ],
  colour: [cafe(AutoMovieEnvironmentRoom.furnishedRoom({
    room, pieces: [{ ...counter, model: { ...box, element: unpainted } }],
  }))],
  count: [cafe(AutoMovieEnvironmentRoom.furnishedRoom({
    room, pieces: [counter], rows: [{
      id: "tables", count: 0, aisle: 0.5,
      pieces: [{ id: "table", model: box, relation: { type: "at", at: { x: 0, z: 0 } } }],
    }],
  }))],
};

for (const [name, entries] of Object.entries(cases))
  test("draws a faulty place beside its findings: " + name, async () => {
    using compiler = new AutoMovieCompiler();
    const declaration: IAutoMovieEnvironmentDeclaration = { type: "environment", id: "set", entries };
    const compiled = compiler.environment.compile(declaration);
    const expected: IEnvironmentCaptureFault[] = [];
    const value = noteFaults(name, compiled, expected);
    assert.ok(value);
    const display = compiler.environment.display(value);
    const pieces = noteFaults(name, display, expected);
    assert.ok(pieces);
    const observed: IEnvironmentCaptureFault[] = [];
    const subject = environmentCaptureSubjects((faults) => observed.push(...faults), { [name]: declaration });
    const drawing = await subject[name]!.create();
    try {
      const drawn = drawing.scene.getObjectByName("set")!.children.map((node) => node.name);
      assert.deepEqual(drawn, pieces.map(({ placement }) => placement));
      assert.deepEqual(drawn, name === "overlap" ? ["set/cafe/counter", "set/cafe/table"] : ["set/cafe/counter"]);
      assert.deepEqual(observed, expected);
      assert.equal(compiled.success, name === "colour");
      const errors = observed.filter(({ finding }) => finding.severity === "error");
      assert.equal(errors.length, name === "colour" ? 0 : 1, JSON.stringify(observed));
      if (name === "colour") assert.ok(observed.some(({ finding }) => /color|colour/i.test(finding.reason)));
      if (name === "count") assert.equal(errors[0]!.finding.path, "$.entries.cafe.content.rows.tables.count");
      if (name === "overlap") {
        const message = errors[0]!.finding.reason;
        for (const word of ["counter", "table", "0.25"]) assert.ok(message.includes(word), message);
      }
    } finally {
      drawing.dispose();
    }
  });
