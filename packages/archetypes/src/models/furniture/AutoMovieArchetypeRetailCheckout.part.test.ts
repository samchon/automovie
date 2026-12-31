import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";

test("presses the trigger of a barcode scanner back toward its grip", (): void =>
  readPart(AutoMovieArchetypeRetailCheckout.part({ kind: "barcodeScanner" }), (scanner) => {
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

test("sets a barcode scanner grip and trigger from the stated handle and mass", () => {
  // Same handle height, with the inclinations of a 5:12:13 and a 3:4:5 triangle.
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

test("lays the belt, the glass and the packing area along a checkout counter", (): void =>
  readPart(AutoMovieArchetypeRetailCheckout.part(), (counter) => {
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
  readPart(AutoMovieArchetypeRetailCheckout.part({ slats: 11 }), (counter) => {
    counter.stands("slat0", [-0.9, 0.95, 0], [0, 1, 0]);
    counter.stands("slat10", [0.1, 0.95, 0]);
    // The first place comes where the last one was.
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

test("runs the same slat by metres on the checkout model and part", () => {
  const fixture = openPartFixture({ counter: AutoMovieArchetypeRetailCheckout.part() });
  try {
    const counter = AutoMovieArchetypeRetailCheckout.create({
      kind: "checkoutCounter", ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter,
    });
    const sites = ["slat0", "slat22"];
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(counter, { tables: ["site"], sites }),
    );
    const placement = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const lap = 2 * 1.09 + Math.PI * 0.01;
    const quarterTurn = Math.PI * 0.005 / 2;
    const runs = [0, 0.1, 0.545, 1.09, 1.09 + quarterTurn, lap / 2, lap - quarterTurn, lap];
    for (const id of sites)
      for (const run of runs) {
        const { frame } = requireArchetypeFixture(reader.read({
          type: "site", state: { run: [run] }, id, placement,
        }));
        const { x, y, z } = frame.translation;
        const { at, out } = fixture.port("counter", id, { run });
        assertTriple([x, y, z], at, `${id} at ${run} m`);
        const q = frame.rotation;
        assertTriple([
          2 * (q.x * q.y - q.z * q.w),
          1 - 2 * (q.x ** 2 + q.z ** 2),
          2 * (q.y * q.z + q.x * q.w),
        ], out, `${id} face at ${run} m`);
      }
  } finally {
    fixture.close();
  }
});

test("keeps a custom checkout belt on its rollers across reverse travel and repeated laps", () => {
  const sizes = { length: 2.2, beltLength: 0.82, beltThickness: 0.02, height: 1, mass: 75 };
  const counter = AutoMovieArchetypeRetailCheckout.part(sizes);
  const rounded = AutoMovieArchetypeRetailCheckout.part({
    ...sizes,
    drawings: {
      "body-top": { type: "bevel", width: 2.2, height: 0.04, depth: 0.9, inset: 0.004 },
    },
  });
  const fixture = openPartFixture({
    stock: { part: counter, detail: "high" }, rounded: { part: rounded, detail: "high" },
  });
  try {
    const top = (id: string) => {
      const shown = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      const piece = shown.parts.find((p) => p.id.includes("body-top"));
      assert.ok(piece);
      return piece.geometry;
    };
    assert.notDeepEqual(top("stock"), top("rounded"));
    assert.deepEqual(fixture.weigh("stock"), fixture.weigh("rounded"));
    assert.ok(Math.abs(fixture.weigh("rounded").mass - 75) < 1e-8);
    const lap = 1.6 + 0.02 * Math.PI;
    const model = AutoMovieArchetypeRetailCheckout.create({
      kind: "checkoutCounter", ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter, ...sizes,
    });
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(model, { tables: ["site"], sites: ["slat0"] }),
    );
    // The packing area and glass take 1.05 m at the right. Each axle is 10 mm inside the belt.
    for (const turns of [-2, -1, 0, 1, 3]) {
      for (const back of [false, true]) {
        const run = turns * lap + (back ? lap / 2 : 0) + 0.2;
        const expected = back ? [-0.16, 0.98, 0] as const : [-0.56, 1, 0] as const;
        const { frame } = requireArchetypeFixture(reader.read({
          type: "site", id: "slat0", state: { run: [run] },
          placement: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        }));
        const { x, y, z } = frame.translation;
        assertTriple([x, y, z], expected, `model at ${run}`);
        for (const id of ["stock", "rounded"])
          assertTriple(fixture.port(id, "slat0", { run }).at, expected, `${id} at ${run}`);
      }
    }
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeRetailCheckout.part({ ...sizes, length: 1.85 }), /fit along the counter/);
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
