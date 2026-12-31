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

test("Atm side port and contact share the block right face direction under X mirror", () => {
  const assembly = AutoMovieArchetypeAtm.part();
  const cabinet = assembly.uses.cabinet?.part;
  assert.ok(cabinet?.type === "leaf", "cabinet leaf exists");
  const port = cabinet.ports.right;
  assert.ok(port, "right block port exists");
  const portFrame = port.frame as unknown as { readonly out?: readonly number[] };
  assert.deepEqual(portFrame.out, [-1, 0, 0], "right block port faces -X");
  const site = cabinet.sites?.side;
  assert.ok(site, "side site exists");
  const sideSite = site as unknown as {
    readonly frame?: { readonly out?: readonly number[] };
    readonly project?: { readonly align?: { readonly x?: string } };
  };
  assert.deepEqual(sideSite.frame?.out, [-1, 0, 0], "side contact faces the same -X right face");
  assert.equal(sideSite.project?.align?.x, "min", "side contact projects onto the -X bound");
  const mirrored = AutoMovieArchetypePart.use(assembly, { mirror: "x" });
  assert.equal(mirrored.mirror, "x", "mirrored occurrence keeps authored frames and delegates reflection");
});