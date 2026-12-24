import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { walkablePatches } from "../internal/test/archetypes/walkablePatches";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { AutoMovieCompiler } from "@automovie/compiler";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieError,
  IAutoMovieAffordance,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironmentRide } from "./AutoMovieArchetypeEnvironmentRide";
import { requireDrawnFaults } from "../executable/cases/internal/requireDrawnFaults";

/** A straight 10 m track along +Z with one stop for the car at 5 m. */
function input(
  changes: Partial<AutoMovieArchetypeEnvironmentRide.ITrack> = {},
): AutoMovieArchetypeEnvironmentRide.ITrack {
  return {
    path: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 10 },
      ],
      join: "straight",
    },
    car: AutoMovieArchetypeEnvironmentRide.coasterCar({ file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 35, column: 10 }, "car"),
    boarding: "boarding",
    rest: 2,
    stops: { platform: 5 },
    rail: { gauge: 1.2, width: 0.1, height: 0.12 },
    platform: { length: 3, width: 1.5, thickness: 0.18 },
    ...changes,
  };
}

/** The ride the public call declares, as the environment compiler places it. */
function declare(changes: Partial<AutoMovieArchetypeEnvironmentRide.ITrack> = {}): IAutoMovieEnvironmentCarrier {
  return AutoMovieArchetypeEnvironmentRide.trackedRide(input(changes));
}

function compile(content: IAutoMovieEnvironmentCarrier): IAutoMovieCompiledEnvironment {
  const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 49, column: 18 },
    id: "park",
    entries: [{ id: "ride", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 51, column: 29 }, content }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function faultsOf(content: IAutoMovieEnvironmentCarrier): readonly IAutoMovieError[] {
  const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 59, column: 18 },
    id: "park",
    entries: [{ id: "ride", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 61, column: 29 }, content }],
  });
  return requireDrawnFaults(result);
}

function carSites(): readonly IAutoMovieAffordance[] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return requireArchetypeFixture(compiler.model.product(
      AutoMovieArchetypeEnvironmentRide.coasterCar({ file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 71, column: 7 }, "car"),
      { type: "affordances" },
    ));
  } finally {
    compiler.close();
  }
}

function threshold(): IAutoMovieVector3 {
  const site = carSites().find(({ id }) => id === "boarding");
  assert.ok(site !== undefined, "the car has a boarding threshold");
  return site.frame.translation;
}

