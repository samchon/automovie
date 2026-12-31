import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRailCarriage } from "./AutoMovieArchetypeRailCarriage";

const { BUILD } = AutoMovieArchetypeRailCarriage;
const RADIAN = Math.PI / 180;

test("stands a rail car on the rail at its published size", (): void =>
  readPart(AutoMovieArchetypeRailCarriage.part(), (car) => {
    // 126 inches wide, 130 inches high and 75 feet long over the couplers.
    car.spans([-1.6002, 0, -11.43], [1.6002, 3.302, 11.43]);
    assert.ok(Math.abs(car.weigh().mass - 65_000 * 0.45359237) <= 1e-6);
    assert.deepEqual(car.sites(), ["aisle", "doorway", "grabRail", "seat", "threshold"]);
    car.stands("aisle", [0, 1.016, 0], [0, 1, 0]);
    car.stands("threshold", [1.4202, 1.016, 0], [0, 1, 0]);
    car.stands("doorway", [1.6002, 1.016, 0], [0, 1, 0]);
    car.stands("grabRail", [1.1302, 2.1082, 0.8458], [-1, 0, 0]);
  }));

test("opens both leaves of a rail car's doorway and no other", (): void =>
  readPart(AutoMovieArchetypeRailCarriage.part(), (car) => {
    // A leaf is 27 inches wide.
    for (const door of ["rearDoor", "door", "frontDoor", "farDoor0", "farDoor1", "farDoor2"])
      for (const open of [0.3, 0.6858]) {
        car.shifts(`${door}Mark`, { [door]: open }, [0, 0, open]);
        car.shifts(`${door}FollowerMark`, { [door]: open }, [0, 0, -open]);
      }
    car.stands("doorMark", [1.5252, 2.031, 0]);
    car.shifts("frontDoorMark", { door: 0.6858 }, [0, 0, 0]);
    car.refuses({ door: 0.686 }, { door: -0.001 });
  }));

test("turns a rail car's truck with the wheelsets that roll under it", (): void =>
  readPart(AutoMovieArchetypeRailCarriage.part(), (car) => {
    // The axle stands 45 inches before the truck's middle, on wheels of 15 inches.
    const [x, z] = [0.5 * 1.4351, 1.143 + 0.381];
    car.stands("frontTruckFrontAxleMark", [x, 0.381, 7.9248 + z]);
    for (const turn of [-6, 6]) {
      const [sine, cosine] = [Math.sin(turn * RADIAN), Math.cos(turn * RADIAN)];
      car.shifts("frontTruckFrontAxleMark", { frontTruck: turn }, [
        x * (cosine - 1) + z * sine,
        0,
        z * (cosine - 1) - x * sine,
      ]);
    }
    // A quarter turn ahead brings the foremost point to the rail.
    for (const axle of ["rearTruckRearAxle", "rearTruckFrontAxle", "frontTruckRearAxle"])
      car.shifts(`${axle}Mark`, { [axle]: 90 }, [0, -0.381, -0.381]);
    car.shifts("rearTruckRearAxleMark", { frontTruck: 6 }, [0, 0, 0]);
    car.refuses({ frontTruck: 6.1 }, { rearTruck: -6.1 });
  }));

test("sets a rail car's seat anywhere in its band", (): void => {
  for (const seatHeight of [0.4318, 0.4572, 0.4826])
    readPart(AutoMovieArchetypeRailCarriage.part({ seatHeight }), (car) =>
      car.stands("seat", [-0.722, 1.016 + seatHeight, 1.9016], [0, 1, 0]),
    );
});

test("gives standing passengers of a rail car straps and a stop button", (): void =>
  readPart(AutoMovieArchetypeRailCarriage.part({ standingFittings: { straps: 4 } }), (car) => {
    car.stands("overheadRail", [0.4426, 2.916, 0], [0, -1, 0]);
    // Four straps share nine metres, each half a step from the ends.
    [-3.375, -1.125, 1.125, 3.375].forEach((z, index) =>
      car.stands(`strapGrip${index + 1}`, [0.4426, 2.666, z], [0, 1, 0]),
    );
    car.shifts("strapGrip1", { strapPendulum1: 30 }, [0.125, 0.25 * (1 - Math.sqrt(0.75)), 0]);
    car.shifts("strapGrip2", { strapPendulum1: 30 }, [0, 0, 0]);
    // The cap stands 37 mm out of the pole's face toward the aisle.
    car.stands("stopButtonFace", [1.1302 - 0.0174625 - 0.037, 1.9582, 0.8458], [-1, 0, 0]);
    car.shifts("stopButtonFace", { stopButton: 0.004 }, [0.004, 0, 0]);
    car.refuses({ stopButton: 0.0041 }, { strapPendulum1: 30.1 });
  }));

