import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRetailCheckout as RetailCheckout } from "./AutoMovieArchetypeRetailCheckout";

test("presses the trigger of a barcode scanner back toward its grip", (): void =>
  readPart(RetailCheckout.part({ kind: "barcodeScanner" }), (scanner) => {
    assert.ok(Math.abs(scanner.weigh().mass - 0.16) <= 1e-9);
    assert.deepEqual(scanner.sites(), ["grip", "mount", "scanWindow", "triggerPush"]);
    scanner.stands("mount", [0, 0, -0.02], [0, -1, 0]);
    // The handle of 110 mm leans back 20 mm, and the lever hangs from its top front edge.
    const length: number = Math.hypot(0.11, 0.02);
    const [up, ahead] = [0.11 / length, 0.02 / length];
    scanner.stands("grip", [0, 0.07, -0.01], [0, ahead, -up]);
    assertTriple(scanner.port("grip").along, [0, up, ahead], "the grip runs up the handle");
    scanner.stands("scanWindow", [0, 0.15, 0.052], [0, 0, 1]);
    // In the hollow of the lever, half of its 12 mm deep and half of its 30 mm down.
    scanner.stands(
      "triggerPush",
      [0, 0.125 - 0.021 * ahead - 0.015, 0.021 * up + 0.006],
      [0, 0, 1],
    );
    scanner.shifts("triggerPush", { trigger: 0.004 }, [0, 0, -0.004]);
    scanner.shifts("scanWindow", { trigger: 0.004 }, [0, 0, 0]);
    scanner.refuses({ trigger: 0.0041 }, { trigger: -0.0001 });
  }));

test("lays the belt, the glass and the packing area along a checkout counter", (): void =>
  readPart(RetailCheckout.part(), (counter) => {
    // The ledge stands 25 cm before the body, and the bagging hook 22 cm past its end.
    counter.spans([-1.2, 0, -0.45], [1.425, 0.95, 0.7]);
    assert.ok(Math.abs(counter.weigh().mass - 85) <= 1e-9);
    assert.deepEqual(
      counter.sites().filter((site) => !site.startsWith("slat")),
      ["baggingHook", "belt", "customerEdge", "scannerTop"],
    );
    counter.stands("belt", [-0.4, 0.95, 0], [0, 1, 0]);
    counter.stands("scannerTop", [0.325, 0.95, 0], [0, 1, 0]);
    counter.stands("customerEdge", [0, 0.907, 0.575], [0, 1, 0]);
    counter.stands("baggingHook", [1.28, 0.847, 0], [0, 1, 0]);
  }));

test("runs goods along the belt of a checkout counter", (): void =>
  readPart(RetailCheckout.part({ slats: 11 }), (counter) => {
    counter.stands("slat0", [-0.9, 0.95, 0], [0, 1, 0]);
    counter.stands("slat10", [0.1, 0.95, 0]);
    // The first place comes where the last one was.
    counter.shifts("slat0", { run: 1 }, [1, 0, 0]);
    counter.shifts("belt", { run: 1 }, [0, 0, 0]);
    counter.refuses({ run: 1.11 }, { run: -0.01 });
  }));

test("refuses a checkout counter without a length of belt", (): void =>
  refusePart(RetailCheckout.part({ beltLength: 0 }), /positive/));

test("moves each default contact with its rib through the return and closing seam", () => {
  const fixture = openPartFixture({ counter: RetailCheckout.part() });
  try {
    // The belt wraps two rollers of 5 mm radius, 1.09 m apart.
    const lap = 2 * 1.09 + Math.PI * 0.01;
    const count = 23;
    const pitch = lap / count;
    const slat = (i: number, run: number) => fixture.port("counter", `slat${i}`, { run });
    const ids = fixture.sites("counter").filter((id) => id.startsWith("slat"));
    assert.equal(ids.length, count);
    assert.deepEqual(new Set(ids), new Set(Array.from({ length: count }, (_, i) => `slat${i}`)));
    const belt = fixture.port("counter", "belt");
    // The upper tangent starts half a straight run before the belt centre.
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
  const fixture: IPartFixture = openPartFixture({ counter: RetailCheckout.part() });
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
