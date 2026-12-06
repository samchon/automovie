import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieEnvironmentContext, IAutoMovieEnvironmentInstant } from "@automovie/interface";
import { findEnvironmentInstant } from "./findEnvironmentInstant";

function instant(id: string, time: number): IAutoMovieEnvironmentInstant {
  return {
    id,
    label: id,
    time,
    sun: { x: 0, y: 1, z: 0 },
    directNormalIlluminance: 0,
    diffuseHorizontalIlluminance: 0,
    outdoorAirTemperature: null,
    outdoorRelativeHumidity: null,
  };
}

const CONTEXT: IAutoMovieEnvironmentContext = {
  version: 1,
  id: "site",
  units: "meter",
  north: { x: 0, y: 0, z: -1 },
  ground: { up: { x: 0, y: 1, z: 0 }, elevation: 0 },
  instants: [instant("noon", 0), instant("Noon", 1), instant("noon", 2)],
  occluders: [],
};

describe("findEnvironmentInstant", (): void => {
  test("returns the first exact match, case-sensitively", (): void => {
    assert.equal(findEnvironmentInstant(CONTEXT, "noon"), CONTEXT.instants[0]);
    assert.equal(findEnvironmentInstant(CONTEXT, "Noon"), CONTEXT.instants[1]);
  });

  test("returns null for a missing or whitespace-padded id", (): void => {
    assert.equal(findEnvironmentInstant(CONTEXT, "dusk"), null);
    assert.equal(findEnvironmentInstant(CONTEXT, " noon"), null);
  });
});
