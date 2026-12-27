import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { quantity } from "../authored-measures/quantity";
import { carveInstrument } from "../stringed-instruments/carveInstrument";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import type { IDetailForm } from "./IDetailForm";
import { ROUND_DRESSES } from "./ROUND_DRESSES";
import { carvedForm } from "./carvedForm";
import { dressModel } from "./dressModel";
import { easedForm } from "./easedForm";
import { piecedForm } from "./piecedForm";
import { plateForm } from "./plateForm";
import { ringForm } from "./ringForm";
import { turnedForm } from "./turnedForm";

const LONG: number = 0.6;

/** Parts of every shape that states its own sizes, side by side. */
const model: IAutoMovieModelDeclaration<never, "long"> = {
  type: "model",
  id: "samples",
  name: "samples",
  draw: { family: "samples", units: { long: "m" }, fixed: { long: LONG } },
  stands: true,
  parts: [
    { id: "box", shape: { type: "box", width: 0.2, height: quantity("long"), depth: 0.1 } },
    { id: "plate", shape: { type: "box", width: 0.2, height: quantity("long"), depth: 0.1 } },
    {
      id: "ring",
      shape: { type: "tube", stations: [{ y: 0, outer: 0.1, inner: 0.08 }, { y: 0.05, outer: 0.1, inner: 0.08 }] },
    },
    { id: "knob", shape: { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.05, outer: 0.03 }] } },
    { id: "ball", shape: { type: "sphere", radius: 0.05 } },
    {
      id: "leg",
      shape: {
        type: "strut",
        radius: 0.01,
        round: true,
        from: { part: null, offset: { x: 1.3, y: 0.31 } },
        to: { part: null, offset: { x: 1.3, y: 0.01 }, turn: { y: 90 }, reach: { z: 0.4 } },
      },
    },
    { id: "plain", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
  ],
  connections: ["box", "plate", "ring", "knob", "ball", "plain"].map((part, index) => ({
    parent: { part: null, offset: { x: -1 + 0.4 * index } },
    child: { part, align: { y: "min" as const } },
  })),
  physics: { mass: 1, material: "composite" },
};

const ROWS: readonly IDetailForm.Row[] = [
  [/^box$/, carvedForm("y", [[0, 0.8, 0.8], [0.5, 1, 1, 4], [1, 0.8, 0.8]])],
  [/^plate$/, piecedForm(
    { dress: plateForm("z", [[-1, -1], [1, -1], [1, 1], [-1, 1]], [[[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]]), size: [1, 1, 0.5] },
    { dress: easedForm(0.2), size: [[0, 0.1], [0, 0.1], 1], at: [0.4, 0, 0], round: [2] },
  )],
  [/^ring$/, ringForm([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]])],
  [/^knob$/, ROUND_DRESSES.knurled],
  [/^ball$/, turnedForm([[0, 0], [1, 0.5], [0, 1]])],
  [/^leg$/, ROUND_DRESSES.leg],
];

describe("dressModel", (): void => {
  const create = ({ detail }: Parameters<Parameters<typeof assertDetailNear>[0]>[0]) =>
    dressModel(model, detail, ROWS);

  test("draws each named part in its own cell by the sizes that its declaration states", (): void => {
    // The ends of the box are ellipses 0.8 as wide as itself, which leave its corners farthest.
    // A round outline is drawn by chords less than a millimetre from it.
    const corner: number = (0.15 - Math.hypot(0.08, 0.04)) / Math.sqrt(3);
    const points = assertDetailNear(create, ["box", "plate", "ring", "knob", "ball", "leg"], corner + 1e-3);
    const high = (part: string, axis: "x" | "y" | "z"): number => Math.max(...points(part).map((p) => p[axis]));
    assert.ok(Math.abs(high("box", "y") - LONG) <= 1e-12);
    assert.ok(Math.abs(high("ring", "z") - 0.1) <= 1e-3);
    // The ring stays open: nothing stands nearer to its axis than its bore.
    assert.ok(points("ring").every(({ x, z }) => Math.hypot(x + 0.2, z) >= 0.08 - 1e-3));
    // The two bars of the plate stand a whole turn apart on opposite sides of its middle.
    assert.ok(points("plate").some(({ z }) => Math.abs(z - 0.05) <= 1e-12));
    // The foot is as thick as the leg, and the tube above it is thinner.
    const foot = points("leg").filter(({ y }) => y < 0.02);
    assert.ok(Math.abs(Math.min(...foot.map(({ y }) => y))) <= 1e-3);
  });

  test("reads no part and builds no extra form until high detail is selected", (): void => {
    let reads = 0;
    let additions = 0;
    const sample = {
      ...model,
      get parts(): typeof model.parts { reads++; return model.parts; },
    };
    const stated = () => { additions++; return []; };
    for (const detail of [undefined, "low"] as const)
      assert.equal(dressModel(sample, detail, ROWS, stated), sample);
    assert.equal(reads, 0);
    assert.equal(additions, 0);
    const high = dressModel(sample, "high", ROWS, stated);
    assert.equal(additions, 1);
    assert.ok(reads > 0);
    assert.deepEqual(high.drawings!.map(({ part }) => part), ["box", "plate", "ring", "knob", "ball", "leg"]);
  });

  test("a low instrument still states wood roughness without replacing the authored finish", (): void => {
    const sample = { ...model, parts: [
      { ...model.parts[0]!, id: "string1Post", roughness: 0.25 },
      { ...model.parts[1]!, id: "string1Gear" },
    ] };
    for (const detail of [undefined, "low", "high"] as const) {
      const instrument = carveInstrument({ ...sample }, detail);
      assert.deepEqual(instrument.parts.map(({ roughness }) => roughness), [0.25, 0.8]);
      assert.deepEqual(instrument.drawings?.map(({ part }) => part) ?? [],
        detail === "high" ? ["string1Post", "string1Gear"] : []);
    }
  });

  test("leaves a model without the option as it is, and a part that no row names", (): void => {
    assert.equal(create({}), model);
    assert.ok(!create({ detail: "high" }).drawings!.some(({ part }) => part === "plain"));
  });
});
