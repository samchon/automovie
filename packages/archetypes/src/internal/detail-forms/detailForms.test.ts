import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { quantity } from "../authored-measures/quantity";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import type { IDetailForm } from "./IDetailForm";
import { block } from "./block";
import { bodies } from "./bodies";
import { cornered } from "./cornered";
import { crowned } from "./crowned";
import { cutOut } from "./cutOut";
import { easedRound } from "./easedRound";
import { dressModel } from "./dressModel";
import { flutedKnob } from "./flutedKnob";
import { framed } from "./framed";
import { grooves } from "./grooves";
import { outlineForm } from "./outlineForm";
import { pane } from "./pane";
import { pocket } from "./pocket";
import { ribbed } from "./ribbed";
import { ribbedForm } from "./ribbedForm";
import { roundedBox } from "./roundedBox";
import { slab } from "./slab";
import { slabForm } from "./slabForm";
import { softPad } from "./softPad";
import { turnedForm } from "./turnedForm";
import { workedEdge } from "./workedEdge";

const [WIDE, THICK, LONG] = [0.4, 0.1, 0.6];

const DRESS = {
  cut: workedEdge("y", [[0, 0.1], [0.3, 0], [1, 0]]),
  tray: bodies(
    slab("y", [[-0.5, 0.1, 0.2], [0.5, 0, 0.2]], [pocket(0, 0.5, [-0.3, 0.3], [-0.3, 0.3])]),
    { stud: [[0.2, 0], [0.2, 0.3]], toward: "x", at: [[0.5, -0.3], 0, 0] },
  ),
  wedge: bodies(cutOut("x", [-0.5, 0.5], [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5]])),
  rail: bodies(block([[-0.5, 0.5], [-0.5, 0.5], [[-0.5, 0.5], [0.5, -0.5]]], "x", 0.2)),
  board: slabForm("y", cornered(0.2), [[0, 0.9], [0.2, 1], [1, 1]], [{ ...cornered(0.5), half: [0.2, 0.2] }]),
  leaf: framed("y", { wide: 0.5 }, true, [2, 1]),
  glass: pane("y"),
  pad: softPad("y"),
  sheet: ribbed("z", [[-0.4, 0.4]], [0]),
  roof: crowned("z", [0]),
  block: roundedBox(0.2, { corner: 0.4 }),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;

