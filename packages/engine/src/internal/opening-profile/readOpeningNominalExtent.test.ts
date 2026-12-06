import type { IAutoMovieBuiltElement, IAutoMovieBuiltOpening, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readOpeningNominalExtent } from "./readOpeningNominalExtent";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const PANEL: IAutoMovieDrawingTriangle = { a: { x: 0, y: 0, z: 0 }, b: { x: 0.9, y: 0, z: 0.1 }, c: { x: 0, y: 2.1, z: 0 } };
const DOOR = { id: "door", model: "leaf" } as IAutoMovieBuiltElement;
const design = (parts: object[]): IAutoMovieDrawingDesignIndex =>
  ({
    elements: [DOOR],
    matrices: [IDENTITY],
    models: [{ id: "leaf", parts }],
    partTriangles: (): IAutoMovieDrawingTriangle[] => [PANEL],
  }) as unknown as IAutoMovieDrawingDesignIndex;
const UNREAD = (): IAutoMovieBuiltElement => assert.fail("the fill is read although a profile answers");

void test("answers from the authored profile without reading the fill", (): void => {
  const opening = {
    profile: {
      outline: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 2 },
        { x: 0, y: 2 },
      ],
    },
  } as IAutoMovieBuiltOpening;
  assert.deepEqual(readOpeningNominalExtent(design([{}]), opening, UNREAD), { basis: "profile", width: 1, height: 2 });
});

void test("measures the fill element's placed triangles", (): void => {
  assert.deepEqual(readOpeningNominalExtent(design([{}]), {} as IAutoMovieBuiltOpening, (): IAutoMovieBuiltElement => DOOR), {
    basis: "fill",
    width: 0.9,
    height: 2.1,
  });
});

void test("returns null without a fill, its model or any triangle", (): void => {
  const opening = {} as IAutoMovieBuiltOpening;
  assert.equal(readOpeningNominalExtent(design([{}]), opening, (): undefined => undefined), null);
  assert.equal(readOpeningNominalExtent(design([{}]), opening, (): IAutoMovieBuiltElement => ({ ...DOOR, model: null })), null);
  assert.equal(readOpeningNominalExtent(design([{}]), opening, (): IAutoMovieBuiltElement => ({ ...DOOR, model: "missing" })), null);
  assert.equal(readOpeningNominalExtent(design([]), opening, (): IAutoMovieBuiltElement => DOOR), null);
});
