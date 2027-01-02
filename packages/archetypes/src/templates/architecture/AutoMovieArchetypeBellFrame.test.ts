import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBellFrame } from "./AutoMovieArchetypeBellFrame";

test("Open timber bell frame with a hanging bell, clapper and lip composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeBellFrame.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "step", "lip"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["step", "lip"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["bell", "clapper"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Open timber bell frame with a hanging bell, clapper and lip preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeBellFrame.part({ height: { dimension: "height" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"height"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeBellFrame.part({ height: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeBellFrame.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("BellFrame uses half bellDiameter as the bell mouth radius", () => {
  const assembly = AutoMovieArchetypeBellFrame.part({ bellDiameter: 0.6 });
  const bell = assembly.uses.bell?.part;
  assert.ok(bell && bell.type === "assembly");
  const flare = bell.uses.flare?.part;
  assert.ok(flare && flare.type === "leaf");
  assert.ok(JSON.stringify(flare.element.shape).includes('{"operator":"*","left":0.5,"right":0.6}'));
});