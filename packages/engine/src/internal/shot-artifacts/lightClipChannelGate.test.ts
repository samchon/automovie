import type {
  IAutoMovieChannel,
  IAutoMovieConstraintViolation,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lightClipChannelGate } from "./lightClipChannelGate";

function check(
  channel: IAutoMovieChannel,
  stagedLights: ReadonlyMap<string, unknown> | null,
): [string, string][] {
  const violations: IAutoMovieConstraintViolation[] = [];
  lightClipChannelGate(stagedLights)(channel, "$c", violations);
  return violations.map(({ path, expected }): [string, string] => [path, expected]);
}

const CONE: IAutoMovieChannel = {
  kind: "pointer",
  pointer: "/lights/key/coneAngle",
  valueType: "scalar",
};

describe("lightClipChannelGate", (): void => {
  test("a staged spot light admits its cone angle", (): void => {
    assert.deepEqual(check(CONE, new Map([["key", "spot"]])), []);
  });

  test("a node channel is refused at its kind", (): void => {
    assert.deepEqual(
      check({ kind: "node", node: "hips", path: "rotation" }, null).map(([path]) => path),
      ["$c.kind"],
    );
  });

  test("an unknown property is refused at the pointer and stops further checks", (): void => {
    assert.deepEqual(
      check({ ...CONE, pointer: "/lights/key/glow", valueType: "vec3" }, new Map()).map(([path]) => path),
      ["$c.pointer"],
    );
  });

  test("a value type other than the property's own is refused", (): void => {
    assert.deepEqual(check({ ...CONE, valueType: "vec3" }, null), [
      ["$c.valueType", 'light clip track "coneAngle" resolves to scalar, but was "vec3"'],
    ]);
  });

  test("without a scene no staged-light check is made", (): void => {
    assert.deepEqual(check(CONE, null), []);
  });

  test("a scene must stage the addressed light, of a kind that carries the property", (): void => {
    assert.deepEqual(check(CONE, new Map([["fill", "spot"]])), [
      ["$c.pointer", 'light clip track must address a staged scene light, but "key" is not one'],
    ]);
    assert.deepEqual(check(CONE, new Map([["key", "point"]])), [
      ["$c.pointer", 'light clip track addresses "coneAngle", which a point light does not carry'],
    ]);
  });
});
