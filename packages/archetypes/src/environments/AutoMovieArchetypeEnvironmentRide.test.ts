import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentRide,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironmentRide } from "./AutoMovieArchetypeEnvironmentRide";

const FINISH = { color: "#808080" } as const;

/** A straight 10 m track along +Z with one station for the car at 5 m. */
function ride(
  car: IAutoMovieModel = AutoMovieArchetypeEnvironmentRide.coasterCar("car"),
  rest: number = 2,
): IAutoMovieEnvironmentRide {
  return {
    type: "ride",
    path: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 10 },
      ],
      join: "straight",
    },
    rail: { gauge: 1, width: 0.1, height: 0.1, segments: 4, finish: FINISH },
    cars: [
      { id: "car", model: { type: "compiled", model: car }, boarding: "boarding", rest },
    ],
    stations: [
      { id: "platform", car: "car", at: 5, length: 2, width: 1.5, thickness: 0.2, finish: FINISH },
    ],
  };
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

function threshold(car: IAutoMovieModel): IAutoMovieVector3 {
  const site = car.affordances?.find(({ id }) => id === "boarding");
  assert.ok(site !== undefined, "the car has a boarding threshold");
  return site.frame.translation;
}

describe("a ride with the coaster car", (): void => {
  test("stands the car at its rest distance along the path", (): void => {
    const place = compile(ride());
    const car = place.anchors["ride/car"]!.translation;
    assert.ok(nclose(car.z, 2), `${car.z}`);
    assert.ok(nclose(car.x, 0));
  });

  test("anchors a station at the boarding threshold of the car held there", (): void => {
    const place = compile(ride());
    const wanted = threshold(AutoMovieArchetypeEnvironmentRide.coasterCar("car"));
    const station = place.anchors["ride/stops/platform"]!.translation;
    assert.ok(nclose(station.x, wanted.x), `${station.x} is not ${wanted.x}`);
    assert.ok(nclose(station.y, wanted.y), `${station.y} is not ${wanted.y}`);
    assert.ok(nclose(station.z, 5 + wanted.z), `${station.z} is not ${5 + wanted.z}`);
  });

  test("walks one platform for the station", (): void => {
    const place = compile(ride());
    const platforms = place.stage.space!.walkable.filter((id: string): boolean =>
      id.includes("platform"),
    );
    assert.equal(platforms.length, 1);
  });

  test("refuses a car that names no boarding surface", (): void => {
    const content: IAutoMovieEnvironmentRide = ride();
    const errors = refuse({
      ...content,
      cars: content.cars.map((car) => ({ ...car, boarding: "absent" })),
    });
    assert.ok(
      errors.some(({ path }) => path.includes("boarding")),
      JSON.stringify(errors),
    );
  });
});
