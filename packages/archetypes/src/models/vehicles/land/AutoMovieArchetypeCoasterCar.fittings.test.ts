import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoasterCar } from "./AutoMovieArchetypeCoasterCar";

const seat = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.5, height: 0.36, depth: 0.4 },
    material: "foamRubber", weight: { type: "drawing" },
  },
  ports: { mount: { accepts: "base", frame: { xyz: [0, -0.18, 0], xyzw: [0, 0, 0, 1] } } },
  sites: {
    seat: {
      frame: { xyz: [0, 0.18, 0.2], xyzw: [0, 0, 0, 1] },
      surface: { type: "rectangle", width: 0.5, depth: 0.4 }, material: "foamRubber",
    },
  },
});

const restraintPart = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.6, height: 0.04, depth: 0.04 },
    material: "steel", weight: { type: "drawing" },
  },
  ports: {
    pivot: {
      accepts: "base",
      frame: { xyz: [0, -0.4, 0.3], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] },
    },
  },
  sites: {
    grip: {
      frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
      surface: { type: "span", radius: 0.02, length: 0.6 }, material: "steel",
    },
  },
});

test("coaster fittings carry the replacement grip through the latch and leave the seat still", () => {
  const options = {
    // The supplied pad replaces even a stock seat too wide for the car.
    seat, restraintPart, seatWidth: 1.8, seatAside: 0.06, floorHeight: 0.4, seatDepth: 0.4, length: 2,
    build: { wheelbase: 0.7, lap: { ...AutoMovieArchetypeCoasterCar.CAR_BUILD.lap, ahead: 0.3 } },
  };
  const fitted = AutoMovieArchetypeCoasterCar.part({ ...options, restraint: true });
  const bare = AutoMovieArchetypeCoasterCar.part({ ...options, restraint: false });
  const { bands } = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({ id: "ride", root: AutoMovieArchetypePart.use(fitted) }));
  assert.deepEqual(Object.keys(bands).sort(), ["frontLeftRail", "frontRightRail", "rearLeftRail", "rearRightRail"]);
  for (const [name, band] of Object.entries(bands))
    assertNear(band.restFrame.translation.z, name.startsWith("front") ? 0.7 : -0.7, name);
  readObjects({ fitted, bare }, ({ site, sites }) => {
    const pad = site("bare", "seat");
    assertTriple(pad.at, [-0.06, 0.76, 0], "replacement cushion");
    assert.deepEqual(sites("bare").slice().sort(), ["boarding", "running", "seat"]);
    assert.deepEqual(site("bare", "boarding"), site("fitted", "boarding"));
    for (const restraint of [0, 30, 60]) {
      const state = { restraint, restraintRelease: 1 };
      const angle = restraint * Math.PI / 180;
      assert.deepEqual(site("fitted", "seat", state), pad);
      assertTriple(site("fitted", "restraintBar", state).at, [
        -0.06, 0.42 + 0.4 * Math.cos(angle) + 0.3 * Math.sin(angle),
        0.3 + 0.4 * Math.sin(angle) - 0.3 * Math.cos(angle),
      ], "replacement grip");
    }
  });
  readPart(bare, (car) => car.omits("restraint", "restraintRelease"));
  readPart(fitted, (car) => car.refuses({ restraint: 61, restraintRelease: 1 }));
  const move = (restraintRelease: number) => [
    { restraint: 0, restraintRelease: 0 }, { restraint: 0, restraintRelease }, { restraint: 30, restraintRelease },
  ];
  assertPartPlay(fitted, move(0.49), "restraintLatch");
  assertPartPlay(fitted, move(0.5));
});