describe("a tracked ride with the coaster car", (): void => {
  test("stands the car at its rest distance along the path", (): void => {
    const place = compile(declare());
    const car = environmentAnchor(place, "ride", "carrier").position;
    assert.ok(nclose(car.z, 2, 1e-6), `${car.z}`);
    assert.ok(nclose(car.x, 0, 1e-6));
  });

  test("anchors the coaster car and each stop, and lays rails that sound as metal", (): void => {
    const content = declare({
      path: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 30 },
        ],
        join: "straight",
      },
      rest: 5,
      stops: { entry: 5, exit: 25 },
    });
    const place = compile(content);
    environmentAnchor(place, "ride", "stops", "entry");
    environmentAnchor(place, "ride", "stops", "exit");
    environmentAnchor(place, "ride", "carrier");
    environmentAnchor(place, "ride", "carrier", "seat");
    const rails = requireArchetypeFixture(environmentCompiler.environment.display(place))
      .find(({ placement }) => placement === "park/ride/track");
    assert.equal(rails?.model.acoustic, "metal");
  });

  test("anchors a stop at the boarding threshold of the car held there", (): void => {
    const place = compile(declare());
    const wanted = threshold();
    const station = environmentAnchor(place, "ride", "stops", "platform").position;
    assert.ok(nclose(station.x, wanted.x, 1e-6), `${station.x} is not ${wanted.x}`);
    assert.ok(nclose(station.y, wanted.y, 1e-6), `${station.y} is not ${wanted.y}`);
    assert.ok(nclose(station.z, 5 + wanted.z, 1e-6), `${station.z} is not ${5 + wanted.z}`);
  });

  test("walks one platform for the stop", (): void => {
    const place = compile(declare());
    const platforms = walkablePatches(place).filter(({ surfaceId }) =>
      surfaceId.includes("platform"),
    );
    assert.equal(platforms.length, 1);
  });

  test("checks the entire return track against the platform, including between its endpoints", () => {
    function returning(x: number) {
      return declare({ path: { join: "straight", points: [
        { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 },
        { x, y: 0, z: 10 }, { x, y: 0, z: 0 },
      ] } });
    }
    compile(returning(8));
    const errors = faultsOf(returning(1));
    assert.equal(errors[0]!.path, "$.entries.ride.content.stops.platform.landing");
    assert.match(errors[0]!.reason, /in the way of/);
  });

  test("reports a car that names no boarding surface", (): void => {
    const errors = faultsOf(declare({ boarding: "absent" }));
    assert.ok(
      errors.some(({ path }) => path === "$.entries.ride.content.stops.platform.site"),
      JSON.stringify(errors),
    );
  });

  test("spaces the two rails by the stated gauge", (): void => {
    const across = (gauge: number): number => {
      const place = compile(declare({ rail: { gauge, width: 0.1, height: 0.12 } }));
      const track = place.placements.find(({ id }) => id === "park/ride/track");
      assert.ok(track?.bounds);
      return track.bounds.max.x - track.bounds.min.x;
    };
    // On a straight +Z path the rails' outer span is the gauge plus one rail
    // width, so two gauges differ in span by their own difference.
    assert.ok(nclose(across(1.6) - across(1.2), 0.4, 1e-9), `${across(1.6)}`);
    assert.ok(across(1.2) > 1.2, "each rail stands on its gauge line");
  });

  test("keeps a train's cars at their distances and stops each at its own station", (): void => {
    const model = input().car;
    const place = compile(
      declare({
        id: "lead",
        rest: 5,
        stops: { front: 8 },
        train: [
          { id: "middle", model, boarding: "boarding", rest: 3 },
          { id: "tail", model, boarding: "boarding", rest: 1, stops: { rear: 2 } },
        ],
      }),
    );
    const at = (id: string): number => environmentAnchor(place, "ride", id).position.z;
    assert.ok(nclose(at("lead") - at("middle"), 2, 1e-6), `${at("lead") - at("middle")}`);
    assert.ok(nclose(at("middle") - at("tail"), 2, 1e-6), `${at("middle") - at("tail")}`);
    const station = (id: string): number =>
      environmentAnchor(place, "ride", "stops", id).position.z;
    assert.ok(nclose(station("front") - station("rear"), 6, 1e-6));
  });

  test("stands the platform off the threshold and gives it the stated size", (): void => {
    const bounds = (platform: AutoMovieArchetypeEnvironmentRide.IPlatform) => {
      const found = compile(declare({ platform })).placements.find(
        ({ id }) => id === "park/ride/stops/platform/landing",
      );
      assert.ok(found?.bounds);
      return found.bounds;
    };
    const size = { length: 3, width: 1.5, thickness: 0.18 };
    const near = bounds(size);
    const far = bounds({ ...size, gap: 0.05 });
    assert.ok(nclose(far.min.x - near.min.x, 0.05, 1e-6), `${far.min.x - near.min.x}`);
    assert.ok(nclose(far.max.z - far.min.z, size.length, 1e-6));
    assert.ok(nclose(far.max.x - far.min.x, size.width, 1e-6));
    assert.ok(nclose(far.max.y - far.min.y, size.thickness, 1e-6));
  });

  test("reports a stop past the end of the path with the path's range", (): void => {
    const errors = faultsOf(declare({ stops: { platform: 5, beyond: 12 } }));
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["$.entries.ride.content.stops.beyond.at"],
    );
    const [error] = errors;
    assert.ok(error !== undefined && "feasible" in error);
    const feasible = error.feasible;
    assert.ok(feasible?.kind === "range", JSON.stringify(feasible));
    assert.ok(nclose(feasible.minimum!, 0, 1e-9), `${feasible.minimum}`);
    assert.equal(feasible.unit, "m");
    // The path's length, summed along its arc.
    assert.ok(nclose(feasible.maximum!, 10, 1e-9), `${feasible.maximum}`);
  });

  test("anchors the carrier, its seat and each stop along a longer track", (): void => {
    const place = compile(
      declare({
        path: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: 0, z: 30 },
          ],
          join: "straight",
        },
        rest: 5,
        stops: { entry: 5, exit: 25 },
      }),
    );
    environmentAnchor(place, "ride", "stops", "entry");
    environmentAnchor(place, "ride", "stops", "exit");
    environmentAnchor(place, "ride", "carrier");
    environmentAnchor(place, "ride", "carrier", "seat");
  });
});

