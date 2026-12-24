import assert from "node:assert/strict";
import { test } from "vitest";

import { bare } from "../engineViewSection/bare";
import { length } from "../engineViewSection/length";
import { of } from "../engineViewSection/of";
import { fault } from "./fault";
import { prepare } from "./prepare";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("refuses an unmeasured girth and admits a positive finite one", (): void => {
  const source = prepare(box, shoulders);
  assert.match(fault({ ...source, girth: Infinity })!, /no admitted finite quadrature/);
  assert.match(fault({ ...source, girth: 0 })!, /no admitted finite quadrature/);
  assert.equal(fault({ ...source, girth: 15.8 }), null);
});

test("admits a section measured from its own source and refuses a negative girth", (): void => {
  const asymmetric = bare({ extents: [20, 20, 20, 20] }, [0.55, 0.4, 0.35, 0.25]);
  const girth: number | null = length(asymmetric);
  assert.ok(girth !== null);
  const measured = { ...asymmetric, girth };
  assert.equal(fault(measured), null);
  for (const value of [0, -1, Infinity]) assert.notEqual(fault({ ...measured, girth: value }), null, `girth ${value}`);
});

test("admits the ellipse measured by the full section", (): void => {
  const full = of({ extents: [20, 15, 20, 15] }, [E, E, E, E]);
  assert.ok(full.girth > 0 && full.girth !== Infinity);
  assert.equal(fault(full), null);
});

test("passes source and geometry faults through", (): void => {
  const source = prepare(box, shoulders);
  assert.equal(fault({ box, girth: 1, conics: { quarters: [], failure: "refused" } }), "refused");
  assert.match(fault({ ...source, girth: 15.8, box: { extents: [2.5, 2, 3, 2] } })!, /past a source support/);
});
