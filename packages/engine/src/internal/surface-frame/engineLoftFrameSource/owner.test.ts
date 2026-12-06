import type { IAutoMovieLoftChain, IAutoMovieViewAxis } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { owner } from "./owner";

const FRAME = { origin: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
const axis = (): IAutoMovieViewAxis.IAxis => ({ at: () => FRAME, jet: () => null }) as unknown as IAutoMovieViewAxis.IAxis;
const layer = (source?: IAutoMovieViewAxis.IAxis, station: number = 1): IAutoMovieLoftChain.ILayer =>
  ({
    y: 1,
    frame: FRAME,
    ...(source === undefined ? {} : { frameSource: { axis: source, station, frame: FRAME, jet: null } }),
  }) as unknown as IAutoMovieLoftChain.ILayer;

void test("returns the axis both layers retain", (): void => {
  const shared: IAutoMovieViewAxis.IAxis = axis();
  assert.equal(owner(layer(shared), layer(shared)), shared);
});

void test("returns null at a mixed-source or unsourced span", (): void => {
  assert.equal(owner(layer(axis()), layer(axis())), null);
  assert.equal(owner(layer(axis()), layer()), null);
  assert.equal(owner(layer(), layer()), null);
});

void test("refuses a retained source that differs from its layer", (): void => {
  const shared: IAutoMovieViewAxis.IAxis = axis();
  assert.throws(() => owner(layer(shared), layer(shared, 2)), /Retained frame source at station 1/);
});
