import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILine } from "./ILine";
import { builtSpaceContainmentSlack } from "./builtSpaceContainmentSlack";
import { clipInterval } from "./clipInterval";

// The boundary of z <= 0, walked along +X from the origin.
const LINE: ILine = { a: 0, b: 1, e: 0, x0: 0, z0: 0, dx: 1, dz: 0 };
const half = (a: number, b: number, e: number): ILine => ({ a, b, e, x0: 0, z0: 0, dx: 0, dz: 0 });

test("crossing half-planes cut each end, with the containment slack", () => {
  assert.deepEqual(
    clipInterval(LINE, { lo: -5, hi: 5 }, [half(1, 0, 2), half(-1, 0, 1)]),
    { lo: -1 - builtSpaceContainmentSlack, hi: 2 + builtSpaceContainmentSlack },
  );
});

test("a parallel half-plane keeps the interval or refuses all of it", () => {
  assert.deepEqual(clipInterval(LINE, { lo: -5, hi: 5 }, [half(0, 1, 3)]), { lo: -5, hi: 5 });
  assert.equal(clipInterval(LINE, { lo: -5, hi: 5 }, [half(0, 1, -1)]), null);
});

test("half-planes that leave nothing between them refuse the line", () => {
  assert.equal(clipInterval(LINE, { lo: -5, hi: 5 }, [half(1, 0, -2), half(-1, 0, -2)]), null);
});
