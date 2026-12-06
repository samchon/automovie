import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ITrackedLink } from "./ITrackedLink";
import { readTrackedParent } from "./readTrackedParent";

type Link = "chassis" | "sprocket" | "shoe";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function link(bone: Link, parent: Link | null): ITrackedLink<Link> {
  return { bone: { bone, parent, rest: REST, joint: { type: "fixed" } }, rest: REST };
}

const LINKS: ReadonlyMap<Link, ITrackedLink<Link>> = new Map([
  ["chassis", link("chassis", null)],
  ["sprocket", link("sprocket", "chassis")],
]);

describe("readTrackedParent", () => {
  test("reads a link's parent from the links", () => {
    assert.equal(readTrackedParent(LINKS.get("sprocket"), LINKS), LINKS.get("chassis"));
  });

  test("reads none for a root, an absent link or a parent outside the links", () => {
    assert.equal(readTrackedParent(LINKS.get("chassis"), LINKS), undefined);
    assert.equal(readTrackedParent(undefined, LINKS), undefined);
    assert.equal(readTrackedParent(link("shoe", "sprocket"), new Map()), undefined);
  });
});
