import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeKitchenUtensil as KitchenUtensil } from "./AutoMovieArchetypeKitchenUtensil";

test("lays a peeler on its handle and turns a blade that swivels", () => {
  assertObjectPart(KitchenUtensil.part(), { kg: 0.06, tolerance: 1e-4 });
  const swivels = KitchenUtensil.part({ swivel: 40 });
  assertObjectPart(swivels, { kg: 0.06, tolerance: 1e-4 });
  readObjects({ peeler: swivels }, ({ site }) => {
    assertTriple(site("peeler", "bladeEdge").at, [0, 0.011, 0.16 + 0.00032], "edge");
    const turn: number = (40 * Math.PI) / 180;
    assertTriple(
      site("peeler", "bladeEdge", { swivel: 40 }).out,
      [0, -Math.sin(turn), Math.cos(turn)],
      "way of the edge",
    );
  });
});

test("stands a grater on its base under its handle", () =>
  assertObjectPart(KitchenUtensil.part({ kind: "grater" }), {
    kg: 0.3,
    // The teeth of the holes stand 3.6 mm and up to a sheet's thickness out of the face.
    size: [0.11, 0.22 + 0.05 + 0.008, undefined],
    tolerance: 1e-4,
  }));

test("lays a rolling pin on the barrel that rolls between its handles", () => {
  const pin = KitchenUtensil.part({ kind: "rollingPin" });
  assertObjectPart(pin, {
    kg: 0.7,
    size: [0.25 + 2 * 0.11, 0.06, 0.06],
    tolerance: 1e-3,
    bare: ["roll"],
  });
  readObjects({ pin }, ({ site }) => {
    for (const roll of [0, 250]) {
      assertTriple(site("pin", "leftGrip", { roll }).at, [0.18, 0.03, 0], "left");
      assertTriple(site("pin", "rightGrip", { roll }).at, [-0.18, 0.03, 0], "right");
    }
  });
});

test("lays a spatula on its slotted blade", () => {
  const spatula = KitchenUtensil.part({ kind: "spatula" });
  assertObjectPart(spatula, {
    kg: 0.09,
    size: [0.075, 0.012, 0.14 + 0.06 + 0.1],
    tolerance: 1e-4,
  });
  readObjects({ spatula }, ({ site }) =>
    assertTriple(site("spatula", "workingFace").at, [0, 0.0015, 0.25], "blade"),
  );
});

test("lays a whisk on its butt and the belly of its loops", () => {
  for (const loops of [6, 5]) {
    const whisk = KitchenUtensil.part({ kind: "whisk", kg: 0.1, loops });
    assertObjectPart(whisk, { kg: 0.1, tolerance: 2e-4 });
    readObjects({ whisk }, ({ site }) => {
      const { at, out } = site("whisk", "workingFace");
      // From the middle of the butt the axis rises to the ball that the loops lie on.
      const sine: number = (0.0375 + 0.0011 - 0.012) / (0.12 + 0.1225 - 0.012);
      const way: number = 0.28 + 0.0011 - 0.012;
      assertTriple(out, [0, sine, Math.sqrt(1 - sine ** 2)], "axis");
      assertTriple(at, [0, 0.012 + way * out[1], 0.012 + way * out[2]], "tip");
    });
  }
});

test("closes both arms of the tongs until their tips meet", () => {
  const tongs = KitchenUtensil.part({ kind: "tongs" });
  assertObjectPart(tongs, { kg: 0.11, tolerance: 1e-4 });
  readObjects({ tongs }, ({ site }) => {
    assertTriple(site("tongs", "leftTip").at, [0.0376, 0.009, 0.25], "open");
    // The tip's inner side, 28.6 mm outside the hinge, turns until it is 9 mm inside of it.
    const [reach, across]: readonly [number, number] = [Math.hypot(0.25, 0.0286), 0.009];
    const leftArm: number =
      ((Math.atan(0.0286 / 0.25) + Math.asin(across / reach)) * 180) / Math.PI;
    const shut = [0, 0.009, Math.sqrt(reach ** 2 - across ** 2)] as const;
    assertTriple(site("tongs", "leftTip", { leftArm }).at, shut, "left tip shut");
    assertTriple(site("tongs", "rightTip", { leftArm }).at, shut, "right tip shut");
    assert.throws(() => site("tongs", "leftTip", { leftArm: leftArm + 1 }));
  });
});
