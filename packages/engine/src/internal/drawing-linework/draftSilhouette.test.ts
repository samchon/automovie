import type { IAutoMovieDrawingFrame, IAutoMovieDrawingLine, IAutoMovieDrawingPoint, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IDrawable } from "./IDrawable";
import { draftSilhouette } from "./draftSilhouette";

const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;
const drawable = (triangles: IAutoMovieDrawingTriangle[]): IDrawable => ({ id: "e", kind: "wall", space: null, triangles });
const above: IAutoMovieDrawingTriangle = { a: { x: 0, y: 0, z: 1 }, b: { x: 1, y: 0, z: 1 }, c: { x: 0, y: 1, z: 1 } };
const ends = (lines: readonly IAutoMovieDrawingLine[]): IAutoMovieDrawingPoint[][] => lines.map((line: IAutoMovieDrawingLine): IAutoMovieDrawingPoint[] => [line.from, line.to]);

void test("drafts an uncut drawable's silhouette in its role", (): void => {
  const lines: IAutoMovieDrawingLine[] = [];
  draftSilhouette(lines, drawable([above]), "hidden", FRAME, false);
  assert.equal(lines.length, 3);
  assert.ok(lines.every((line: IAutoMovieDrawingLine): boolean => line.role === "hidden"));
});

void test("clips a cut drawable to behind the plane, but not an overhead one", (): void => {
  const clipped: IAutoMovieDrawingLine[] = [];
  draftSilhouette(clipped, drawable([above]), "projected", FRAME, true);
  assert.deepEqual(clipped, []);
  const overhead: IAutoMovieDrawingLine[] = [];
  draftSilhouette(overhead, drawable([above]), "overhead", FRAME, true);
  assert.equal(overhead.length, 3);
});

void test("leaves the clip's own boundary in the plane to the cut linework", (): void => {
  const lines: IAutoMovieDrawingLine[] = [];
  const straddling: IAutoMovieDrawingTriangle = { a: { x: 0, y: 0, z: -1 }, b: { x: 2, y: 0, z: 1 }, c: { x: 0, y: 2, z: -1 } };
  draftSilhouette(lines, drawable([straddling]), "projected", FRAME, true);
  assert.deepEqual(
    ends(lines).sort((left: IAutoMovieDrawingPoint[], right: IAutoMovieDrawingPoint[]): number => left[0]!.x - right[0]!.x || left[0]!.y - right[0]!.y || left[1]!.x - right[1]!.x),
    [
      [{ x: 0, y: 0 }, { x: 0, y: 2 }],
      [{ x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 0, y: 2 }, { x: 1, y: 1 }],
    ],
  );
});
