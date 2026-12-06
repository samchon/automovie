import type { IAutoMovieChannel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitChannel } from "./admitChannel";

describe("admitChannel", () => {
  test("admits every node path and pointer value type the pipeline writes", () => {
    for (const path of ["translation", "rotation", "scale", "weights"] as const)
      admitChannel({ kind: "node", node: "arm", path });
    for (const valueType of ["scalar", "vec2", "vec3", "vec4", "quaternion", "weights"] as const)
      admitChannel({ kind: "pointer", pointer: "/materials/0/alpha", valueType });
  });

  test("refuses an unknown node path, pointer value type or channel kind", () => {
    assert.throws(
      () => admitChannel({ kind: "node", node: "arm", path: "skew" } as unknown as IAutoMovieChannel),
      /unknown channel path "skew"/,
    );
    assert.throws(
      () => admitChannel({ kind: "pointer", pointer: "/x", valueType: "mat3" } as unknown as IAutoMovieChannel),
      /unknown channel valueType "mat3"/,
    );
    assert.throws(
      () => admitChannel({ kind: "camera" } as unknown as IAutoMovieChannel),
      /unknown channel kind "camera"/,
    );
  });
});
