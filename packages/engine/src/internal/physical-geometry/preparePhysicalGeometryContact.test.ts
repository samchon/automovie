import type { IAutoMovieContactReceipt, IAutoMoviePreparePhysicalGeometry, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { preparePhysicalGeometryContact } from "./preparePhysicalGeometryContact";

const pose = (x: number): IAutoMovieRigidTransform => ({ position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });

describe("preparePhysicalGeometryContact", (): void => {
  test("asks the caller's contact query with each collider at its pose when no native shape exists", (): void => {
    const calls: unknown[][] = [];
    const receipt = { t: 0.5 } as unknown as IAutoMovieContactReceipt;
    const geometry = {
      contact: (...args: unknown[]): IAutoMovieContactReceipt => {
        calls.push(args);
        return receipt;
      },
    } as unknown as IAutoMoviePreparePhysicalGeometry.IQueries;
    const a: IPreparedPhysicalGeometryShape = { collider: { id: "a" } as unknown as IPreparedPhysicalGeometryShape["collider"] };
    const b: IPreparedPhysicalGeometryShape = { collider: { id: "b" } as unknown as IPreparedPhysicalGeometryShape["collider"] };
    const read = preparePhysicalGeometryContact(geometry, a, b);
    assert.equal(read(pose(1), pose(2), 0.5, 0.01), receipt);
    assert.deepEqual(calls, [[{ id: "a", pose: pose(1) }, { id: "b", pose: pose(2) }, 0.5, 0.01]]);
    read(pose(3), pose(4), 0.75);
    assert.deepEqual(calls[1], [{ id: "a", pose: pose(3) }, { id: "b", pose: pose(4) }, 0.75]);
  });
});
