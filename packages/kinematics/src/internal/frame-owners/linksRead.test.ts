import type {
  IAutoMovieFrameWorld,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { linksRead } from "./linksRead";

const fixed = (body: number, link: number): IAutoMovieResolvedFrame =>
  ({ type: "fixed", body, link, site: -1, transform: TRIAL_ORIGIN });

const made = (
  rule: IAutoMovieResolvedFrameDerived["rule"],
  bodies: readonly number[],
  ...of: readonly IAutoMovieResolvedFrame[]
): IAutoMovieResolvedFrame =>
  ({ type: "derived", rule, of, bodies: Int32Array.from(bodies), statements: new Int32Array(), moment: -1 });

const FROM: IAutoMovieFrameWorld = { type: "world" };

test("frames name the links on which they hang, and a body that one is laid onto is read as a whole", (): void => {
  const offset: IAutoMovieResolvedFrame = made({ type: "offset", from: FROM, by: TRIAL_ORIGIN }, [], fixed(0, 4));
  assert.deepEqual([...linksRead([fixed(-1, 0), fixed(0, 3), offset, fixed(2, 0)])], [[0, [3, 4]], [2, [0]]]);
  // Whichever is named first, the surface of a body needs all of its links.
  const laid: IAutoMovieResolvedFrame = made({ type: "projected", from: FROM, onto: ["ground"] }, [2], fixed(0, 3));
  for (const frames of [[laid, fixed(2, 1)], [fixed(2, 1), laid]])
    assert.deepEqual(new Map(linksRead(frames)), new Map<number, readonly number[] | null>([[0, [3]], [2, null]]));
});
