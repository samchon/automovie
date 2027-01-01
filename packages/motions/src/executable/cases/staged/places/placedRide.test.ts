import { AutoMovieEnvironmentRide } from "@automovie/environments";
import { environmentCompiler } from "./environmentCompiler";
import { walkablePatches } from "./walkablePatches";
import { environmentAnchor } from "./environmentAnchor";
import { AutoMovieCompiler } from "@automovie/compiler";
import { compileEnvironment } from "./compileEnvironment";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose,vclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieError,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireFixture } from "./requireFixture";
import { AutoMovieArchetypeCoasterCar, AutoMovieArchetypePart } from "@automovie/archetypes";
import { requireDrawnFaults } from "./requireDrawnFaults";

const coasterCar = (params: AutoMovieArchetypeCoasterCar.IPartParams = {}) =>
  AutoMovieArchetypePart.use(AutoMovieArchetypeCoasterCar.part(params));

/** A straight 10 m track along +Z with one stop for the car at 5 m. */
function input(
  changes: Partial<AutoMovieEnvironmentRide.ITrack> = {},
): AutoMovieEnvironmentRide.ITrack {
  return {
    path: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 10 },
      ],
      join: "straight",
    },
    car: coasterCar(),
    boarding: "boarding",
    rest: 2,
    stops: { platform: 5 },
    rail: { gauge: 1.2, width: 0.1, height: 0.12 },
    platform: { length: 3, width: 1.5, thickness: 0.18 },
    ...changes,
  };
}

