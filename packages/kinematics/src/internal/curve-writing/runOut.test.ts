import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { countRootReads } from "../test/trial/countRootReads";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { lineCurve } from "./lineCurve";
import { runOut } from "./runOut";
import { standCurve } from "./standCurve";

test.each([10, 20])("a cut reads the played prefix of %d bodies once each", (count): void => {
  const block = createBlockRig({ id: "box", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "row", end: atMoment("end"),
    bodies: Array.from({ length: count }, (_, index) => placeBody(`box${index}`, block, {}, true)),
    statements: [momentAt("begin", 0), momentAt("cut", 1), momentAt("end", 2)],
  });
  const interval = { start: 0, end: 1 };
  const pieces = timed.staging.bodies.map((_, body) => ({
    body, holder: -1, interval, coordinates: [], still: new Float64Array(0),
    place: lineCurve("place", 0, 1, [0, 0, 0], [body + 1, 0, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  }));
  const all = new Set(pieces.keys());
  const resume = (prefix: readonly IAutoMovieResolvedPieces[]) =>
    runOut(timed, { pieces: prefix, corrections: [], raised: [] }, all, 1, [], []);
  let visits = 0;
  const read = pieces.map((one) => ({ ...one, get body(): number { ++visits; return one.body; } }));
  const result = resume(read);
  assert.deepEqual(result, resume(pieces));
  assert.deepEqual(result.map(({ body }) => body), [...all]);
  assert.equal(visits, pieces.length);
  const duplicate = { ...pieces[0]!, place: pieces[1]!.place };
  assert.deepEqual(resume([pieces[0]!, duplicate, ...pieces.slice(1).reverse()]), result);
});

test.each([true, false])("a cut only prepares roots with a played prefix (prefix %s)", (prefix): void => {
  const block = createBlockRig({ id: "crate", mass: 2, half: { x: 0.2, y: 0.1, z: 0.3 }, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "carry", end: atMoment("end"),
    bodies: [placeBody("free", block), placeBody("fixed", block, {}, true)],
    statements: [momentAt("begin", 0), momentAt("cut", 1), momentAt("end", 2)],
  });
  const interval = { start: 0, end: 1 };
  const pieces: readonly IAutoMovieResolvedPieces[] = prefix ? [0, 1].map((body) => ({
    body, holder: -1, interval, coordinates: [], still: new Float64Array(0),
    place: lineCurve("place", 0, 1, [0, 0, 0], [1, 0, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  })) : [];
  const { value, reads, once } = countRootReads(timed, (input) =>
    runOut(input, { pieces, corrections: [], raised: [] }, new Set([0, 1]), 1, [], []));
  // Only the fixed root brakes. The mass takes the free one over at the cut.
  assert.deepEqual(value.map(({ body }) => body), prefix ? [1] : []);
  assert.ok(once > 0);
  assert.equal(reads, prefix ? once : 0);
});
