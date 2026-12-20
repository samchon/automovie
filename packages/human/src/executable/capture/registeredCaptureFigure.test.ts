import assert from "node:assert/strict";
import { test } from "vitest";

import { createRegisteredHumanSurvey } from "../../internal/test/people/createRegisteredHumanSurvey";
import { registeredCaptureFigure } from "./registeredCaptureFigure";

test("the registered surface includes the neutral skin and eyes", () => {
  const { parameters, identity } = createRegisteredHumanSurvey();
  const figure = registeredCaptureFigure({ parameters, identity }, false);
  try {
    assert.ok(figure.object.getObjectByName("body"));
    assert.ok(figure.object.getObjectByName("eye.globe"));
    assert.equal(figure.marks.length, 0);
  } finally {
    figure.dispose();
  }
});

test("the registered inspection shares its neutral frame with bind paths and source stations", () => {
  const { parameters, identity } = createRegisteredHumanSurvey();
  const figure = registeredCaptureFigure({ parameters, identity }, true);
  try {
    assert.ok(figure.object.getObjectByName("sections"));
    assert.ok(figure.object.getObjectByName("bind"));
    assert.equal(figure.object.getObjectByName("body"), undefined);
    assert.ok(figure.marks.some((mark) => mark.kind === "bind"));
    assert.ok(figure.marks.some((mark) => mark.kind === "curve/section"));
    for (const mark of figure.marks) {
      assert.equal(mark.anchor, figure.object.name);
      assert.equal(mark.shape.type, "polyline");
      assert.ok(mark.shape.points.length >= 6);
      assert.ok(mark.shape.points.every(Number.isFinite));
    }
  } finally {
    figure.dispose();
  }
});
