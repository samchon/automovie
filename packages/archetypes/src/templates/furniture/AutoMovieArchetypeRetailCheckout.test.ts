import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";

test("presses the trigger of a barcode scanner back toward its grip", (): void => {
  const scannerPart = AutoMovieArchetypeRetailCheckout.part({ kind: "barcodeScanner" });
  assert.notEqual(scannerPart.base, "drawn");
  assert.ok(!("drawn" in scannerPart.uses));
  readPart(scannerPart, (scanner) => {
    assert.ok(Math.abs(scanner.weigh().mass - 0.16) <= 1e-9);
    assert.deepEqual(scanner.sites(), ["grip", "mount", "scanWindow", "triggerPush"]);
    scanner.stands("mount", [0, 0, -0.02], [0, -1, 0]);
    const length: number = Math.hypot(0.11, 0.02);
    const [up, ahead] = [0.11 / length, 0.02 / length];
    scanner.stands("grip", [0, 0.07, -0.01], [0, ahead, -up]);
    assertTriple(scanner.port("grip").along, [0, up, ahead], "the grip runs up the handle");
    scanner.stands("scanWindow", [0, 0.15, 0.052], [0, 0, 1]);
    scanner.stands(
      "triggerPush",
      [0, 0.125 - 0.021 * ahead - 0.015, 0.021 * up + 0.006],
      [0, 0, 1],
    );
    scanner.shifts("triggerPush", { trigger: 0.004 }, [0, 0, -0.004]);
    scanner.shifts("scanWindow", { trigger: 0.004 }, [0, 0, 0]);
    scanner.refuses({ trigger: 0.0041 }, { trigger: -0.0001 });
  });
});

test("sets a barcode scanner grip and trigger from the stated handle and mass", () => {
  for (const [handleLean, front, up] of [[0.05, 5 / 13, 12 / 13], [0.09, 3 / 5, 4 / 5]] as const)
    readPart(AutoMovieArchetypeRetailCheckout.part({
      kind: "barcodeScanner", mass: 0.23, handleLength: 0.12, handleLean,
      handleDepth: 0.052, triggerTravel: 0.007,
    }), (scanner) => {
      assert.ok(Math.abs(scanner.weigh().mass - 0.23) < 1e-9);
      scanner.stands("grip", [0, 0.075, -handleLean / 2], [0, front, -up]);
      scanner.stands("triggerPush", [0, 0.12 - 0.026 * front, 0.006 + 0.026 * up], [0, 0, 1]);
      for (const trigger of [0.0035, 0.007]) {
        scanner.shifts("triggerPush", { trigger }, [0, 0, -trigger]);
        scanner.shifts("grip", { trigger }, [0, 0, 0]);
      }
      scanner.refuses({ trigger: 0.0071 });
    });
});

test("lays the belt, the glass and the packing area along a checkout counter", (): void => {
  const part = AutoMovieArchetypeRetailCheckout.part();
  const fixture = openPartFixture({ counter: part });
  try {
    const extent = fixture.extent("counter");
    assertTriple([extent.min.x, extent.min.y, extent.min.z], [-1.2, 0, -0.45], "least corner", 1e-3);
    assertTriple([extent.max.x, extent.max.y, extent.max.z], [1.425, 0.95, 0.7], "greatest corner", 1e-3);
  } finally {
    fixture.close();
  }
  readPart(part, (counter) => {
    assert.ok(Math.abs(counter.weigh().mass - 85) <= 1e-9);
    assert.deepEqual(
      counter.sites().filter((site) => !site.startsWith("slat")),
      ["baggingHook", "belt", "customerEdge", "scannerTop"],
    );
    counter.stands("belt", [-0.4, 0.95, 0], [0, 1, 0]);
    counter.stands("scannerTop", [0.325, 0.95, 0], [0, 1, 0]);
    counter.stands("customerEdge", [0, 0.907, 0.575], [0, 1, 0]);
    counter.stands("baggingHook", [1.28, 0.847, 0], [0, 1, 0]);
  });
});

test("runs goods along the belt of a checkout counter", (): void =>
  readPart(AutoMovieArchetypeRetailCheckout.part({ slats: 11 }), (counter) => {
    counter.stands("slat0", [-0.9, 0.95, 0], [0, 1, 0]);
    counter.stands("slat10", [0.1, 0.95, 0]);
    counter.shifts("slat0", { run: 1 }, [1, 0, 0]);
    counter.shifts("belt", { run: 1 }, [0, 0, 0]);
    counter.refuses({ run: 1.11 }, { run: -0.01 });
  }));

test("refuses fractional, empty and unrepresentable counts of straight belt patches", () => {
  for (const slats of [2.5, 0, -1, 0x100000000])
    refusePart(AutoMovieArchetypeRetailCheckout.part({ slats }), /slats/);
});

test("refuses a checkout counter without a length of belt", (): void =>
  refusePart(AutoMovieArchetypeRetailCheckout.part({ beltLength: 0 }), /positive/));

