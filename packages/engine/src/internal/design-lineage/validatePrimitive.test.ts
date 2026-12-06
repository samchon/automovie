import type { IAutoMovieDesignSourceFrame, IAutoMovieObservedPrimitive, IAutoMovieViolationCollector } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { validatePrimitive } from "./validatePrimitive";

const FRAME = { id: "sheet", bounds: { width: 10, height: 5 } } as IAutoMovieDesignSourceFrame;
const run = (primitive: object, owner: IAutoMovieDesignSourceFrame | undefined): string[] => {
  const paths: string[] = [];
  const out = { push: (_kind: string, path: string): void => void paths.push(path) } as unknown as IAutoMovieViolationCollector;
  validatePrimitive(primitive as IAutoMovieObservedPrimitive, owner, "$input.p", out);
  return paths;
};

void test("accepts points inside the frame extent, its rim included", (): void => {
  assert.deepEqual(run({ type: "line", frame: "sheet", points: [{ x: 0, y: 0 }, { x: 10, y: 5 }], text: null }, FRAME), []);
});

void test("refuses each coordinate outside the extent", (): void => {
  assert.deepEqual(
    run({ type: "line", frame: "sheet", points: [{ x: -1, y: 2 }, { x: 3, y: 6 }], text: null }, FRAME),
    ["$input.p.points[0].x", "$input.p.points[1].y"],
  );
});

void test("refuses an unresolved frame and blank literal text", (): void => {
  assert.deepEqual(run({ type: "label", frame: "missing", points: [{ x: 99, y: 99 }], text: "  " }, undefined), [
    "$input.p.frame",
    "$input.p.text",
  ]);
});
