import assert from "node:assert/strict";
import { test } from "vitest";

import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { validate } from "./validate";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const FRAME = { origin: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
const layer = (fields: object): IAutoMovieLoftChain.ILayer =>
  ({ y: 1, frame: FRAME, ...fields }) as unknown as IAutoMovieLoftChain.ILayer;
const source = (fields: object) => ({ axis: { jet: () => null }, station: 1, frame: FRAME, jet: null, ...fields });

void test("accepts a layer without a source and one matching its retained source", (): void => {
  requireGeometryValue(validate(layer({})));
  requireGeometryValue(validate(layer({ frameSource: source({}) })));
});

void test("refuses a source at another station, of another frame or without an axis jet", (): void => {
  const message = /Retained frame source at station 1 is missing or differs from its layer data/;
  assert.match(readGeometryRefusal(validate(layer({ frameSource: source({ station: 2 }) }))), message);
  assert.match(readGeometryRefusal(validate(layer({ frameSource: source({ frame: { ...FRAME, u: [0, 1, 0] } }) }))), message);
  assert.match(readGeometryRefusal(validate(layer({ frameSource: source({ axis: {} }) }))), message);
});

void test("refuses layer derivatives a jet-less source does not carry", (): void => {
  assert.match(readGeometryRefusal(validate(layer({ frameSource: source({}), frameSlopes: FRAME }))), /station 1/);
});

void test("refuses a rewritten frame with an extra coordinate after a matching triple", (): void => {
  const rewritten = { ...FRAME, u: [...FRAME.u, 1] };
  assert.match(
    readGeometryRefusal(validate(layer({ frame: rewritten, frameSource: source({}) }))),
    /differs from its layer data/,
  );
});
