import type {
  IAutoMovieClip,
  IAutoMovieConstraintViolation,
  IAutoMovieTrack,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendLightMotionsArtifact } from "./appendLightMotionsArtifact";

function intensity(values: number[]): IAutoMovieTrack {
  return {
    channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
    interpolation: "linear",
    times: values.map((_: number, i: number): number => i),
    values,
  };
}

function clip(id: string, tracks: IAutoMovieTrack[]): IAutoMovieClip {
  return { id, name: null, duration: 2, loop: "none", tracks };
}

function check(
  lightMotions: readonly IAutoMovieClip[] | undefined,
  stagedLights: ReadonlyMap<string, unknown> | null = null,
): [string, string][] {
  const violations: IAutoMovieConstraintViolation[] = [];
  appendLightMotionsArtifact(lightMotions, "$m", stagedLights, violations);
  return violations.map(({ path, expected }): [string, string] => [path, expected]);
}

describe("appendLightMotionsArtifact", (): void => {
  test("no light motions and well-formed motions admit nothing", (): void => {
    assert.deepEqual(check(undefined), []);
    assert.deepEqual(check([clip("a", [intensity([0, 1])])], new Map([["key", "spot"]])), []);
  });

  test("one light property animated by two clips is reported at the later track", (): void => {
    assert.deepEqual(check([clip("a", [intensity([0, 1])]), clip("b", [intensity([1, 0])])]), [
      ["$m[1].tracks[0].channel", 'light motion channel "key/intensity" must be unique'],
    ]);
  });

  test("a key outside the property's range is reported at its track and index", (): void => {
    assert.deepEqual(check([clip("a", [intensity([0, -1])])]), [
      ["$m[0].tracks[0].values[1]", "light intensity must be >= 0, but was -1"],
    ]);
  });

  test("a channel the gate refuses is neither range-checked nor counted as addressed", (): void => {
    assert.deepEqual(
      check([
        clip("a", [{ ...intensity([-1, -1]), channel: { kind: "pointer", pointer: "/lights/key/glow", valueType: "scalar" } }]),
      ]).map(([path]) => path),
      ["$m[0].tracks[0].channel.pointer"],
    );
  });
});
