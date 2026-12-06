import type { IAutoMovieBuiltConnector } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IConnectorGeometry } from "./IConnectorGeometry";
import { flights } from "./flights";

const geometry = (y: number): IConnectorGeometry =>
  ({
    connector: {
      route: [
        { x: 0, y, z: 0 },
        { x: 2, y, z: 0 },
      ],
      width: 1,
      clearHeight: 2,
    } as unknown as IAutoMovieBuiltConnector,
    lengths: [0, 2],
  }) as unknown as IConnectorGeometry;
const FLAT = (): number => 0;

void test("rings each raised leg in plan at its greatest width", (): void => {
  assert.deepEqual(flights(geometry(1), FLAT), [
    [
      { x: 0, y: 0, z: -0.5 },
      { x: 2, y: 0, z: -0.5 },
      { x: 2, y: 0, z: 0.5 },
      { x: 0, y: 0, z: 0.5 },
    ],
  ]);
});

void test("leaves a leg on the ground unringed", (): void => {
  assert.deepEqual(flights(geometry(0), FLAT), []);
});
