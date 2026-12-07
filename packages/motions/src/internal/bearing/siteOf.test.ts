import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { siteOf } from "./siteOf";


const SEAT: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "chair", site: "seat" };
const IDENTITY = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

test("returns the site a target names through nested offsets", () => {
  assert.equal(siteOf(SEAT), SEAT);
  const nested: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "offset", of: SEAT, transform: IDENTITY },
    transform: IDENTITY,
  };
  assert.equal(siteOf(nested), SEAT);
});

test("returns null for a target that names no site", () => {
  const targets: readonly IAutoMovieMotionFrameTarget[] = [
    { type: "root", entity: "chair" },
    { type: "link", entity: "b", link: "hips" },
    { type: "world", transform: IDENTITY },
    { type: "offset", of: { type: "root" }, transform: IDENTITY },
  ];
  for (const target of targets) assert.equal(siteOf(target), null, target.type);
});