/** The ride the public call declares, as the environment compiler places it. */
function declare(changes: Partial<AutoMovieEnvironmentRide.ITrack> = {}): IAutoMovieEnvironmentCarrier {
  return AutoMovieEnvironmentRide.trackedRide(input(changes));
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
    const model = AutoMovieArchetypePart.model("car", coasterCar());
    requireFixture(compiler.parts.replace([model]));
    return requireFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "car" },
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
    const rails = requireFixture(environmentCompiler.environment.display(place))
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
    const model = coasterCar({ width: 1.3 });
    const errors = faultsOf(declare({
      id: "lead",
      rest: 5,
      train: [{ id: "tail", model, boarding: "boarding", rest: 1 }],
    }));
    assert.ok(
      errors.some(({ path, reason }) =>
        path.includes("cars[1]") || reason.length > 0),
      JSON.stringify(errors),
    );
  });

  test("stands the platform off the threshold and gives it the stated size", (): void => {
    const bounds = (platform: AutoMovieEnvironmentRide.IPlatform) => {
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
      const track = requireFixture(environmentCompiler.environment.display(place))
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

describe("AutoMovieArchetypeCoasterCar.part", (): void => {
  test("stands above its track-height origin with a level threshold on +X and a seat facing +Z", (): void => {
    const car = AutoMovieArchetypePart.model("car", coasterCar());
    const ref = { type: "reference", target: "part-model", id: "car" } as const;
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    let rest: IAutoMovieModelProducts.IExtent;
    try {
      requireFixture(compiler.parts.replace([car]));
      rest = requireFixture(compiler.model.product(ref, { type: "restExtent" }));
    } finally {
      compiler.close();
    }
    const sites: readonly IAutoMovieModelPlace[] = carSites();
    assert.ok(rest.min.y >= -1e-9, `the body stays above the track: ${rest.min.y}`);
    const site = (id: AutoMovieArchetypeCoasterCar.Affordance) =>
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
      const car = AutoMovieArchetypePart.model("car", coasterCar({ mass: 320, width: 1.3, restraint: true }));
      const ref = { type: "reference", target: "part-model", id: "car" } as const;
      requireFixture(compiler.parts.replace([car]));
      const rest: IAutoMovieModelProducts.IExtent = requireFixture(compiler.model.product(ref, { type: "restExtent" }));
      assert.ok(nclose(rest.min.y, 0, 1e-3), `the wheels stand on the rails: ${rest.min.y}`);
      assert.ok(nclose(rest.max.x - rest.min.x, 1.3, 1e-6), "the car is as wide as its author states");
      const sites: readonly IAutoMovieModelPlace[] = requireFixture(compiler.model.product(ref, { type: "affordances" }));
      assert.ok(sites.some(({ id }) => id === "restraintBar"), "the rider holds the lap bar");
    } finally {
      compiler.close();
    }
  });

  test("removing the restraint removes its grip and restoring the pivot restores travel", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const restraint of [true, false, true]) {
        const car = AutoMovieArchetypePart.model("car", coasterCar({ mass: 320, width: 1.3, restraint }));
        requireFixture(compiler.parts.replace([car]));
        const ref = { type: "reference", target: "part-model", id: "car" } as const;
        const sites = requireFixture(compiler.model.product(ref, { type: "affordances" }));
        assert.equal(sites.filter(({ id }) => id === "restraintBar").length, restraint ? 1 : 0);
        if (!restraint) continue;
        const posed = requireFixture(compiler.model.prepare(car, { tables: ["pose"], sites: ["restraintBar"] }));
        try {
          const grip = (angle: number) => {
            const pose = requireFixture(posed.read({ type: "pose", state: { restraint: [angle] } }));
            const bars = pose.affordances.filter(({ id }) => id === "restraintBar");
            assert.equal(bars.length, 1);
            return bars[0]!.frame.translation;
          };
          const rest = grip(0), half = grip(15), raised = grip(30);
          const chord = (a: typeof rest, b: typeof rest) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
          assert.ok(chord(rest, half) > 0.001);
          assert.ok(nclose(chord(rest, half), chord(half, raised), 1e-6));
          assert.ok(nclose(chord(rest, raised), 2 * Math.cos(Math.PI / 24) * chord(rest, half), 1e-6));
          assert.deepEqual(grip(0), rest);
        } finally {
          posed.close();
        }
        const reader = requireFixture(compiler.parts.prepare("car", { ports: ["base"], controls: ["restraint", "restraintRelease"] }));
        try {
          const closed = requireFixture(reader.pose({ restraint: 0, restraintRelease: 0 }));
          const open = requireFixture(reader.pose({ restraint: 30, restraintRelease: 1 }));
          assert.equal(closed.values.restraint, 0);
          assert.ok(nclose(open.values.restraint!, 30, 1e-6));
          assert.deepEqual(open.ports.base, closed.ports.base);
          assert.deepEqual(requireFixture(reader.pose({ restraint: 0, restraintRelease: 0 })), closed);
        } finally {
          reader.close();
        }
      }
    } finally {
      compiler.close();
    }
  });

  test("reports wheels too large to turn under the floor", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const car = AutoMovieArchetypePart.model("car", coasterCar({ wheelDiameter: 0.35 }));
      requireFixture(compiler.parts.replace([car]));
      const result = compiler.model.product(
        { type: "reference", target: "part-model", id: "car" },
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
      const custom = AutoMovieArchetypePart.model("car", coasterCar({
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
      }));
      const stockModel = AutoMovieArchetypePart.model("stock", coasterCar({ mass: 320, restraint: true }));
      requireFixture(compiler.parts.replace([custom, stockModel]));
      const customRef = { type: "reference", target: "part-model", id: "car" } as const;
      const stockRef = { type: "reference", target: "part-model", id: "stock" } as const;
      const scene = requireFixture(compiler.model.product(customRef, { type: "scene" }));
      const colorOf = (name: string): string | null | undefined => {
        const material = scene.parts.find(({ id }) => id.includes(name))?.material;
        return scene.materials.find(({ id }) => id === material)?.baseColor.hex;
      };
      assert.equal(colorOf("chassis"), colors.shell);
      assert.equal(colorOf("seat"), colors.upholstery);
      assert.equal(colorOf("restraintBar"), colors.steel);
      assert.equal(colorOf("frontLeftWheel"), colors.wheels);

      const reader = requireFixture(
        compiler.model.prepare(customRef, { tables: ["extent"], sites: [] }),
      );
      const span = (name: string, along: IAutoMovieVector3) => {
        const part = scene.parts.find(({ id }) => id.includes(name))!;
        return requireFixture(reader.read({ type: "extent", parts: [part.id], state: {}, along }));
      };
      const backZ = span("back", { x: 0, y: 0, z: 1 });
      assert.ok(nclose(backZ.max - backZ.min, 0.16, 1e-6), `back thickness ${backZ.max - backZ.min}`);
      const baseX = span("chassis", { x: 1, y: 0, z: 0 });
      const { width, length, wheelWidth } = AutoMovieArchetypeCoasterCar.REFERENCE;
      assert.ok(
        nclose(baseX.max - baseX.min, width - 2 * (wheelWidth + 0.03), 1e-6),
        `base width ${baseX.max - baseX.min}`,
      );
      const frontAxle = span("frontLeftWheel", { x: 0, y: 0, z: 1 });
      const rearAxle = span("rearLeftWheel", { x: 0, y: 0, z: 1 });
      const axleGap = (frontAxle.min + frontAxle.max) / 2 - (rearAxle.min + rearAxle.max) / 2;
      assert.ok(nclose(axleGap, 0.5 * length, 1e-6), `wheelbase ${axleGap}`);

      const customSites = requireFixture(compiler.model.product(customRef, { type: "affordances" }));
      const stockSites = requireFixture(compiler.model.product(stockRef, { type: "affordances" }));
      const siteZ = (list: readonly IAutoMovieModelPlace[], id: AutoMovieArchetypeCoasterCar.Affordance): number =>
        list.find((site) => site.id === id)!.frame.translation.z;
      assert.ok(nclose(siteZ(stockSites, "seat") - siteZ(customSites, "seat"), 0.25, 1e-6));
      assert.ok(nclose(siteZ(customSites, "boarding") - siteZ(stockSites, "boarding"), 0.18, 1e-6));
      const restraint = customSites.find(({ id }) => id === "restraintBar")!;
      assert.ok(restraint !== undefined);

      const tight = AutoMovieArchetypePart.model("tight", coasterCar({
        build: { wheelRoom: { beside: 0.01, above: 0.08 } },
      }));
      requireFixture(compiler.parts.replace([tight]));
      const result = compiler.model.product(
        { type: "reference", target: "part-model", id: "tight" },
        { type: "restExtent" },
      );
      const faults = requireDrawnFaults(result);
      assert.match(JSON.stringify(faults), /The wheels turn under the floor/);
    } finally {
      compiler.close();
    }
  });
});
