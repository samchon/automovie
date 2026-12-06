import type { IAutoMovieLoftChain, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { actual } from "./actual";

const FRAME = { origin: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
const JET = { value: FRAME, first: FRAME, second: FRAME } as unknown as IAutoMovieViewAxisJet.IJet;
const axis = (jet: IAutoMovieViewAxisJet.IJet | null): IAutoMovieViewAxis.IAxis =>
  ({ at: () => FRAME, jet: () => jet }) as unknown as IAutoMovieViewAxis.IAxis;
const layer = (source?: IAutoMovieViewAxis.IAxis): IAutoMovieLoftChain.ILayer =>
  ({
    y: 1,
    frame: FRAME,
    ...(source === undefined ? {} : { frameSource: { axis: source, station: 1, frame: FRAME, jet: null } }),
  }) as unknown as IAutoMovieLoftChain.ILayer;

void test("reads the common source axis's jet at the station", (): void => {
  const shared: IAutoMovieViewAxis.IAxis = axis(JET);
  assert.equal(actual(layer(shared), layer(shared), 3), JET);
});

void test("returns null at a layer-defined span", (): void => {
  assert.equal(actual(layer(), layer(), 3), null);
});

void test("refuses a retained axis without a jet at the station", (): void => {
  const shared: IAutoMovieViewAxis.IAxis = axis(null);
  assert.throws(() => actual(layer(shared), layer(shared), 3), /Retained axis has no analytic frame jet at station 3 mm/);
});