const ROUND = {
  hub: ribbedForm(8, [[0, 0], [0.25, 0.5], [0.5, 1], [0.75, 0.5]], [[0, 0.8, 1], [1, 0.8, 1]]),
  cap: easedRound(0.3),
  dial: flutedKnob(12),
  thread: turnedForm([[1, 0], ...grooves(0.2, 0.8, 3, 0.7), [1, 1]]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;

const names = <Key extends string>(dress: Readonly<Record<Key, unknown>>): Key[] => Object.keys(dress) as Key[];
const all = [...names(DRESS), "plate", ...names(ROUND)];

type Side = "wide" | "thick" | "long";

/** One cell of the same size for each form, a metre apart along X. */
function samples(long: number): IAutoMovieModelDeclaration<never, Side> {
  const [width, thick, run] = [quantity("wide"), quantity("thick"), quantity("long")] as const;
  return {
    type: "model",
    id: "samples",
    name: "samples",
    draw: { family: "samples", units: { wide: "m", thick: "m", long: "m" }, fixed: { wide: WIDE, thick: THICK, long } },
    stands: true,
    parts: all.map((id) => ({
      id,
      shape: Object.hasOwn(ROUND, id) ? { type: "cylinder", radius: thick, height: run }
        : id === "cut" ? {
          type: "extrusion",
          outer: [
            { x: -0.2, y: -0.05 }, { x: 0.2, y: -0.05 },
            { x: 0.2, y: 0.05 }, { x: -0.2, y: 0.05 },
          ],
          depth: run,
        }
        // The ribs of a sheet run up its Y.
        : id === "sheet" ? { type: "box", width, height: run, depth: thick }
          : { type: "box", width, height: thick, depth: run },
    })),
    connections: all.map((part, index) => ({
      parent: { part: null, offset: { x: index } }, child: { part, align: { y: "min" as const } },
    })),
    physics: { mass: 1, material: "composite" },
  };
}

describe("shared drawing forms", (): void => {
  test("a finish follows its target through a dimension choice", () => {
    const enabled = { operator: ">", left: quantity("long"), right: 0.4 } as const;
    for (const long of [0.3, LONG]) {
      const model = samples(long);
      const high = dressModel({
        ...model,
        parts: model.parts.map((part) => part.id === "block" ? { ...part, enabled } : part),
        connections: model.connections!.map((join) =>
          join.child.part === "block" ? { ...join, enabled } : join),
      }, "high", [[/^block$/, DRESS.block]]);
      assert.deepEqual(high.drawings, [{ part: "block", form: DRESS.block, enabled }]);
      const blocks = prepareArchetype(high).model.parts.filter(({ name }) => name === "block");
      assert.deepEqual(blocks.map(({ geometry }) => geometry.type), long === LONG ? ["mesh"] : []);
    }
  });

  for (const long of [0.3, LONG])
    test(`fill a cell ${long} m long, each with its own features`, (): void => {
      const drawn = assertDetailNear(({ detail }) => dressModel(samples(long), detail, [
        ...names(DRESS).map((id) => [new RegExp(`^${id}$`), DRESS[id]] as const),
        ...names(ROUND).map((id) => [new RegExp(`^${id}$`), ROUND[id]] as const),
      ], () => [
        { part: "plate", form: outlineForm<Side>([
          { x: 0.2, y: -0.05 }, { x: 0.2, y: 0.05 }, { center: { x: -0.15, y: 0 }, radii: { x: 0.05, y: 0.05 }, from: 90, to: 270 },
        ], quantity("long"), [[0, 1], [1, 1]], [[{ center: { x: -0.15, y: 0 }, radii: { x: 0.02, y: 0.02 }, from: 0, to: 360 }]]) },
      ]), all, 0.075);
      // Every form in the frame of its own cell.
      const own = (id: string): IAutoMovieVector3[] => drawn(id).map(({ x, y, z }) =>
        ({ x: x - all.indexOf(id), y: y - (Object.hasOwn(ROUND, id) || id === "sheet" ? long : THICK) / 2, z }));
      const has = (id: string, ...at: readonly number[]): void => assert.ok(own(id).some(({ x, y, z }) =>
        [x, y, z].every((value, axis) => Math.abs(value - at[axis]!) <= 1e-9)), `${id} has no corner at ${at.join(", ")}`);

      has("cut", 0.19, 0.04, -long / 2);
      has("cut", 0.2, 0.05, long / 2);
      // A pocket down to the middle of the tray, whose lower rim lies in by a tenth of the thickness.
      has("tray", 0.3 * WIDE, 0, 0.3 * long);
      has("tray", 0.5 * WIDE - 0.1 * THICK - 0.2 * THICK, -0.05, 0.5 * long - 0.1 * THICK);
      assert.ok(own("wedge").every(({ y, z }) => y / THICK <= z / long + 1e-9));
      // Its section is half as wide as it is thick, whatever the length of the cell.
      assert.ok(own("rail").every(({ z }) => Math.abs(z) <= Math.abs(long / 2 - 0.5 * THICK) + 1e-9));
      // The hole is a fifth as wide as the board, with corners half as large as itself.
      has("board", 0.1 * WIDE, -0.05, 0.05 * long);
      // The bar between two panels and the frame have widths of their own.
      has("leaf", 0.25 * THICK, 0.05, 0.5 * long - 0.5 * THICK);
      assert.equal(new Set(own("leaf").map(({ y }) => Math.round(1e6 * y))).has(44000), true);
      has("glass", 0.45 * WIDE, 0.02, 0.45 * long - 0.4 * THICK);
      assert.ok(own("pad").some(({ y }) => Math.abs(y + 0.031) <= 1e-9));
      has("sheet", -0.5 * WIDE, 0.4 * long, 0.05);
      assert.ok(Math.abs(Math.max(...own("roof").map(({ y }) => y)) - 0.05) <= 1e-9);
      // The top of the rounded block stands in by the radius of its edges.
      const top = own("block").filter(({ y }) => Math.abs(y - 0.05) <= 1e-9);
      assert.ok(Math.abs(Math.max(...top.map(({ x }) => x)) - (0.5 * WIDE - 0.2 * THICK)) <= 1e-9);
      assert.ok(own("plate").some(({ x, y }) => Math.abs(Math.hypot(x + 0.15, y) - 0.02) <= 1e-9));
      const reach = (id: string, share: number): number => Math.max(...own(id)
        .filter(({ y }) => Math.abs(y - (share - 0.5) * long) <= 1e-9).map(({ x, z }) => Math.hypot(x, z)));
      assert.ok(Math.abs(reach("hub", 0) - 0.1) <= 1e-9);
      for (const radius of [0.08, 0.09, 0.1])
        assert.ok(own("hub").some(({ x, z }) => Math.abs(Math.hypot(x, z) - radius) <= 1e-9));
      assert.ok(Math.abs(reach("cap", 0) - 0.7 * THICK) <= 1e-9);
      assert.ok(Math.abs(reach("dial", 0.5) - THICK) <= 1e-9 || reach("dial", 0.18) > 0.99 * THICK);
      assert.ok(Math.abs(reach("thread", 0.25) - 0.7 * THICK) <= 1e-9);
    });
});
