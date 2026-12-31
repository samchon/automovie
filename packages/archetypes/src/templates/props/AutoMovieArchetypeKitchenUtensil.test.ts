import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeKitchenUtensil } from "./AutoMovieArchetypeKitchenUtensil";

test("declares peeler with optional swivel hinge, grater with holes and spatula with slots", () => {
  const fixed = AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler" });
  assert.equal(fixed.joins.blade?.type, "fixed");
  assert.equal(fixed.controls, undefined);
  assert.ok(fixed.sites?.grip && fixed.sites.bladeEdge);

  const swivel = AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler", swivel: 35 });
  assert.equal(swivel.joins.blade?.type, "hinge");
  assert.ok(swivel.controls?.swivel);

  const grater = AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", columns: 2, rows: 3 });
  const face = grater.uses.grateFace?.part;
  assert.ok(face && typeof face === "object" && "type" in face && face.type === "leaf");
  assert.ok("holes" in face.element.shape && Array.isArray(face.element.shape.holes));
  assert.equal(face.element.shape.holes.length, 6);

  const spatula = AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", slots: 3 });
  const blade = spatula.uses.blade?.part;
  assert.ok(blade && typeof blade === "object" && "type" in blade && blade.type === "leaf");
  assert.ok("holes" in blade.element.shape && Array.isArray(blade.element.shape.holes));
  assert.equal(blade.element.shape.holes.length, 3);
});

test("declares rolling pin with roll band, whisk with loop course and coupled tongs", () => {
  const pin = AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin" });
  assert.equal(pin.joins.roll?.type, "hinge");
  assert.ok(pin.controls?.roll && pin.bands?.barrel);
  assert.ok("at" in pin.bands.barrel && "axis" in pin.bands.barrel);
  assert.deepEqual(pin.bands.barrel.at, { use: "barrel", name: "base" });
  assert.deepEqual(pin.bands.barrel.axis, { joint: "roll" });
  assert.equal(pin.bands.barrel.coaxialGap, 0);
  assert.equal(pin.bands.barrel.coaxialAngle, 0);
  assert.equal(pin.bands.barrel.material, "wood");
  assert.ok(pin.sites?.leftGrip && pin.sites.rightGrip && pin.sites.barrel);

  const whisk = AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", loops: 8 });
  assert.ok(whisk.uses.loops && whisk.sites?.grip && whisk.sites.workingFace);

  const tongs = AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs" });
  assert.equal(tongs.joins.leftArm?.type, "hinge");
  assert.equal(tongs.joins.rightArm?.type, "hinge");
  assert.equal(tongs.rig?.couplings?.length, 1);
  assert.ok(tongs.sites?.grip && tongs.sites.leftTip && tongs.sites.rightTip && tongs.sites.tips);
});

test("enforces gripRoom constraint on grater when requested", () => {
  const grater = AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", handleRise: 0.03, gripRoom: 0.035 });
  assert.ok(grater.draw?.constraints && grater.draw.constraints.length === 1);
  assert.equal(grater.draw.constraints[0]?.reason, "The fingers pass under the top handle.");
});