test("moves each default contact with its rib through the return and closing seam", () => {
  const fixture = openPartFixture({ counter: AutoMovieArchetypeRetailCheckout.part() });
  try {
    const lap = 2 * 1.09 + Math.PI * 0.01;
    const count = 23;
    const pitch = lap / count;
    const slat = (i: number, run: number) => fixture.port("counter", `slat${i}`, { run });
    const ids = fixture.sites("counter").filter((id) => id.startsWith("slat"));
    assert.equal(ids.length, count);
    assert.deepEqual(new Set(ids), new Set(Array.from({ length: count }, (_, i) => `slat${i}`)));
    const belt = fixture.port("counter", "belt");
    const tail = -0.4 - 1.09 / 2;
    const head = -0.4 + 1.09 / 2;
    for (const run of [0, pitch / 2, 0.1, 1.09 / 2, lap / 2, lap]) {
      const patch = slat(0, run);
      const returning = run === lap / 2;
      const x = returning ? head : tail + (run === lap ? 0 : run);
      assertTriple(patch.at, [x, returning ? 0.94 : 0.95, 0], "running belt");
      assertTriple(patch.out, [0, returning ? -1 : 1, 0], "outward face");
      assert.deepEqual(fixture.port("counter", "belt", { run }), belt);
    }
    for (let i = 0; i < count; i++) {
      const next = slat((i + 1) % count, 0);
      const moved = slat(i, pitch);
      assertTriple(moved.at, next.at, `slat${i} position`);
      assertTriple(moved.out, next.out, `slat${i} normal`);
    }
  } finally {
    fixture.close();
  }
});

test("carries belt grip ribs around the closed oval course as run advances", (): void => {
  const fixture: IPartFixture = openPartFixture({ counter: AutoMovieArchetypeRetailCheckout.part() });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "counter" },
        { type: "scene" },
      ),
    );
    const ribs = scene.parts.filter((p) => p.id.includes("beltCourse:rib["));
    assert.ok(ribs.length >= 20, `expected >= 20 oval belt ribs, got ${ribs.length}`);
  } finally {
    fixture.close();
  }
});

test("sizes three load surfaces from the installed belt while keeping the glass fixed", () => {
  const counter = AutoMovieArchetypeRetailCheckout.part({ slats: 3, beltLength: { dimension: "carry" } });
  for (const [carry, width, centres] of [
    [0.9, 0.3, [-0.6, -0.3, 0]],
    [1.05, 0.35, [-0.725, -0.375, -0.025]],
  ] as const) {
    const fitted = AutoMovieArchetypePart.use(counter, {
      draw: { family: "checkout", units: { carry: "m" }, fixed: { carry } },
    });
    const fixture = openPartFixture({ fitted });
    try {
      const { model } = requireArchetypeFixture(
        fixture.compiler.model.compile({ target: "part-model", id: "fitted" }),
      );
      for (const [index, x] of centres.entries()) {
        const id = `slat${index}`;
        const patch = model.affordances.find((site) => site.id === id);
        assert.ok(patch?.surface?.type === "patch" && patch.width !== undefined);
        assert.ok(Math.abs(patch.width - width) < 1e-9, id);
        const edges = patch.surface.outline.map((corner) => corner.x);
        assert.ok(Math.abs(Math.min(...edges) + width / 2) < 1e-9, id);
        assert.ok(Math.abs(Math.max(...edges) - width / 2) < 1e-9, id);
        for (const run of [0, carry / 2, carry])
          assertTriple(fixture.port("fitted", id, { run }).at, [x + run, 0.95, 0], id);
      }
      assertTriple(fixture.port("fitted", "scannerTop", { run: carry }).at,
        [0.325, 0.95, 0], "glass at the end of the stroke");
    } finally {
      fixture.close();
    }
  }
});

test("shares a shortened straight belt between one or three moving load patches", () => {
  for (const slats of [1, 3])
    readPart(AutoMovieArchetypeRetailCheckout.part({ slats, beltLength: 0.9 }), (counter) => {
      assert.deepEqual(counter.sites().filter((name) => name.startsWith("slat")),
        slats === 1 ? ["slat0"] : ["slat0", "slat1", "slat2"]);
      const centres = slats === 1 ? [-0.3] : [-0.6, -0.3, 0];
      for (const [index, x] of centres.entries()) {
        const name = `slat${index}`;
        counter.stands(name, [x, 0.95, 0], [0, 1, 0]);
        for (const run of [0.45, 0.9]) counter.shifts(name, { run }, [run, 0, 0]);
      }
      counter.shifts("scannerTop", { run: 0.9 }, [0, 0, 0]);
      counter.refuses({ run: -0.001 }, { run: 0.901 });
    });
});

test("builds a chamfered lofted head on barcodeScanner when headBackWidth or headChamfer is given", () => {
  const scanner = AutoMovieArchetypeRetailCheckout.part({
    kind: "barcodeScanner",
    headBackWidth: 0.05,
    headChamfer: 0.008,
    colors: { head: "#223344", window: "#7799aa" },
  });
  const headLeaf = scanner.uses["body-head"]!.part;
  const winLeaf = scanner.uses["body-window"]!.part;
  assert.ok(headLeaf.type === "leaf");
  assert.equal(headLeaf.element.shape.type, "loft");
  assert.equal(headLeaf.element.color, "#223344");
  assert.ok(winLeaf.type === "leaf" && winLeaf.element.color === "#7799aa");
});
