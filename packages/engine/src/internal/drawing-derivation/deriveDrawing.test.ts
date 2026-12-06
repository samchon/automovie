import type { IAutoMovieDrawing, IAutoMovieDrawingGap } from "@automovie/interface";

import { canonicalDrawingEnvironment } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingEnvironment";
import { canonicalDrawingView } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingView";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { deriveDrawing } from "./deriveDrawing";

const subjects = (drawing: IAutoMovieDrawing): string[] => drawing.gaps.map((gap: IAutoMovieDrawingGap): string => gap.subject);

void test("derives a plan sheet that cuts the hall at 1.2 m", (): void => {
  const drawing: IAutoMovieDrawing = deriveDrawing({ environment: canonicalDrawingEnvironment(), view: canonicalDrawingView() });
  assert.equal(drawing.protocol, "automovie.drawing.v1");
  assert.equal(drawing.view, "plan-ground");
  assert.equal(drawing.environment, "atelier");
  // The 10 x 6 m hall cell is cut; the roof deck from 3 m up is not.
  assert.deepEqual(
    drawing.regions.map(({ cell, area }) => [cell, area]),
    [["hall-cell", 60]],
  );
  assert.deepEqual(subjects(drawing), [...subjects(drawing)].sort());
});

void test("digests the same inputs identically", (): void => {
  assert.equal(
    deriveDrawing({ environment: canonicalDrawingEnvironment(), view: canonicalDrawingView() }).digest,
    deriveDrawing({ environment: canonicalDrawingEnvironment(), view: canonicalDrawingView() }).digest,
  );
});

void test("names each undeclared filter space once", (): void => {
  const drawing: IAutoMovieDrawing = deriveDrawing({
    environment: canonicalDrawingEnvironment(),
    view: canonicalDrawingView({ spaces: ["ghost", "ghost", "hall"] }),
  });
  const gap: IAutoMovieDrawingGap = drawing.gaps.find((entry: IAutoMovieDrawingGap): boolean => entry.subject === "view-space-filter")!;
  assert.match(gap.reason, /^the view restricts itself to 1 space\(s\) this design does not declare \(ghost\)/);
});

void test("resolves a note and states that its text extent is unmeasured", (): void => {
  const drawing: IAutoMovieDrawing = deriveDrawing({
    environment: canonicalDrawingEnvironment(),
    view: canonicalDrawingView({
      annotations: [{ id: "n", text: "wall", target: { element: "north-wall", part: null, kind: "axis", index: 0, count: null } }],
    }),
  });
  assert.equal(drawing.annotations[0]!.status, "resolved");
  assert.ok(subjects(drawing).includes("note-text-extent"));
});

void test("refuses a view that repeats a dimension id", (): void => {
  const target = { element: "north-wall", part: null, kind: "axis" as const, index: 0, count: null };
  assert.throws(
    () =>
      deriveDrawing({
        environment: canonicalDrawingEnvironment(),
        view: canonicalDrawingView({
          dimensions: [
            { id: "d", from: target, to: target, measure: "world" },
            { id: "d", from: target, to: target, measure: "world" },
          ],
        }),
      }),
    /drawing view "plan-ground" declares dimension "d" more than once, so it cannot be addressed by its id/,
  );
});
