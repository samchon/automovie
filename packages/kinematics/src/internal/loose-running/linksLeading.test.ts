import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { linksLeading } from "./linksLeading";

/** Two bodies of a root, a link with a solid, and two without one. */
function staging(frames: readonly IAutoMovieResolvedFrame[], loose: readonly unknown[] = []): Pick<IAutoMovieResolvedStaging, "bodies" | "statements"> {
  const names: readonly string[] = ["root", "arm", "eye", "jaw"];
  const rig = {
    links: names.map((id) => ({ id })),
    // The rig states its links in another order than from the root outward.
    rig: { links: [...names].reverse().map((id) => ({ id, solids: id === "arm" ? [{}] : [] })), loose },
  };
  return { bodies: [{ rig }, { rig }], statements: [{ frames }] } as unknown as IAutoMovieResolvedStaging;
}

const fixed = (body: number, link: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link, site: -1, transform: TRIAL_ORIGIN });

describe("The links that lead something loose", (): void => {
  test("a link without a solid leads only where a statement names it on that body", (): void => {
    assert.deepEqual(linksLeading(staging([]), 0), [0, 1]);
    assert.deepEqual(linksLeading(staging([fixed(0, 3), fixed(1, 2)]), 0), [0, 1, 3]);
    const turned = { type: "derived", rule: { type: "offset", by: TRIAL_ORIGIN }, of: [fixed(0, 2)], bodies: new Int32Array(0) } as unknown as IAutoMovieResolvedFrame;
    assert.deepEqual(linksLeading(staging([turned]), 0), [0, 1, 2]);
  });

  test("all links lead under a common mass and under a loose part of the body", (): void => {
    const mass = { type: "derived", rule: { type: "mass" }, of: [], bodies: Int32Array.of(1) } as unknown as IAutoMovieResolvedFrame;
    assert.deepEqual(linksLeading(staging([mass]), 0), [0, 1, 2, 3]);
    assert.deepEqual(linksLeading(staging([], [{}]), 0), [0, 1, 2, 3]);
  });
});