test("builds a rail car on three trucks of three axles with doors in one side", (): void =>
  readPart(
    AutoMovieArchetypeRailCarriage.part({
      build: {
        doorways: { platform: [{ id: "door", station: 0 }], far: [] },
        rows: [{ station: 2, count: 2, side: "platform" }],
        trucks: (["rearTruck", "truck1", "frontTruck"] as const).map((id, index) => ({
          id,
          station: 7 * (index - 1),
          axles: [-1, 0, 1],
        })),
      },
    }),
    (car) => {
      assert.deepEqual(car.sites(), ["aisle", "doorway", "grabRail", "threshold"]);
      car.stands("truck1MiddleAxle1Mark", [0.5 * 1.4351, 0.381, 0.381]);
      car.shifts("truck1MiddleAxle1Mark", { truck1MiddleAxle1: 180 }, [0, 0, -0.762]);
      car.shifts("doorMark", { door: 0.6858 }, [0, 0, 0.6858]);
    },
  ));

test("builds a rail car to the sizes that its author states", (): void =>
  readPart(
    AutoMovieArchetypeRailCarriage.part({
      seatHeight: 0.45,
      build: {
        length: 20, width: 3, height: 3.4, floor: 1, ceiling: 2.2, mass: 30_000, wall: 0.05, threshold: 0.3,
        doorways: { platform: [{ id: "door", station: 1 }], far: [] },
        door: { ...BUILD.door, leaf: 0.65, height: 2 },
        pole: { ...BUILD.pole, inboard: 0.4, beyondDoor: 0.2 },
        seat: { ...BUILD.seat, width: 0.5, depth: 0.4 },
        rows: [{ station: -6, count: 2, side: "far" }],
        trucks: [{ id: "rearTruck", station: -6 }, { id: "frontTruck", station: 6 }],
      },
    }),
    (car) => {
      car.spans([-1.5, 0, -10], [1.5, 3.4, 10]);
      assert.ok(Math.abs(car.weigh().mass - 30_000) <= 1e-6);
      car.stands("aisle", [0, 1, 0], [0, 1, 0]);
      car.stands("threshold", [1.35, 1, 1], [0, 1, 0]);
      car.stands("doorway", [1.5, 1, 1], [0, 1, 0]);
      car.stands("grabRail", [1.1, 2.1, 1.85], [-1, 0, 0]);
      // The seat by an aisle of 0.9 m, in the rearmost row.
      car.stands("seat", [-0.7, 1.45, -5.6], [0, 1, 0]);
      car.shifts("doorMark", { door: 0.65 }, [0, 0, 0.65]);
      car.refuses({ door: 0.651 });
    },
  ));

test("refuses a rail car whose windows begin over its doors", (): void =>
  refusePart(
    AutoMovieArchetypeRailCarriage.part({ build: { window: { ...BUILD.window, sill: 2.1 } } }),
    /positive/,
  ));

test("keeps the named principal doorway and its fittings when the list is reordered", () => {
  const { platform, far } = BUILD.doorways;
  for (const doors of [platform, [...platform].reverse()]) {
    readPart(AutoMovieArchetypeRailCarriage.part({
      principal: "rearDoor",
      build: { doorways: { platform: doors, far } },
      standingFittings: { straps: 1 },
    }), (car) => {
      car.stands("doorway", [1.6002, 1.016, -7.62]);
      car.stands("threshold", [1.4202, 1.016, -7.62]);
      car.stands("grabRail", [1.1302, 2.1082, -6.7742]);
      car.stands("stopButtonFace", [1.0757375, 1.9582, -6.7742]);
    });
  }
});

