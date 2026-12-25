import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { holderLink } from "./holderLink";

const fixed = (body: number, link: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link, site: -1, transform: TRIAL_ORIGIN });
const between = (...of: readonly IAutoMovieResolvedFrame[]): IAutoMovieResolvedFrame => ({ type: "derived", of }) as unknown as IAutoMovieResolvedFrame;
const linkOf = (a: IAutoMovieResolvedFrame, b: IAutoMovieResolvedFrame): ReturnType<typeof holderLink> =>
  holderLink({ statements: [{ frames: [a, b] }] } as unknown as IAutoMovieResolvedStaging, 1, 0);

describe("The link that holds a body", (): void => {
  test("it is that of the other frame, in either order and also when the own frame lies between two links", (): void => {
    for (const own of [fixed(1, 3), between(fixed(1, 3), fixed(1, 4))]) {
      assert.deepEqual(linkOf(own, fixed(0, 2)), { body: 0, link: 2 });
      assert.deepEqual(linkOf(fixed(0, 2), own), { body: 0, link: 2 });
    }
  });

  test("a frame between two links of another body has none", (): void => {
    assert.equal(linkOf(between(fixed(0, 1), fixed(0, 2)), fixed(1, 0)), null);
  });
});
