import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieSectionDrawingSpaces } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sectionDrawingSpaces } from "./sectionDrawingSpaces";

const plane = (x: number, y: number, z: number, offset: number) => ({ normal: { x, y, z }, offset });
const BOX = [plane(1, 0, 0, 1), plane(-1, 0, 0, 0), plane(0, 1, 0, 2), plane(0, -1, 0, 0), plane(0, 0, 1, 3), plane(0, 0, -1, 0)];
const FRAME = { origin: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } } as IAutoMovieDrawingFrame;
const DESIGN = { elements: [], models: [] } as unknown as IAutoMovieDrawingDesignIndex;
const ENVIRONMENT = {
  boundaries: [],
  spaces: [
    { id: "room", kind: "room", cells: [{ id: "c2", planes: BOX }, { id: "c1", planes: BOX }] },
    { id: "hall", kind: "hall", fidelity: "faceted", cells: [], shell: {} },
    { id: "yard", kind: "yard", cells: [{ id: "open", planes: [plane(1, 0, 0, 1)] }] },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("draws each bounded cell's region in space and cell order, and counts what it skips", (): void => {
  const result: IAutoMovieSectionDrawingSpaces.IResult = sectionDrawingSpaces({ environment: ENVIRONMENT, frame: FRAME, design: DESIGN, spaces: null });
  assert.deepEqual(
    result.regions.map(({ space, cell, kind, area, finish }) => ({ space, cell, kind, area, finish })),
    [
      { space: "room", cell: "c1", kind: "room", area: 2, finish: null },
      { space: "room", cell: "c2", kind: "room", area: 2, finish: null },
    ],
  );
  assert.deepEqual(result.faceted, ["hall"]);
  assert.equal(result.shelled, 1);
  assert.equal(result.unbounded, 1);
});

void test("reads only the selected spaces", (): void => {
  const result: IAutoMovieSectionDrawingSpaces.IResult = sectionDrawingSpaces({
    environment: ENVIRONMENT,
    frame: FRAME,
    design: DESIGN,
    spaces: new Set(["yard"]),
  });
  assert.deepEqual(result, { regions: [], faceted: [], shelled: 0, unbounded: 1 });
});
