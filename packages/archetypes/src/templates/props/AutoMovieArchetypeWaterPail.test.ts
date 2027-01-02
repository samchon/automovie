import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeWaterPail } from "./AutoMovieArchetypeWaterPail";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

test("declares reference water pail sites, local frames and upright bail", () => {
  const ref = AutoMovieArchetypeWaterPail.REFERENCE;
  const pivotY = ref.height - ref.earDrop;
  const gripY = pivotY + ref.bailRise;

  readObjects({ pail: AutoMovieArchetypeWaterPail.part() }, ({ site, extent }) => {
    const base = site("pail", "base");
    assertTriple(base.at, [0, 0, 0], "base position");
    assertTriple(base.out, [0, -1, 0], "base downward normal");

    const inside = site("pail", "inside");
    assertTriple(inside.at, [0, ref.floor, 0], "inside floor position");
    assertTriple(inside.out, [0, 1, 0], "inside upward normal");

    const rim = site("pail", "rim");
    assertTriple(rim.at, [0, ref.height, 0], "rim position");
    assertTriple(rim.out, [0, 1, 0], "rim upward normal");

    const mouth = site("pail", "mouth");
    assertTriple(mouth.at, [0, ref.height, 0], "mouth position");
    assertTriple(mouth.out, [0, 1, 0], "mouth upward normal");

    const grip = site("pail", "grip");
    assertTriple(grip.at, [0, gripY, 0], "upright bail grip position");
    assertTriple(grip.out, [0, 1, 0], "bail grip upward normal");
    assertTriple(grip.along, [1, 0, 0], "bail grip along X");

    const box = extent("pail");
    assertNear(box.min.y, 0, "pail stands on floor");
    assertNear(box.max.y, gripY + 0.5 * ref.gripDiameter, "top includes bail grip");
  });

  const product = readPartProducts(compiler, AutoMovieArchetypeWaterPail.part());
  assert.deepEqual(product.errors, []);
  assert.deepEqual(
    [...(product.sites ?? [])].map(({ id }) => id).sort(),
    ["base", "grip", "inside", "mouth", "rim"],
  );
  assert.ok(product.controls !== null && typeof product.controls.bail === "number");
});

test("pivots bail grip across +Z and -Z about the rim ears and enforces swing limits", () => {
  const ref = AutoMovieArchetypeWaterPail.REFERENCE;

  readPart(AutoMovieArchetypeWaterPail.part(), (pail) => {
    for (const angle of [45, 90, -45, -90]) {
      pail.shifts("grip", { bail: angle }, [
        0,
        ref.bailRise * (cosine(angle) - 1),
        ref.bailRise * sine(angle),
      ]);
      pail.shifts("rim", { bail: angle }, [0, 0, 0]);
      pail.shifts("inside", { bail: angle }, [0, 0, 0]);
      pail.shifts("base", { bail: angle }, [0, 0, 0]);
    }
    pail.refuses({ bail: 91 }, { bail: -91 });
  });
});

test("scales compiled geometry and sites across contrasting numeric and symbolic sizes", () => {
  const small = readPartProducts(
    compiler,
    AutoMovieArchetypeWaterPail.part({
      height: 0.2,
      topDiameter: 0.22,
      bottomDiameter: 0.16,
      bailRise: 0.12,
      gripLength: 0.08,
    }),
  );
  const large = readPartProducts(
    compiler,
    AutoMovieArchetypeWaterPail.part({
      height: 0.4,
      topDiameter: 0.42,
      bottomDiameter: 0.32,
      bailRise: 0.24,
      gripLength: 0.14,
    }),
  );
  assert.deepEqual(small.errors, []);
  assert.deepEqual(large.errors, []);
  assert.ok(small.bounds !== null && large.bounds !== null);
  assert.ok(large.bounds.size.y > small.bounds.size.y * 1.8, "large pail is proportionally taller");
  assert.ok(large.bounds.size.x > small.bounds.size.x * 1.8, "large pail is proportionally wider");

  const source = { type: "estimate", reason: "water pail sizing test" } as const;
  const symbolic = AutoMovieArchetypePart.use(
    AutoMovieArchetypeWaterPail.part({
      height: { dimension: "pailHeight" },
      bailRise: { dimension: "handleRise" },
    }),
    {
      draw: {
        family: "bucketSet",
        units: { pailHeight: "m", handleRise: "m" },
        bands: {
          pailHeight: AutoMovieArchetypeDraw.value("m", 0.34, source),
          handleRise: AutoMovieArchetypeDraw.value("m", 0.2, source),
        },
      },
    },
  );
  readPart(symbolic, (pail) => {
    const ref = AutoMovieArchetypeWaterPail.REFERENCE;
    pail.stands("rim", [0, 0.34, 0], [0, 1, 0]);
    pail.stands("grip", [0, 0.34 - ref.earDrop + 0.2, 0], [0, 1, 0]);
  });
});

test("reports findings for invalid dimensions and violated constraints", () => {
  refusePart(AutoMovieArchetypeWaterPail.part({ topDiameter: -0.2 }), /must be positive/);
  refusePart(AutoMovieArchetypeWaterPail.part({ bailSwing: 160 }), /rim clearance/);
  refusePart(
    AutoMovieArchetypeWaterPail.part({ height: 0.01, floor: 0.02 }),
    /Pail cavity rises above its floor/,
  );
  refusePart(
    AutoMovieArchetypeWaterPail.part({ bottomDiameter: 0.02, wall: 0.015 }),
    /Pail wall leaves an inner floor/,
  );
  refusePart(
    AutoMovieArchetypeWaterPail.part({ topDiameter: 0.1, gripLength: 0.12 }),
    /Bail grip sleeve fits across the pail width/,
  );
});
