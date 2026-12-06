import type { IAutoMovieBuiltEnvironment, IAutoMovieDraftDrawingLines, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieDrawingLine, IAutoMovieDrawingTriangle, IAutoMovieDrawingView } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { draftDrawingLines } from "./draftDrawingLines";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const FRAME = { origin: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;
const flat = (z: number): IAutoMovieDrawingTriangle => ({ a: { x: 0, y: 0, z }, b: { x: 1, y: 0, z }, c: { x: 0, y: 1, z } });
const PARAPET = {
  id: "parapet",
  kind: "parapet",
  spaces: ["deck"],
  elements: [],
  face: {
    origin: { x: 0, y: 0, z: -3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    outline: [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 1 },
    ],
    thickness: 0.2,
  },
};
const ELEMENTS = [
  { id: "lamp", kind: "fixture", space: "hall", model: "m" },
  { id: "imported", kind: "fixture", space: "hall", model: "runtime" },
  { id: "group", kind: "fixture", space: "hall", model: null },
];
const environment = (): IAutoMovieBuiltEnvironment => ({ elements: ELEMENTS, boundaries: [PARAPET] }) as unknown as IAutoMovieBuiltEnvironment;
const design = (z: number): IAutoMovieDrawingDesignIndex =>
  ({
    elements: ELEMENTS,
    matrices: [IDENTITY, IDENTITY, IDENTITY],
    models: [{ id: "m", parts: [{ id: "p" }] }],
    partTriangles: (): IAutoMovieDrawingTriangle[] => [flat(z)],
  }) as unknown as IAutoMovieDrawingDesignIndex;
const view = (fields: Partial<IAutoMovieDrawingView> = {}): IAutoMovieDrawingView => ({ depth: null, overhead: null, ...fields }) as IAutoMovieDrawingView;
const draft = (fields: Partial<IAutoMovieDraftDrawingLines.IProps>): IAutoMovieDraftDrawingLines.IResult =>
  draftDrawingLines({ environment: environment(), view: view(), frame: FRAME, design: design(-1), cut: false, drawn: (): boolean => true, ...fields });
const roles = (lines: readonly IAutoMovieDrawingLine[], owner: string): string[] =>
  lines.filter((line: IAutoMovieDrawingLine): boolean => line.owner === owner).map((line: IAutoMovieDrawingLine): string => line.role);

void test("projects each drawn element and face-only boundary, counting runtime models it cannot draw", (): void => {
  const result: IAutoMovieDraftDrawingLines.IResult = draft({});
  assert.equal(result.unresolvedModels, 1);
  assert.deepEqual(roles(result.lines, "lamp"), ["projected", "projected", "projected"]);
  // The slab seen face-on shows its far outline once.
  assert.equal(roles(result.lines, "parapet").length, 4);
});

void test("draws only what the view's filter selects", (): void => {
  const result: IAutoMovieDraftDrawingLines.IResult = draft({ drawn: (kind: string): boolean => kind !== "parapet" });
  assert.deepEqual(roles(result.lines, "parapet"), []);
  assert.equal(roles(result.lines, "lamp").length, 3);
});

void test("draws a drawable in front of the cut only within the overhead depth", (): void => {
  assert.deepEqual(roles(draft({ cut: true, design: design(1) }).lines, "lamp"), []);
  assert.deepEqual(roles(draft({ cut: true, design: design(1), view: view({ overhead: 5 }) }).lines, "lamp"), ["overhead", "overhead", "overhead"]);
});

void test("draws a drawable beyond the view depth as hidden", (): void => {
  assert.deepEqual(roles(draft({ design: design(-10), view: view({ depth: 1 }) }).lines, "lamp"), ["hidden", "hidden", "hidden"]);
});

void test("orders the lines canonically", (): void => {
  const lines: IAutoMovieDrawingLine[] = draft({}).lines;
  assert.deepEqual(
    lines.map((line: IAutoMovieDrawingLine): string => line.owner),
    [...lines.map((line: IAutoMovieDrawingLine): string => line.owner)].sort(),
  );
});
