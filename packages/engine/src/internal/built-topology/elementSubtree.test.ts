import type { IAutoMovieBuiltElement } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { elementSubtree } from "./elementSubtree";

function element(id: string, parent: string | null): IAutoMovieBuiltElement {
  return { id, parent } as IAutoMovieBuiltElement;
}

const ELEMENTS: IAutoMovieBuiltElement[] = [
  element("frame", null),
  element("leaf", "frame"),
  element("handle", "leaf"),
  element("glass", "leaf"),
  element("car", null),
  element("door", "car"),
];

void test("collects each root and its descendants breadth first", (): void => {
  assert.deepEqual(elementSubtree(ELEMENTS, ["frame"]), ["frame", "leaf", "handle", "glass"]);
  assert.deepEqual(elementSubtree(ELEMENTS, ["car", "leaf"]), ["car", "leaf", "door", "handle", "glass"]);
});

void test("visits a repeated or nested root once", (): void => {
  assert.deepEqual(elementSubtree(ELEMENTS, ["leaf", "leaf", "frame"]), ["leaf", "frame", "handle", "glass"]);
  assert.deepEqual(elementSubtree(ELEMENTS, []), []);
});
