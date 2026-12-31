import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFit } from "./AutoMovieArchetypeFit";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type Shape = IAutoMoviePartLeaf["element"]["shape"];

function leaf(shape: Shape, fit: AutoMovieArchetypeFit.IFit): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: {
      mount: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both", fit },
    },
  });
}

function joined(
  pilot: IAutoMoviePartLeaf,
  bore: IAutoMoviePartLeaf,
  reversed: boolean = false,
) {
  return AutoMovieArchetypePart.assemble({
    base: reversed ? "bore" : "pilot",
    uses: { pilot: AutoMovieArchetypePart.use(pilot), bore: AutoMovieArchetypePart.use(bore) },
    joins: {
      mate: AutoMovieArchetypePart.fixed(
        reversed ? AutoMovieArchetypePart.ref("bore", "mount") : AutoMovieArchetypePart.ref("pilot", "mount"),
        reversed ? AutoMovieArchetypePart.ref("pilot", "mount") : AutoMovieArchetypePart.ref("bore", "mount"),
      ),
    },
  });
}

test("fit pair passes with either part as from and reports clearance and role findings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pair = AutoMovieArchetypeFit.pair({
      spec: "axle-fit",
      pilot: 0.025,
      bore: 0.026,
      clearance: [0.0005, 0.002],
    });
    const axleShape: Shape = { type: "cylinder", radius: 0.03, height: 0.06 };
    const hubShape: Shape = { type: "box", width: 0.08, height: 0.02, depth: 0.08 };
    const pinShape: Shape = { type: "box", width: 0.02, height: 0.05, depth: 0.02 };
    const plateShape: Shape = { type: "box", width: 0.06, height: 0.01, depth: 0.06 };
    const axle = leaf(axleShape, pair.pilot);
    const hub = leaf(hubShape, pair.bore);
    const pin = leaf(pinShape, pair.pilot);
    const plate = leaf(plateShape, pair.bore);
    for (const [pilotPart, borePart] of [[axle, hub], [pin, plate]] as const) {
      for (const reversed of [false, true]) {
        const result = readPartProducts(compiler, joined(pilotPart, borePart, reversed));
        assert.deepEqual(result.errors, []);
      }
    }

    const loose = AutoMovieArchetypeFit.pair({
      spec: "loose-fit",
      pilot: 0.025,
      bore: 0.030,
      clearance: [0.0005, 0.002],
    });
    const clearance = readPartProducts(compiler, joined(
      leaf(axleShape, loose.pilot),
      leaf(hubShape, loose.bore),
    )).errors;
    assert.ok(clearance.some(({ kind, reason, value }) =>
      kind === "range" &&
      reason.includes("Radial clearance") &&
      reason.includes("loose-fit") &&
      typeof value === "number" &&
      nclose(value, 0.005, 1e-12)), JSON.stringify(clearance));

    const pilots = readPartProducts(compiler, joined(axle, leaf(hubShape, pair.pilot))).errors;
    assert.ok(pilots.some(({ kind, reason }) =>
      kind === "conflict" &&
      reason.includes("Conflicting radial fit roles") &&
      reason.includes("axle-fit") &&
      reason.includes("pilot")), JSON.stringify(pilots));
  } finally {
    compiler.close();
  }
});

test("fit pair follows draw dimensions for both radii", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pair = AutoMovieArchetypeFit.pair({
      spec: "drawn-fit",
      pilot: { dimension: "pilotRadius" },
      bore: { dimension: "boreRadius" },
      clearance: [0.0005, 0.002],
    });
    const shape: Shape = { type: "box", width: 0.05, height: 0.02, depth: 0.02 };
    const fit = joined(leaf(shape, pair.pilot), leaf(shape, pair.bore));
    const read = (pilotRadius: number, boreRadius: number) => readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(fit, {
        draw: {
          family: "drawnFit",
          units: { pilotRadius: "m", boreRadius: "m" },
          fixed: { pilotRadius, boreRadius },
        },
      }),
    );
    assert.deepEqual(read(0.025, 0.026).errors, []);
    const clearance = read(0.025, 0.030).errors;
    assert.ok(clearance.some(({ kind, reason, value }) =>
      kind === "range" &&
      reason.includes("Radial clearance") &&
      reason.includes("drawn-fit") &&
      typeof value === "number" &&
      nclose(value, 0.005, 1e-12)), JSON.stringify(clearance));
  } finally {
    compiler.close();
  }
});
