import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieDrawingGap, IAutoMovieDrawingRegion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sectionRegions } from "./sectionRegions";

const plane = (x: number, y: number, z: number, offset: number) => ({ normal: { x, y, z }, offset });
const BOX = [plane(1, 0, 0, 1), plane(-1, 0, 0, 0), plane(0, 1, 0, 2), plane(0, -1, 0, 0), plane(0, 0, 1, 3), plane(0, 0, -1, 0)];
const FRAME = { origin: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } } as IAutoMovieDrawingFrame;
const DESIGN = { elements: [], models: [] } as unknown as IAutoMovieDrawingDesignIndex;

void test("returns the sectioned regions and states faceted, shelled and unbounded spaces as gaps", (): void => {
  const environment = {
    boundaries: [],
    spaces: [
      { id: "room", kind: "room", fidelity: "faceted", cells: [{ id: "c", planes: BOX }] },
      { id: "hall", kind: "hall", cells: [], shell: {} },
      { id: "yard", kind: "yard", cells: [{ id: "open", planes: [plane(1, 0, 0, 1)] }] },
    ],
  } as unknown as IAutoMovieBuiltEnvironment;
  const gaps: IAutoMovieDrawingGap[] = [];
  const regions: IAutoMovieDrawingRegion[] = sectionRegions(environment, FRAME, DESIGN, null, gaps);
  assert.deepEqual(
    regions.map((region: IAutoMovieDrawingRegion): string => region.cell),
    ["c"],
  );
  assert.deepEqual(
    gaps.map((gap: IAutoMovieDrawingGap): string[] => [gap.subject, gap.status]),
    [
      ["curved-space-boundary", "unsupported"],
      ["shelled-space-section", "unsupported"],
      ["unbounded-space-cell", "not-run"],
    ],
  );
  assert.match(gaps[0]!.reason, /^1 sectioned space\(s\) \(room\) declare/);
});

void test("adds no gap for plainly bounded cells", (): void => {
  const environment = { boundaries: [], spaces: [{ id: "room", kind: "room", cells: [{ id: "c", planes: BOX }] }] } as unknown as IAutoMovieBuiltEnvironment;
  const gaps: IAutoMovieDrawingGap[] = [];
  sectionRegions(environment, FRAME, DESIGN, null, gaps);
  assert.deepEqual(gaps, []);
});
