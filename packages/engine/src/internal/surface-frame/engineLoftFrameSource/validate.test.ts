import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { validate } from "./validate";

const FRAME = { origin: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
const layer = (fields: object): IAutoMovieLoftChain.ILayer =>
  ({ y: 1, frame: FRAME, ...fields }) as unknown as IAutoMovieLoftChain.ILayer;
const source = (fields: object) => ({ axis: { jet: () => null }, station: 1, frame: FRAME, jet: null, ...fields });

void test("accepts a layer without a source and one matching its retained source", (): void => {
  validate(layer({}));
  validate(layer({ frameSource: source({}) }));
});

void test("refuses a source at another station, of another frame or without an axis jet", (): void => {
  const message = /Retained frame source at station 1 is missing or differs from its layer data/;
  assert.throws(() => validate(layer({ frameSource: source({ station: 2 }) })), message);
  assert.throws(() => validate(layer({ frameSource: source({ frame: { ...FRAME, u: [0, 1, 0] } }) })), message);
  assert.throws(() => validate(layer({ frameSource: source({ axis: {} }) })), message);
});

void test("refuses layer derivatives a jet-less source does not carry", (): void => {
  assert.throws(() => validate(layer({ frameSource: source({}), frameSlopes: FRAME })), /station 1/);
});
