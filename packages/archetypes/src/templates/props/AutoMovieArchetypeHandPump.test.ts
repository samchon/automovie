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
import { AutoMovieArchetypeHandPump } from "./AutoMovieArchetypeHandPump";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

test("declares reference hand pump sites, local frames and base extent", () => {
  const ref = AutoMovieArchetypeHandPump.REFERENCE;
  const barrelR = 0.5 * ref.barrelDiameter;
  const pivotZ = -(barrelR + ref.fulcrumOffset);
  const gripCenter = ref.leverLength - 0.5 * ref.gripLength;

  readObjects({ pump: AutoMovieArchetypeHandPump.part() }, ({ site, extent }) => {
    const base = site("pump", "base");
    assertTriple(base.at, [0, 0, 0], "base position");
    assertTriple(base.out, [0, -1, 0], "base downward normal");
    assertTriple(base.along, [1, 0, 0], "base along X");

    const spout = site("pump", "spout");
    assertTriple(spout.at, [0, ref.spoutHeight - ref.spoutDrop, barrelR + ref.spoutReach], "spout outlet position");
    assertTriple(spout.out, [0, -1, 0], "spout downward flow normal");
    assertTriple(spout.along, [1, 0, 0], "spout along X");

    const grip = site("pump", "leverGrip");
    assertTriple(grip.at, [0, ref.pivotHeight, pivotZ - gripCenter], "leverGrip midpoint");
    assertTriple(grip.out, [0, 1, 0], "leverGrip upward normal");
    assertTriple(grip.along, [0, 0, -1], "leverGrip span along -Z");

    const box = extent("pump");
    assertNear(box.min.y, 0, "base sits on floor");
    assertNear(box.max.y, ref.height, "column top reaches height");
  });

  const product = readPartProducts(compiler, AutoMovieArchetypeHandPump.part());
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["base", "leverGrip", "spout"]);
  assert.ok(product.controls !== null && typeof product.controls.lever === "number");
});

test("swings leverGrip along a circular arc about the fulcrum and enforces stroke limits", () => {
  const ref = AutoMovieArchetypeHandPump.REFERENCE;
  const gripCenter = ref.leverLength - 0.5 * ref.gripLength;

  readPart(AutoMovieArchetypeHandPump.part(), (pump) => {
    for (const angle of [20, 35, -20, -35]) {
      pump.shifts("leverGrip", { lever: angle }, [
        0,
        gripCenter * sine(angle),
        gripCenter * (1 - cosine(angle)),
      ]);
      pump.shifts("spout", { lever: angle }, [0, 0, 0]);
      pump.shifts("base", { lever: angle }, [0, 0, 0]);
    }
    pump.refuses({ lever: 36 }, { lever: -36 });
  });
});

test("scales compiled geometry and sites across contrasting numeric and symbolic sizes", () => {
  const compact = readPartProducts(
    compiler,
    AutoMovieArchetypeHandPump.part({
      height: 0.6,
      baseDiameter: 0.18,
      barrelDiameter: 0.09,
      spoutHeight: 0.4,
      spoutReach: 0.15,
      spoutDrop: 0.04,
      pivotHeight: 0.56,
      leverLength: 0.36,
      gripLength: 0.1,
      leverStroke: 25,
    }),
  );
  const tall = readPartProducts(
    compiler,
    AutoMovieArchetypeHandPump.part({
      height: 1.2,
      baseDiameter: 0.32,
      barrelDiameter: 0.16,
      spoutHeight: 0.84,
      spoutReach: 0.3,
      spoutDrop: 0.08,
      pivotHeight: 1.12,
      leverLength: 0.72,
      gripLength: 0.18,
      leverStroke: 45,
    }),
  );
  assert.deepEqual(compact.errors, []);
  assert.deepEqual(tall.errors, []);
  assert.ok(compact.bounds !== null && tall.bounds !== null);
  assertNear(compact.bounds.size.y, 0.6, "compact height");
  assertNear(tall.bounds.size.y, 1.2, "tall height");
  assert.ok(tall.bounds.size.z > compact.bounds.size.z * 1.5, "tall pump spans proportionally deeper");

  const source = { type: "estimate", reason: "yard pump sizing test" } as const;
  const symbolic = AutoMovieArchetypePart.use(
    AutoMovieArchetypeHandPump.part({
      height: { dimension: "columnHeight" },
      leverLength: { dimension: "armLength" },
      spoutReach: { dimension: "reach" },
    }),
    {
      draw: {
        family: "yardWell",
        units: { columnHeight: "m", armLength: "m", reach: "m" },
        bands: {
          columnHeight: AutoMovieArchetypeDraw.value("m", 1.05, source),
          armLength: AutoMovieArchetypeDraw.value("m", 0.64, source),
          reach: AutoMovieArchetypeDraw.value("m", 0.28, source),
        },
      },
    },
  );
  readPart(symbolic, (pump) => {
    const ref = AutoMovieArchetypeHandPump.REFERENCE;
    const barrelR = 0.5 * ref.barrelDiameter;
    const pivotZ = -(barrelR + ref.fulcrumOffset);
    pump.stands("spout", [0, ref.spoutHeight - ref.spoutDrop, barrelR + 0.28], [0, -1, 0]);
    pump.stands("leverGrip", [0, ref.pivotHeight, pivotZ - (0.64 - 0.5 * ref.gripLength)], [0, 1, 0]);
  });
});

test("reports findings for invalid dimensions and violated constraints", () => {
  refusePart(AutoMovieArchetypeHandPump.part({ height: -0.5 }), /must be positive/);
  refusePart(AutoMovieArchetypeHandPump.part({ leverStroke: 100 }), /mechanical stops/);
  refusePart(
    AutoMovieArchetypeHandPump.part({ spoutHeight: 0.04, spoutDrop: 0.06 }),
    /Spout outlet clears the base plane/,
  );
  refusePart(
    AutoMovieArchetypeHandPump.part({ leverLength: 0.1, gripLength: 0.15 }),
    /Grip span fits along the pump lever/,
  );
});
