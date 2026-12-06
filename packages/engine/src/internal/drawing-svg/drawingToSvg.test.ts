import type { IAutoMovieDrawing, IAutoMovieDrawingView } from "@automovie/interface";

import { canonicalDrawingStyle } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingStyle";
import { canonicalDrawingView } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingView";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingToSvg } from "./drawingToSvg";

// At 1:50 a metre is 20 mm; a 2 x 1 m extent plus the 10 mm margins is 60 x 40 mm.
const drawing = (fields: Partial<IAutoMovieDrawing> = {}): IAutoMovieDrawing =>
  ({
    protocol: "automovie.drawing.v1",
    view: "plan-ground",
    environment: "atelier",
    projection: "plan",
    discipline: "architectural",
    scale: 50,
    digest: "d",
    extent: { min: { x: 0, y: 0 }, max: { x: 2, y: 1 } },
    regions: [],
    lines: [{ owner: "w", space: null, layer: "wall", role: "hidden", from: { x: 0, y: 0 }, to: { x: 2, y: 1 } }],
    openings: [],
    dimensions: [],
    annotations: [{ id: "n", text: "<a&b>", status: "resolved", at: { x: 1, y: 1 }, reason: null }],
    gaps: [],
    ...fields,
  }) as IAutoMovieDrawing;

void test("sizes the sheet in millimetres and flips page y down", (): void => {
  const lines: string[] = drawingToSvg({ drawing: drawing(), view: canonicalDrawingView() }).split("\n");
  assert.match(lines[0]!, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="60.000mm" height="40.000mm" viewBox="0 0 60.000 40.000" /);
  assert.equal(
    lines[1],
    '  <line class="automovie-line" data-owner="w" data-space="" data-layer="wall" data-role="hidden" x1="10.000" y1="30.000" x2="50.000" y2="10.000" stroke="currentColor" stroke-width="0.130" stroke-dasharray="1.000,1.000" />',
  );
  assert.equal(
    lines[2],
    '  <text class="automovie-annotation" data-id="n" data-status="resolved" x="30.000" y="10.000" font-size="2.500" fill="currentColor">&lt;a&amp;b&gt;</text>',
  );
  assert.equal(lines[3], "</svg>");
});

void test("draws an empty drawing as its margins alone", (): void => {
  const svg: string = drawingToSvg({ drawing: drawing({ extent: null, lines: [], annotations: [] }), view: canonicalDrawingView() });
  assert.match(svg, /width="20.000mm" height="20.000mm"/);
});

void test("refuses another view's pen and a non-positive weight, dash or text height", (): void => {
  const style = canonicalDrawingStyle();
  const pen = (fields: Partial<IAutoMovieDrawingView>): IAutoMovieDrawingView => canonicalDrawingView(fields);
  assert.throws(() => drawingToSvg({ drawing: drawing(), view: pen({ id: "section" }) }), /drawing "plan-ground" cannot be drawn with the pen of view "section"/);
  assert.throws(
    () => drawingToSvg({ drawing: drawing(), view: pen({ style: { ...style, weights: { ...style.weights, cut: 0 } } }) }),
    /drawing view "plan-ground" cut stroke weight must be > 0, but was 0/,
  );
  assert.throws(
    () => drawingToSvg({ drawing: drawing(), view: pen({ style: { ...style, dashes: { ...style.dashes, hidden: [1, -1] } } }) }),
    /drawing view "plan-ground" hidden dash pattern must hold only numbers > 0, but held -1/,
  );
  assert.throws(
    () => drawingToSvg({ drawing: drawing(), view: pen({ style: { ...style, textHeight: 0 } }) }),
    /drawing view "plan-ground" text height must be > 0, but was 0/,
  );
});