describe("AutoMovieArchetypeEnvironmentRide.coasterCar", (): void => {
  test("stands above its track-height origin with a level threshold on +X and a seat facing +Z", (): void => {
    const car = AutoMovieArchetypeEnvironmentRide.coasterCar({ file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 193, column: 17 });
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    let rest: IAutoMovieModelProducts.IExtent;
    try {
      rest = requireArchetypeFixture(compiler.model.product(car, { type: "restExtent" }));
    } finally {
      compiler.close();
    }
    const sites: readonly IAutoMovieAffordance[] = carSites();
    assert.ok(rest.min.y >= -1e-9, `the body stays above the track: ${rest.min.y}`);
    const site = (id: AutoMovieArchetypeEnvironmentRide.CarAffordance) =>
      sites.find((affordance) => affordance.id === id)!;
    const boarding = site("boarding");
    assert.ok(boarding.frame.translation.x > 0, "the threshold lies on +X");
    assert.ok(
      vclose(
        AutoMovieGeometryQuaternion.rotateVector(boarding.frame.rotation, { x: 0, y: 1, z: 0 }),
        { x: 0, y: 1, z: 0 },
        1e-6,
      ),
      "the threshold is level",
    );
    assert.ok(
      boarding.frame.translation.y > rest.min.y && boarding.frame.translation.y < rest.max.y,
      "the threshold lies on the car",
    );
    const seat = site("seat");
    assert.ok(
      vclose(
        AutoMovieGeometryQuaternion.rotateVector(seat.frame.rotation, { x: 0, y: 0, z: 1 }),
        { x: 0, y: 0, z: 1 },
        1e-6,
      ),
      "the seat faces +Z",
    );
  });

  test("stands its bench on the floor and its wheels on the rails", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const car = AutoMovieArchetypeEnvironmentRide.coasterCar({ file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 246, column: 19 }, "car", { mass: 320, width: 1.3, restraint: true });
      const rest: IAutoMovieModelProducts.IExtent = requireArchetypeFixture(compiler.model.product(car, { type: "restExtent" }));
      assert.ok(nclose(rest.min.y, 0, 1e-3), `the wheels stand on the rails: ${rest.min.y}`);
      assert.ok(nclose(rest.max.x - rest.min.x, 1.3, 1e-6), "the car is as wide as its author states");
      const sites: readonly IAutoMovieAffordance[] = requireArchetypeFixture(compiler.model.product(car, { type: "affordances" }));
      assert.ok(sites.some(({ id }) => id === "restraintBar"), "the rider holds the lap bar");
    } finally {
      compiler.close();
    }
  });

  test("reports wheels too large to turn under the floor", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.product(
        AutoMovieArchetypeEnvironmentRide.coasterCar({ file: "src/environments/AutoMovieArchetypeEnvironmentRide.test.ts", line: 262, column: 9 }, "car", { wheelDiameter: 0.35 }),
        { type: "restExtent" },
      );
      const faults = requireDrawnFaults(result);
      assert.match(JSON.stringify(faults), /The wheels turn under the floor/);
    } finally {
      compiler.close();
    }
  });
});
