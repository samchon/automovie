import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fault } from "./fault";
import { prepare } from "./prepare";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("refuses an unmeasured girth and admits a positive finite one", (): void => {
  const source = prepare(box, shoulders);
  assert.match(fault({ ...source, girth: Infinity })!, /no admitted finite quadrature/);
  assert.match(fault({ ...source, girth: 0 })!, /no admitted finite quadrature/);
  assert.equal(fault({ ...source, girth: 15.8 }), null);
});

test("passes source and geometry faults through", (): void => {
  const source = prepare(box, shoulders);
  assert.equal(fault({ box, girth: 1, conics: { quarters: [], failure: "refused" } }), "refused");
  assert.match(fault({ ...source, girth: 15.8, box: { extents: [2.5, 2, 3, 2] } })!, /past a source support/);
});
