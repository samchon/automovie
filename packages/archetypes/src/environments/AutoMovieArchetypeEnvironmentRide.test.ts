import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentRide,
  IAutoMovieError,
  IAutoMovieTrackedRide,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironmentRide } from "./AutoMovieArchetypeEnvironmentRide";

/** A straight 10 m track along +Z with one stop for the car at 5 m. */
function input(
  changes: Partial<IAutoMovieTrackedRide> = {},
): IAutoMovieTrackedRide {
  return {
    path: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 10 },
      ],
      join: "straight",
    },
    car: AutoMovieArchetypeEnvironmentRide.coasterCar("car"),
    boarding: "boarding",
    rest: 2,
    stops: { platform: 5 },
    ...changes,
  };
}

/** The ride the public call declares, as the environment compiler places it. */
function declare(changes: Partial<IAutoMovieTrackedRide> = {}): IAutoMovieEnvironmentRide {
  return requireArchetypeFixture(
    AutoMovieArchetypeEnvironmentRide.trackedRide(input(changes)),
  );
}

function compile(content: IAutoMovieEnvironmentRide): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "park",
    entries: [{ id: "ride", content }],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function refuse(content: IAutoMovieEnvironmentRide): readonly IAutoMovieError[] {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "park",
    entries: [{ id: "ride", content }],
  });
  assert.ok(!result.success, "the ride refuses");
  return result.errors;
}

function threshold(): IAutoMovieVector3 {
  const site = AutoMovieArchetypeEnvironmentRide.coasterCar(
    "car",
  ).affordances?.find(({ id }) => id === "boarding");
  assert.ok(site !== undefined, "the car has a boarding threshold");
  return site.frame.translation;
}

describe("a tracked ride with the coaster car", (): void => {
  test("stands the car at its rest distance along the path", (): void => {
    const place = compile(declare());
    const car = place.anchors["ride/carrier"]!.translation;
    assert.ok(nclose(car.z, 2), `${car.z}`);
    assert.ok(nclose(car.x, 0));
  });

  test("declares steel rails and compiles the coaster car with its stops, rails and platforms", (): void => {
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
    assert.deepEqual(content.rail.finish, {
      color: "#696f7d",
      metallic: 0.55,
      roughness: 0.52,
      material: "steel",
    });
    const place = compile(content);
    const anchors: string[] = Object.keys(place.anchors);
    for (const id of ["stops/entry", "stops/exit", "carrier", "carrier/seat"])
      assert.ok(anchors.includes(`ride/${id}`), anchors.join(", "));
    const track = place.stage.set.find(
      ({ node }) => node === "park/ride/track",
    )!;
    const rails = place.runtime.models.find(
      ({ id }) => id === track.model,
    )!;
    assert.equal(rails.acoustic, "metal");
    assert.equal(rails.materials[0]!.metallic, 0.55);
    assert.equal(rails.materials[0]!.roughness, 0.52);
  });

  test("anchors a stop at the boarding threshold of the car held there", (): void => {
    const place = compile(declare());
    const wanted = threshold();
    const station = place.anchors["ride/stops/platform"]!.translation;
    assert.ok(nclose(station.x, wanted.x), `${station.x} is not ${wanted.x}`);
    assert.ok(nclose(station.y, wanted.y), `${station.y} is not ${wanted.y}`);
    assert.ok(nclose(station.z, 5 + wanted.z), `${station.z} is not ${5 + wanted.z}`);
  });

  test("walks one platform for the stop", (): void => {
    const place = compile(declare());
    const platforms = place.stage.space!.walkable.filter((id: string): boolean =>
      id.includes("platform"),
    );
    assert.equal(platforms.length, 1);
  });

  test("refuses a car that names no boarding surface", (): void => {
    const errors = refuse(declare({ boarding: "absent" }));
    assert.ok(
      errors.some(({ path }) => path.includes("boarding")),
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
    for (const id of [
      "stops/entry",
      "stops/exit",
      "carrier",
      "carrier/seat",
    ])
      assert.ok(
        place.anchors[`ride/${id}`] !== undefined,
        `ride/${id} in ${Object.keys(place.anchors).join(", ")}`,
      );
  });
});