test("the stock restraint fits the supplied cushion at rest and through its lift", () => {
  const car = AutoMovieArchetypeCoasterCar.part({
    seat, seatWidth: 0.5, seatHeight: 0.36, seatDepth: 0.4, seatAside: 0.06,
    restraint: true, floorHeight: 0.4, lapHeight: 0.16, colors: { steel: "#bb9900" },
  });
  readObjects({ car }, ({ site, compiler }) => {
    const scene = requireArchetypeFixture(compiler.parts.appearance("car"));
    for (const restraint of [0, 30, 60]) {
      const state = { restraint, restraintRelease: 1 };
      const angle = restraint * Math.PI / 180;
      assertTriple(site("car", "seat", state).at, [-0.06, 0.76, 0], "cushion");
      assertTriple(site("car", "restraintBar", state).at, [
        -0.06, 0.42 + 0.5 * Math.cos(angle) + 0.37 * Math.sin(angle),
        0.32 + 0.5 * Math.sin(angle) - 0.37 * Math.cos(angle),
      ], "bar above the replacement seat");
    }
    const paint = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
    const { occurrences } = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({ id: "car", root: AutoMovieArchetypePart.use(car) }));
    const arms = occurrences.map(({ partIds }) => scene.parts.filter((p) => partIds.includes(p.id)))
      .filter((pieces) => pieces.length > 0 && pieces.every((p) => paint.get(p.material ?? "") === "#bb9900") &&
        AutoMovieGeometryModel.restExtent(pieces).max.y > 0.4);
    assert.equal(arms.length, 2);
    const { min, max } = AutoMovieGeometryModel.restExtent(arms.flat());
    assertNear(min.x, -0.36, "right arm");
    assertNear(max.x, 0.24, "left arm");
  });
});

test("coaster fittings keep four replacement wheels under the floor with the car's stated mass", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const wheel = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: 0.12, height: 0.06 },
      material: "nylon", color: "#ad3262", weight: { type: "allocated", share: 0.5 },
    },
    ports: { bearing: { accepts: "base", frame }, rim: { accepts: "both", frame } },
  });
  const wheelSizes = { wheelDiameter: 0.24, wheelWidth: 0.06 };
  const supplied = AutoMovieArchetypePart.use(wheel, { slot: { names: { ports: { hub: "bearing", tread: "rim" } } } });
  const car = AutoMovieArchetypeCoasterCar.part({
    wheel: supplied, ...wheelSizes, floorHeight: 0.4, width: 1.2,
    mass: 185, restraint: true, build: { lap: { ...AutoMovieArchetypeCoasterCar.CAR_BUILD.lap, turn: 48 } },
  });
  const { bands } = requireArchetypeFixture(
    AutoMovieGeometryModel.assemblePart({ id: "replacement", root: AutoMovieArchetypePart.use(car) }),
  );
  assert.equal(Object.keys(bands).length, 4);
  for (const band of Object.values(bands)) {
    assertNear(band.radius, 0.12, "tread radius");
    assertNear(band.restFrame.translation.y, 0.12, "height above the rail");
    assertNear(band.interval[0], -0.024, "inside shoulder");
    assertNear(band.interval[1], 0.024, "outside shoulder");
  }
  refusePart(AutoMovieArchetypeCoasterCar.part({
    ...wheelSizes, mass: 185, wheel: AutoMovieArchetypePart.use(wheel, {
      slot: { names: { ports: { hub: "bearing", tread: "missingRim" } } },
    }),
  }), /tread|missingRim/);
  refusePart(AutoMovieArchetypeCoasterCar.part({
    ...wheelSizes, mass: 185,
    wheel: { ...supplied, slot: { ...supplied.slot, demand: { ports: { brake: {} } } } },
  }), /brake/);
  readObjects({ car }, ({ compiler, weigh }) => {
    assertNear(weigh("car").mass, 185, "loaded car");
    const scene = requireArchetypeFixture(compiler.parts.appearance("car"));
    const colors = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
    const wheels = scene.parts.filter((p) => colors.get(p.material ?? "") === "#ad3262");
    assert.equal(wheels.length, 4);
    for (const wheel of wheels) {
      const { min, max } = AutoMovieGeometryModel.restExtent([wheel]);
      assertNear(min.y, 0, wheel.id);
      assertNear(max.y, 0.24, wheel.id);
      assertNear(max.x - min.x, 0.06, wheel.id);
      assertNear(Math.abs((max.x + min.x) / 2), 0.57, wheel.id);
    }
  });
  readPart(car, (ride) => ride.refuses({ restraint: 48.01, restraintRelease: 1 }));
  assertPartPlay(car, [
    { restraint: 0, restraintRelease: 0 },
    { restraint: 0, restraintRelease: 1 },
    { restraint: 48, restraintRelease: 1 },
  ]);
});
