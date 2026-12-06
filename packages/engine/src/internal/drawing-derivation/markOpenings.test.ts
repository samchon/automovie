import type { IAutoMovieBuiltOpening, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieDrawingGap, IAutoMovieDrawingOpeningMark, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { markOpenings } from "./markOpenings";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } } as IAutoMovieDrawingFrame;
const DESIGN = {
  boundaries: [{ id: "wall", face: { origin: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, outline: [], thickness: 0.2 } }],
  elements: [{ id: "door", model: "leaf" }],
  matrices: [IDENTITY],
  models: [{ id: "leaf", parts: [{}] }],
  partTriangles: (): IAutoMovieDrawingTriangle[] => [{ a: { x: 0, y: 0, z: 0 }, b: { x: 0.9, y: 0, z: 0 }, c: { x: 0, y: 2.1, z: 0 } }],
} as unknown as IAutoMovieDrawingDesignIndex;
const opening = (id: string, fields: object): IAutoMovieBuiltOpening =>
  ({ id, boundary: "wall", kind: "window", fill: null, ...fields }) as unknown as IAutoMovieBuiltOpening;
const ARCHED = {
  outline: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ],
  bulges: [0, 0, 0.5, 0],
};

void test("marks every visible opening in id order and names each missing proof as a gap", (): void => {
  const gaps: IAutoMovieDrawingGap[] = [];
  const marks: IAutoMovieDrawingOpeningMark[] = markOpenings(
    [opening("c", {}), opening("b", { profile: ARCHED }), opening("a", { fill: "door" })],
    FRAME,
    DESIGN,
    gaps,
  );
  assert.deepEqual(
    marks.map((mark: IAutoMovieDrawingOpeningMark): string[] => [mark.opening, mark.basis]),
    [
      ["a", "fill"],
      ["b", "profile"],
      ["c", "none"],
    ],
  );
  assert.deepEqual(
    gaps.map((gap: IAutoMovieDrawingGap): string[] => [gap.subject, gap.status]),
    [
      ["opening-geometry", "not-run"],
      ["opening-profile", "not-run"],
      ["curved-linework", "unsupported"],
      ["opening-void-subtraction", "unsupported"],
    ],
  );
  assert.match(gaps[0]!.reason, /^1 drawn opening\(s\) carry neither/);
});

void test("adds no gap for straight profiled openings beyond the void subtraction", (): void => {
  const gaps: IAutoMovieDrawingGap[] = [];
  markOpenings([opening("a", { profile: { ...ARCHED, bulges: undefined } })], FRAME, DESIGN, gaps);
  assert.deepEqual(
    gaps.map((gap: IAutoMovieDrawingGap): string => gap.subject),
    ["opening-void-subtraction"],
  );
  assert.deepEqual(markOpenings([], FRAME, DESIGN, gaps), []);
});
