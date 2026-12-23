import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { raiseBoom } from "../internal/test/raiseBoom";
import { AutoMovieKinematicsLinkTravel } from "./AutoMovieKinematicsLinkTravel";

describe("How far links move against each other", (): void => {
  const travel = (): AutoMovieKinematicsLinkTravel.ITravel => {
    const { staging, pieces, interval } = raiseBoom(30);
    return acceptStaged(AutoMovieKinematicsLinkTravel.prepare({ movement: { type: "pieces", staging, pieces }, interval, bodies: Int32Array.of(1) }));
  };

  test("a way there and back is counted whole", (): void => {
    const { links, first, vary } = travel();
    const boom: number = (first[1] ?? 0) + 2;
    const out = new Float64Array(3 * links.length);
    vary(Float64Array.of(0), Float64Array.of(6), out);
    assert.ok((out[3 * boom + 1] ?? 0) >= (100 * Math.PI) / 180 - 1e-9);
    // Nothing else moves against its carrier.
    out.forEach((value, index) => { if (index % 3 !== 2 && index !== 3 * boom + 1) assert.equal(value, 0); });
  });

  test("a carrier stands before what it carries", (): void => {
    travel().links.forEach((link, index) => assert.ok(link.parent < index));
  });

  test("the place at a second does not depend on what was asked before", (): void => {
    const { links, place } = travel();
    const [once, again] = [new Float64Array(7 * links.length), new Float64Array(7 * links.length)];
    place(Float64Array.of(3), once);
    place(Float64Array.of(5), again);
    place(Float64Array.of(3), again);
    assert.deepEqual(again, once);
  });
});
