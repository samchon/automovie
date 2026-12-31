import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePanel } from "./AutoMovieArchetypePanel";

test("Panel leaf declares hinge, guide, carrier and push capabilities", () => {
  const leaf = AutoMovieArchetypePanel.leaf();
  assert.equal(leaf.type, "leaf");
  for (const port of ["base", "hinge", "guide", "carrier"] as const) assert.ok(leaf.ports[port], "missing port " + port);
  for (const site of ["push", "pushBack"] as const) assert.ok(leaf.sites?.[site], "missing site " + site);
});

test("Panel pivot, doubleSwing and slide compose framed assemblies with controls", () => {
  const pivot = AutoMovieArchetypePanel.pivot();
  assert.equal(pivot.type, "assembly");
  assert.ok(pivot.ports?.base && pivot.ports.passage);
  assert.ok(pivot.sites?.passage && pivot.sites.push);
  assert.ok(pivot.controls?.hinge);
  assert.ok(pivot.joins.hinge);
  const doubleSwing = AutoMovieArchetypePanel.doubleSwing();
  assert.ok(doubleSwing.controls?.leftSwing && doubleSwing.controls.rightSwing);
  assert.ok(doubleSwing.joins.leftSwing && doubleSwing.joins.rightSwing);
  assert.ok(doubleSwing.sites?.leftPush && doubleSwing.sites.rightPush);
  const slide = AutoMovieArchetypePanel.slide();
  assert.ok(slide.controls?.slide);
  assert.ok(slide.joins.slide);
  assert.ok(slide.sites?.push);
});

test("Panel cutProfile returns the authored rectangle and preserves symbolic or faulty values", () => {
  assert.deepEqual(AutoMovieArchetypePanel.cutProfile(0.9, 2.1, 0.1), { type: "rectangle", width: 0.9, height: 2.1, sill: 0.1 });
  const symbolic = AutoMovieArchetypePanel.cutProfile({ dimension: "width" }, { dimension: "height" });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'));
  const faulty = AutoMovieArchetypePanel.cutProfile(-1, -1, -1);
  assert.ok(JSON.stringify(faulty).includes("-1"));
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypePanel.pivot(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Panel doubleSwing sizes each default leaf to half of openingWidth", () => {
  const assembly = AutoMovieArchetypePanel.doubleSwing({ openingWidth: 1.6 });
  const left = assembly.uses.left?.part;
  const right = assembly.uses.right?.part;
  assert.ok(left && left.type === "leaf");
  assert.ok(right && right.type === "leaf");
  assert.ok(JSON.stringify(left.element.shape).includes('{"operator":"*","left":0.5,"right":1.6}'));
  assert.ok(JSON.stringify(right.element.shape).includes('{"operator":"*","left":0.5,"right":1.6}'));
});
