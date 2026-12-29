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
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";
import { afterAll, describe, test } from "vitest";

afterAll(() => environmentCompiler.close());

import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironmentRide } from "./AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetypeCoasterCar } from "../models/vehicles/land/AutoMovieArchetypeCoasterCar";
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
    car: AutoMovieArchetypeCoasterCar.create(undefined, "car"),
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
  const result = compileEnvironment({
    id: "park",
    entries: [{ id: "ride", type: "place", content }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function faultsOf(content: IAutoMovieEnvironmentCarrier): readonly IAutoMovieError[] {
  const result = compileEnvironment({
    id: "park",
    entries: [{ id: "ride", type: "place", content }],
  });
  return requireDrawnFaults(result);
}

function carSites(): readonly IAutoMovieModelPlace[] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return requireArchetypeFixture(compiler.model.product(
      AutoMovieArchetypeCoasterCar.create(undefined, "car"),
      { type: "affordances" },
    ));
  } finally {
    compiler.close();
  }
}

function threshold(): IAutoMovieVector3 {
  const site = carSites().find(({ id }) => id === "boarding");
  assert.ok(site !== undefined && site.width !== undefined, "the car has a boarding threshold");
  return {
    ...site.frame.translation,
    x: site.frame.translation.x + site.width / 2,
  };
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

  test("reports another car that takes the id of the first car's model", (): void => {
    const model = AutoMovieArchetypeCoasterCar.create(undefined, "car", { width: 1.3 });
    const errors = faultsOf(declare({
      id: "lead",
      rest: 5,
      train: [{ id: "tail", model, boarding: "boarding", rest: 1 }],
    }));
    assert.ok(
      errors.some(({ path, reason }) =>
        path === "$.entries[0].content.cars[1].model.id" && reason === "A sibling owns this id."),
      JSON.stringify(errors),
    );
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

  test("segments each rail span by rail.segments and reports a non-positive count", (): void => {
    const pieces = (segments: number): number => {
      const content = declare({ rail: { gauge: 1.2, width: 0.1, height: 0.12, segments } });
      assert.equal(content.sections?.[0]?.segments, segments);
      const place = compile(content);
      const track = requireArchetypeFixture(environmentCompiler.environment.display(place))
        .find(({ placement }) => placement === "park/ride/track");
      assert.ok(track);
      return track.model.parts.length;
    };
    assert.ok(pieces(4) > pieces(1));
    const errors = faultsOf(declare({ rail: { gauge: 1.2, width: 0.1, height: 0.12, segments: 0 } }));
    assert.ok(
      errors.some(({ path }) => path === "$.entries.ride.content.sections.track.segments"),
      JSON.stringify(errors),
    );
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

describe("AutoMovieArchetypeCoasterCar.create", (): void => {
  test("stands above its track-height origin with a level threshold on +X and a seat facing +Z", (): void => {
    const car = AutoMovieArchetypeCoasterCar.create(undefined);
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    let rest: IAutoMovieModelProducts.IExtent;
    try {
      rest = requireArchetypeFixture(compiler.model.product(car, { type: "restExtent" }));
    } finally {
      compiler.close();
    }
    const sites: readonly IAutoMovieModelPlace[] = carSites();
    assert.ok(rest.min.y >= -1e-9, `the body stays above the track: ${rest.min.y}`);
    const site = (id: AutoMovieArchetypeCoasterCar.CarAffordance) =>
      sites.find((affordance) => affordance.id === id)!;
    assert.ok(nclose(site("running").frame.translation.y, 0, 1e-9));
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
      const car = AutoMovieArchetypeCoasterCar.create(undefined, "car", { mass: 320, width: 1.3, restraint: true });
      const rest: IAutoMovieModelProducts.IExtent = requireArchetypeFixture(compiler.model.product(car, { type: "restExtent" }));
      assert.ok(nclose(rest.min.y, 0, 1e-3), `the wheels stand on the rails: ${rest.min.y}`);
      assert.ok(nclose(rest.max.x - rest.min.x, 1.3, 1e-6), "the car is as wide as its author states");
      const sites: readonly IAutoMovieModelPlace[] = requireArchetypeFixture(compiler.model.product(car, { type: "affordances" }));
      assert.ok(sites.some(({ id }) => id === "restraintBar"), "the rider holds the lap bar");
    } finally {
      compiler.close();
    }
  });

  test("reports wheels too large to turn under the floor", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.product(
        AutoMovieArchetypeCoasterCar.create(undefined, "car", { wheelDiameter: 0.35 }),
        { type: "restExtent" },
      );
      const faults = requireDrawnFaults(result);
      assert.match(JSON.stringify(faults), /The wheels turn under the floor/);
    } finally {
      compiler.close();
    }
  });

  test("honours custom colors and build geometry for back, offsets, wheels and lap bar", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const colors = {
        shell: "#112233",
        upholstery: "#445566",
        steel: "#778899",
        wheels: "#223344",
      } as const;
      const custom = AutoMovieArchetypeCoasterCar.create(undefined, "car", {
        mass: 320,
        restraint: true,
        colors,
        build: {
          back: 0.16,
          seatBehind: 0.25,
          boardingAhead: 0.18,
          wheelRoom: { beside: 0.03, above: 0.04 },
          wheelbase: 0.5,
          lap: { beside: 0.05, ahead: 0.34, over: 0.07, turn: 70 },
        },
      });
      const colorOf = (partId: string): string | undefined =>
        custom.parts.find(({ id }) => id === partId)?.color;
      assert.equal(colorOf("floor"), colors.shell);
      assert.equal(colorOf("seat"), colors.upholstery);
      assert.equal(colorOf("axle-front"), colors.steel);
      assert.equal(colorOf("wheel-front-left"), colors.wheels);

      const stock = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCoasterCar.create(undefined, "stock", { mass: 320, restraint: true }),
        ),
      );
      const built = requireArchetypeFixture(compiler.model.compile(custom));
      const reader = requireArchetypeFixture(
        compiler.model.prepare(built, { tables: ["extent"], sites: [] }),
      );
      const span = (parts: readonly string[], along: IAutoMovieVector3) =>
        requireArchetypeFixture(reader.read({ type: "extent", parts, state: {}, along }));
      const backZ = span(["back"], { x: 0, y: 0, z: 1 });
      assert.ok(nclose(backZ.max - backZ.min, 0.16, 1e-6), `back thickness ${backZ.max - backZ.min}`);
      const baseX = span(["base"], { x: 1, y: 0, z: 0 });
      const { width, length, wheelWidth } = built.model.dimensions;
      assert.ok(
        nclose(baseX.max - baseX.min, width! - 2 * (wheelWidth! + 0.03), 1e-6),
        `base width ${baseX.max - baseX.min}`,
      );
      const frontAxle = span(["axle-front"], { x: 0, y: 0, z: 1 });
      const rearAxle = span(["axle-rear"], { x: 0, y: 0, z: 1 });
      const axleGap = (frontAxle.min + frontAxle.max) / 2 - (rearAxle.min + rearAxle.max) / 2;
      assert.ok(nclose(axleGap, 0.5 * length!, 1e-6), `wheelbase ${axleGap}`);

      const siteZ = (pub: typeof built, id: AutoMovieArchetypeCoasterCar.CarAffordance): number =>
        pub.model.affordances.find((site) => site.id === id)!.frame.translation.z;
      assert.ok(nclose(siteZ(stock, "seat") - siteZ(built, "seat"), 0.05, 1e-6));
      assert.ok(nclose(siteZ(built, "boarding") - siteZ(stock, "boarding"), 0.02, 1e-6));
      const restraint = built.model.affordances.find(({ id }) => id === "restraint")!;
      assert.equal(restraint.travel, 70);
      const leftArmX = span(["restraint-left"], { x: 1, y: 0, z: 0 });
      const rightArmX = span(["restraint-right"], { x: 1, y: 0, z: 0 });
      const armSpread = (leftArmX.min + leftArmX.max) / 2 - (rightArmX.min + rightArmX.max) / 2;
      assert.ok(nclose(armSpread, built.model.dimensions.seatWidth! + 2 * 0.05, 1e-6), `lap beside ${armSpread}`);

      const tight = compiler.model.product(
        AutoMovieArchetypeCoasterCar.create(undefined, "tight", {
          build: { wheelRoom: { beside: 0.01, above: 0.08 } },
        }),
        { type: "restExtent" },
      );
      const faults = requireDrawnFaults(tight);
      assert.match(JSON.stringify(faults), /The wheels turn under the floor/);
    } finally {
      compiler.close();
    }
  });
});
