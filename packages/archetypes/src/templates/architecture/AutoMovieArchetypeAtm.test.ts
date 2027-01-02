import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAtm } from "./AutoMovieArchetypeAtm";

test("Cash machine cabinet with screen and service sites composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeAtm.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "front", "side", "face", "screen"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["cardReader", "cash", "receipt", "front", "side", "face"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Cash machine cabinet with screen and service sites preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeAtm.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeAtm.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeAtm.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Atm side port and contact share the cabinet side face direction under X mirror", () => {
  const assembly = AutoMovieArchetypeAtm.part();
  const frame = assembly.uses.frame?.part;
  assert.ok(frame?.type === "frame", "frame exists");
  const port = frame.ports.side;
  assert.ok(port, "side port exists");
  const portFrame = port.frame as unknown as { readonly out?: readonly number[] };
  assert.deepEqual(portFrame.out, [1, 0, 0], "side port faces +X");
  const site = frame.sites?.side;
  assert.ok(site, "side site exists");
  const sideSite = site as unknown as {
    readonly frame?: { readonly out?: readonly number[] };
  };
  assert.deepEqual(sideSite.frame?.out, [1, 0, 0], "side contact faces the same +X side face");
  const mirrored = AutoMovieArchetypePart.use(assembly, { mirror: "x" });
  assert.equal(mirrored.mirror, "x", "mirrored occurrence keeps authored frames and delegates reflection");
});