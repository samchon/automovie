import type { IAutoMovieContactReceipt, IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalGeometryShape } from "./preparePhysicalGeometryShape";

// A caller's own queries: never native, so no shape is prepared for native contact.
const custom: IAutoMoviePreparePhysicalGeometry.IQueries = {
  contact: (): IAutoMovieContactReceipt | null => null,
  minimumY: (): number => 0,
  project: (): never => {
    throw new Error("unused");
  },
} as unknown as IAutoMoviePreparePhysicalGeometry.IQueries;

describe("preparePhysicalGeometryShape", (): void => {
  test("keeps only the collider for caller-supplied contact queries", (): void => {
    const collider = { shape: { kind: "sphere", radius: 1 } } as unknown as Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
    const prepared = preparePhysicalGeometryShape(custom, collider);
    assert.equal(prepared.collider, collider);
    assert.equal(prepared.native, undefined);
  });
});
