import type { IAutoMovieBuiltConnector, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IConnectorGeometry } from "./IConnectorGeometry";
import type { IRouteStop } from "./IRouteStop";
import { connectorSpan } from "./connectorSpan";

const point = (x: number): IAutoMovieVector3 => ({ x, y: 0, z: 0 });
const CONNECTOR = {
  route: [point(0), point(1), point(2), point(3), point(4)],
  width: 1,
  clearHeight: 2,
} as unknown as IAutoMovieBuiltConnector;
const stop = (at: number, where: IAutoMovieVector3): IRouteStop => ({
  connector: CONNECTOR,
  geometry: { lengths: [0, 1, 2, 3, 4] } as unknown as IConnectorGeometry,
  index: 0,
  at,
  point: where,
});
const LOW: IRouteStop = stop(0.25, { x: 1, y: 0, z: 0.5 });
const HIGH: IRouteStop = stop(0.875, { x: 3.5, y: 0, z: 0.5 });

void test("runs from stop to stop through the authored points strictly between", (): void => {
  assert.deepEqual(connectorSpan(LOW, HIGH), {
    points: [LOW.point, point(2), point(3), HIGH.point],
    length: 2.5,
    width: 1,
    clearHeight: 2,
  });
});

void test("reverses the authored points when travel runs against the route", (): void => {
  assert.deepEqual(connectorSpan(HIGH, LOW), {
    points: [HIGH.point, point(3), point(2), LOW.point],
    length: 2.5,
    width: 1,
    clearHeight: 2,
  });
});