test("fills rail car windows between unsorted openings without crossing a doorway", () => {
  const { platform, far } = BUILD.doorways;
  const car = AutoMovieArchetypeRailCarriage.part({ build: { doorways: { platform: [...platform].reverse(), far } } });
  const fixture = openPartFixture({ car });
  try {
    const solids = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "car" },
      { type: "solids" },
    ));
    const panes = Object.values(solids).flat().filter((solid) => solid.kind === "box" &&
      Math.abs(solid.halfExtents.x - 0.004) < 1e-9 &&
      Math.abs(solid.halfExtents.y - 0.475) < 1e-9);
    // Two outer spans of 2.7742 m and two inner spans of 6.2484 m on each side.
    assert.equal(panes.length, 2 * (2 + 5 + 5 + 2));
    for (const pane of panes) {
      assert.ok(pane.kind === "box");
      const { z } = pane.transform.position;
      const half = pane.halfExtents.z;
      assert.ok(2 * half + BUILD.window.post <= BUILD.window.pitch + 1e-9);
      for (const { station } of platform)
        assert.ok(Math.abs(z - station) >= half + BUILD.door.leaf - 1e-9);
    }
  } finally {
    fixture.close();
  }
});

test("omits principal sites for a rail car without the named platform door", () =>
  readPart(AutoMovieArchetypeRailCarriage.part({ principal: "door9" }), (car) =>
    assert.deepEqual(car.sites(), ["aisle", "seat"]),
  ));

test("applies a rail car drawing to exactly one gap before it is divided into panes", () => {
  const { platform, far } = BUILD.doorways;
  const car = (inset: number) =>
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeRailCarriage.part({
        build: { doorways: { platform: [...platform].reverse(), far } },
        drawings: {
          "body-platformPane1": { type: "bevel", width: 0.008, height: 0.95, depth: 1.14968, inset },
          "body-farSill0": { type: "bevel", width: 0.04, height: 0.96, depth: 2.7742, inset },
        },
      }),
      { detail: "high" },
    );
  const fixture = openPartFixture({
    plain: AutoMovieArchetypeRailCarriage.part({ build: { doorways: { platform: [...platform].reverse(), far } } }),
    first: car(0.001),
    second: car(0.002),
  });
  try {
    const appearance = (id: "plain" | "first" | "second") =>
      requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts;
    const first = appearance("first");
    const second = appearance("second");
    assert.equal(first.length, appearance("plain").length);
    assert.deepEqual(first.map((p) => p.id), second.map((p) => p.id));
    const changed = first
      .filter((p, index) => !isDeepStrictEqual(p.geometry, second[index]!.geometry))
      .map((p) => {
        assert.ok(p.transform, p.id);
        return p.transform.translation;
      });
    assert.equal(changed.length, 6);
    assert.equal(changed.filter(({ x, z }) => x > 0 && z > -7.62 && z < 0).length, 5);
    assert.equal(changed.filter(({ x, z }) => x < 0 && z < -7.62).length, 1);
    const plain = fixture.weigh("plain");
    const drawn = fixture.weigh("first");
    assert.ok(Math.abs(plain.mass - drawn.mass) < 1e-6);
    plain.centre.forEach((v, i) => assert.ok(Math.abs(v - drawn.centre[i]!) < 1e-9));
    assert.deepEqual(drawn, fixture.weigh("second"));
    assert.deepEqual(fixture.port("first", "doorway"), fixture.port("second", "doorway"));
  } finally {
    fixture.close();
  }
});

test("uses one rail car sill drawing for the whole side without doorways", () => {
  const build = { doorways: { platform: BUILD.doorways.platform, far: [] } };
  const plain = AutoMovieArchetypeRailCarriage.part({ build });
  const drawn = AutoMovieArchetypeRailCarriage.part({
    build,
    drawings: {
      "body-farSill0": { type: "bevel", width: 0.04, height: 0.96, depth: 22.16, inset: 0.005 },
    },
  });
  const fixture = openPartFixture({
    plain: AutoMovieArchetypePart.use(plain, { detail: "high" }),
    drawn: AutoMovieArchetypePart.use(drawn, { detail: "high" }),
  });
  try {
    const shapes = (id: "plain" | "drawn") =>
      requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts
        .filter((p) => p.transform && p.transform.translation.x < -1.5 &&
          Math.abs(p.transform.translation.y - 1.496) < 1e-9);
    const before = shapes("plain");
    const after = shapes("drawn");
    assert.equal(before.length, 1);
    assert.equal(after.length, 1);
    assert.deepEqual(before[0]!.transform, after[0]!.transform);
    assert.notDeepEqual(before[0]!.geometry, after[0]!.geometry);
  } finally {
    fixture.close();
  }
});
