import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../test/archetypes/assertTriple";
import { readPart } from "../test/archetypes/readPart";
import type { ISaggingSpan } from "./ISaggingSpan";
import { PART_FRAMES } from "./PART_FRAMES";
import { declareStandingBodies } from "./declareStandingBodies";
import { roundRod } from "./roundRod";
import { saggingSpan } from "./saggingSpan";

/** A bar of 2.4 m and 12 kg at 2 m that goes down by 0.24 m, with its joints and ends public. */
const spanned = (
  input: Partial<ISaggingSpan>,
  ends: Readonly<Record<string, readonly [number, number, number]>> = {},
): IAutoMoviePartAssembly => {
  const span = saggingSpan({
    name: "bar",
    on: "frame",
    middle: [0, 2, 0],
    along: "x",
    length: 2.4,
    rod: (length) => ({
      material: "steel",
      weight: { type: "allocated" },
      shape: roundRod(length, 0.01),
      // Probes follow the span at each stated station. They face up at rest.
      sites: Object.fromEntries(Object.entries(ends).map(([id, [x, , z]]) => [
        id,
        {
          at: [0, 1.2 + (input.along === "z" ? z : x), 0] as const,
          turn: input.along === "z" ? PART_FRAMES.Y_TO_NEG_Z : PART_FRAMES.Y_TO_NEG_X_ROLL,
          surface: { type: "span", length: 0.01 } as const,
        },
      ])),
    }),
    sites: { bar: { at: [0, 2, 0], surface: { type: "span", length: 2.4 } } },
    ...input,
  });
  const assembly = declareStandingBodies({
    base: "frame",
    bodies: { frame: span.body, ...span.bodies },
    joints: span.joints,
    totalKg: 12,
  });
  return { ...assembly, bends: span.bends };
};

test("lays a rigid span as one rod", () => {
  readPart(spanned({}), (bar) => {
    bar.spans([-1.2, 1.99, -0.01], [1.2, 2.01, 0.01]);
    bar.stands("bar", [0, 2, 0], [0, 1, 0]);
    assertTriple(bar.weigh().centre, [0, 2, 0], "centre");
  });
  readPart(spanned({ along: "z" }), (bar) =>
    bar.spans([-0.01, 1.99, -1.2], [0.01, 2.01, 1.2]));
});

test("bows a bar with a load in its middle as an even one on two supports", () => {
  for (const along of ["x", "z"] as const) {
    const at = (side: 1 | -1, out: number): readonly [number, number, number] =>
      along === "x" ? [side * out, 2, 0] : [0, 2, side * out];
    const ends = {
      barLeft1: at(1, 0.3),
      barLeft2: at(1, 0.6),
      barLeft3: at(1, 0.9),
      barLeft4: at(1, 1.2),
      barRight2: at(-1, 0.6),
      barRight4: at(-1, 1.2),
    };
    readPart(spanned({ along, sag: 0.24 }, ends), (bar) => {
      for (const [port, place] of Object.entries(ends)) bar.stands(port, place);
      for (const sag of [0.12, 0.24]) {
        bar.shifts("bar", { barSag: sag }, [0, -sag, 0]);
        for (const [port, place] of Object.entries(ends)) {
          const out: number = Math.abs(place[0] + place[2]);
          const share: number = (1.2 - out) / 2.4;
          const [x, y, z] = bar.port(port, { barSag: sag }).at;
          // The deflection of an even bar with its load in the middle.
          const down: number = sag * (3 * share - 4 * share ** 3);
          assert.ok(Math.abs(2 - down - y) < 0.0015, `${port} at ${sag}: ${y}`);
          const drawn: number = out - Math.abs(x + z);
          assert.ok(drawn >= 0 && drawn < 0.03, `${port} drawn in by ${drawn}`);
        }
      }
      bar.refuses({ barSag: 0.25 }, { barSag: -0.01 });
    });
  }
});

test("leaves what runs on beyond a support where it is", () => {
  for (const sag of [undefined, 0.24])
    readPart(spanned({ overhang: 0.3, sag }), (bar) =>
      bar.spans([-1.5, 1.99, -0.01], [1.5, 2.01, 0.01]));
  readPart(spanned({ overhang: 0.3, sag: 0.24, along: "z" }), (bar) =>
    bar.spans([-0.01, 1.99, -1.5], [0.01, 2.01, 1.5]));
});

test("takes the middle of a wire the way it is pushed", () => {
  for (const [along, toward, by] of [
    ["x", "+z", [0, 0, 1]],
    ["x", "-z", [0, 0, -1]],
    ["x", "+y", [0, 1, 0]],
    ["z", "+x", [1, 0, 0]],
    ["z", "-x", [-1, 0, 0]],
  ] as const) {
    const ends: Readonly<Record<string, readonly [number, number, number]>> = {
      barLeft1: along === "x" ? [1.2, 2, 0] : [0, 2, 1.2],
      barRight1: along === "x" ? [-1.2, 2, 0] : [0, 2, -1.2],
    };
    readPart(spanned({ along, toward, sag: 0.1, wire: true }, ends), (wire) => {
      const moved = by.map((way) => 0.1 * way) as [number, number, number];
      wire.shifts("bar", { barSag: 0.1 }, moved);
      for (const [port, place] of Object.entries(ends)) {
        const { at } = wire.port(port, { barSag: 0.1 });
        // Level with its support, and drawn in by what 1.2 m is longer than its shadow.
        const missed: number = at.reduce(
          (sum, value, k) => sum + Math.abs((value - place[k]!) * by[k]!), 0);
        const drawn: number = Math.hypot(...at.map((value, k) => value - place[k]!));
        assert.ok(missed < 2e-4, `${port} toward ${toward} misses by ${missed}`);
        assert.ok(Math.abs(drawn - 0.0041739) < 5e-5, `${port} toward ${toward}: ${drawn}`);
      }
    });
  }
});

test("runs a wire straight from each support to its middle", () => {
  const ends = { barLeft1: [1.2, 2, 0], barRight1: [-1.2, 2, 0] } as const;
  readPart(spanned({ sag: 0.1, wire: true }, ends), (wire) => {
    wire.shifts("bar", { barSag: 0.1 }, [0, -0.1, 0]);
    for (const port of ["barLeft1", "barRight1"]) {
      const { at, out } = wire.port(port, { barSag: 0.1 });
      assert.ok(Math.abs(at[1] - 2) < 2e-4, `${port} height ${at[1]}`);
      // 1.2 m long and 0.1 m down.
      const pulled: number = 1.2 - Math.abs(at[0]);
      assert.ok(Math.abs(pulled - 0.0041739) < 2e-5, `${port} drawn in by ${pulled}`);
      assert.ok(Math.abs(Math.abs(out[0]) - 1 / 12) < 2e-4, `${port} climbs ${out[0]}`);
    }
  });
});
