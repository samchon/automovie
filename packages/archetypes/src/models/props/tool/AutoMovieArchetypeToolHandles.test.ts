import type { IAutoMoviePart, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { turnParent } from "../../../internal/test/part-changes/turnParent";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBroom as Broom } from "./AutoMovieArchetypeBroom";
import { AutoMovieArchetypeCraftTool as CraftTool } from "./AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeFishingRod as FishingRod } from "./AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeFoldingKnife as FoldingKnife } from "./AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeForestAxe as ForestAxe } from "./AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeGardenTool as GardenTool } from "./AutoMovieArchetypeGardenTool";
import { AutoMovieArchetypeHammer as Hammer } from "./AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw as HandSaw } from "./AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeMop as Mop } from "./AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake as Rake } from "./AutoMovieArchetypeRake";
import { AutoMovieArchetypeScrewdriver as Screwdriver } from "./AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor as ShavingRazor } from "./AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeShovel as Shovel } from "./AutoMovieArchetypeShovel";
import { AutoMovieArchetypeSpinningRod as SpinningRod } from "./AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeTableKnife as TableKnife } from "./AutoMovieArchetypeTableKnife";
import { AutoMovieArchetypeWoodworkingTool as WoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

type Triple = readonly [number, number, number];

const UP: Triple = [0, 1, 0];
const DOWN: Triple = [0, -1, 0];
const BACK: Triple = [0, 0, -1];

/** A bar of 100 mm on its `base`, with each named place 10 mm nearer to the base than the last. */
const bar = (sites: readonly string[], kg: number): IAutoMoviePart => {
  const xyzw = [0, 0, 0, 1] as const;
  return A.leaf({
    element: {
      material: "wood",
      weight: { type: "measured", kg },
      shape: { type: "box", width: 0.02, height: 0.1, depth: 0.03 },
    },
    ports: { base: { accepts: "base", frame: { xyz: [0, -0.05, 0], xyzw } } },
    sites: Object.fromEntries(
      sites.map((name, index) => [
        name,
        { frame: { xyz: [0, 0.01 - 0.01 * index, 0], xyzw }, surface: { type: "point" } },
      ]),
    ),
  });
};

/** Each tool with the place where its head ends, the way of its handle and what a hand finds there. */
const TOOLS: readonly (readonly [
  name: string,
  tool: (handle: IAutoMoviePart) => IAutoMoviePartAssembly,
  socket: Triple,
  way: Triple,
  sites?: readonly string[],
])[] = [
  ["broom", (handle) => Broom.part({ handle, headHeight: 0.1 }), [0, 0.1, 0], UP,
    ["grip", "upperGrip", "lowerGrip"]],
  // The cross of 0.8 shaft diameters lies one diameter over the pad.
  ["mop", (handle) => Mop.part({ handle, headHeight: 0.04, shaftDiameter: 0.03 }), [0, 0.082, 0], UP,
    ["grip", "upperGrip", "lowerGrip"]],
  ["forest axe", (handle) => ForestAxe.part({ handle, edge: 0.1 }), [0, 0.1, 0], UP],
  ["rake", (handle) => Rake.part({ handle, headSize: 0.04 }), [0, 0.04, 0], UP],
  ["hoe", (handle) => Rake.part({ kind: "hoe", handle, bladeHeight: 0.12 }), [0, 0.12, 0], UP],
  ["shovel", (handle) => Shovel.part({ handle, bladeHeight: 0.3 }), [0, 0.3, 0], UP,
    ["grip", "supportGrip"]],
  ["fishing rod", (handle) => FishingRod.part({ handle, gripLength: 0.2 }), [0, 0.2, 0], DOWN],
  ["spinning rod", (handle) => SpinningRod.part({ handle, gripLength: 0.2 }), [0, 0.2, 0], DOWN],
  ["hammer", (handle) => Hammer.part({ handle, length: 0.35, headHeight: 0.04 }), [0, 0.31, 0], DOWN],
  ["screwdriver", (handle) => Screwdriver.part({ handle, length: 0.25, blade: 0.08 }), [0, 0.17, 0], DOWN],
  ["table knife", (handle) => TableKnife.part({ handle, length: 0.23, blade: 0.11 }), [0, 0.12, 0], DOWN],
  ["hand saw", (handle) => HandSaw.part({ handle, length: 0.5, blade: 0.4 }), [0, 0.1, 0], DOWN],
  ["chisel", (handle) => WoodworkingTool.part({ kind: "chisel", handle, handleLength: 0.14 }), [0, 0.14, 0], DOWN,
    ["grip", "strikeButt"]],
  ["hand trowel", (handle) => GardenTool.part({ kind: "handTrowel", handle, handleLength: 0.13, handleDiameter: 0.03 }),
    [0, 0.015, 0.13], BACK],
  // The cartridge is 15 mm long and the handle lies on its own radius.
  ["razor", (handle) => ShavingRazor.part({ handle, length: 0.14, width: 0.016 }), [0, 0.008, 0.125], BACK],
  ["folding knife", (scales) => FoldingKnife.part({ scales, handle: 0.115, setback: 0.01, blade: 0.09 }),
    [0, 0, 0.105], BACK],
  ["paintbrush", (handle) => CraftTool.part({ handle, tipLength: 0.03, ferrule: 0.02 }), [0, 0, 0.25], BACK],
  ["sewing needle", (handle) => CraftTool.part({ kind: "needle", handle }), [0, 0, 0.034], BACK,
    ["grip", "eye"]],
];

test("seats the same replacement handhold under each hammer and screwdriver head", () => {
  const handle = bar(["grip"], 0.08);
  for (const peen of ["ball", "plain", "claw"] as const)
    readObjects({ hammer: Hammer.part({ peen, headMass: 0.45, length: 0.4, handle, headHeight: 0.03 }) },
      ({ site }) => {
        assertTriple(site("hammer", "grip").at, [0, 0.31, 0], peen);
        assertTriple(site("hammer", "face").at, [0, 0.385, 0.055], peen);
      });
  for (const tip of ["slot", "cross"] as const)
    readObjects({ driver: Screwdriver.part({ tip, handle, length: 0.25, blade: 0.08 }) },
      ({ site }) => {
        assertTriple(site("driver", "grip").at, [0, 0.11, 0], tip);
        assertTriple(site("driver", "face").at, [0, 0.25, 0], tip);
      });
});

test("leaves replacement grips seated as the two rod blanks bend and the reel winds", () => {
  const handle = bar(["grip"], 0.08);
  const rod = FishingRod.part({ handle, gripLength: 0.2, bend: 20 });
  const reel = SpinningRod.part({ handle, gripLength: 0.2, guides: 4, bow: 10 });
  readObjects({ rod, reel }, ({ site }) => {
    for (const bend of [-20, 0, 12, 20]) {
      assertTriple(site("rod", "grip", { bend }).at, [0, 0.14, 0], "rod grip");
      if (bend !== 0) assert.notDeepEqual(site("rod", "tip", { bend }).at, site("rod", "tip").at);
    }
    for (const bow of [0, 5, 10]) {
      const tip = site("reel", "tip", { bow }).at;
      for (const crank of [0, 90, 180]) {
        assertTriple(site("reel", "grip", { bow, crank }).at, [0, 0.14, 0], "reel grip");
        assertTriple(site("reel", "tip", { bow, crank }).at, tip, "winding leaves the tip");
      }
    }
  });
});

for (const [name, tool, socket, way, sites = ["grip"]] of TOOLS)
  test(`mounts an author's handle where the head of a ${name} ends, in place of its own`, () =>
    readObjects(
      {
        light: tool(bar(sites, 0.08)),
        heavy: tool(bar(sites, 0.18)),
        raised: turnParent(tool(bar(sites, 0.08)), {
          xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5],
        }),
      },
      ({ site, weigh, extent }) => {
        const along = (distance: number): Triple => [
          socket[0] + distance * way[0],
          socket[1] + distance * way[1],
          socket[2] + distance * way[2],
        ];
        for (const [index, id] of sites.entries()) {
          assertTriple(site("light", id).at, along(0.06 - 0.01 * index), id);
          assertTriple(site("light", id).out, way, `${id} away from the head`);
          const [x, y, z] = along(0.06 - 0.01 * index);
          assertTriple(site("raised", id).at, [1 + z, 2 + x, 3 + y], `${id} on the raised tool`);
          assertTriple(site("raised", id).out, [way[2], way[0], way[1]], `${id} turns with its socket`);
        }
        // The author's bar ends the tool, so nothing of the tool's own longer handle is left.
        const { min, max } = extent("light");
        const end = way === UP ? max.y : way === DOWN ? min.y : min.z;
        assertNear(end, way === UP ? along(0.1)[1] : way === DOWN ? along(0.1)[1] : along(0.1)[2], "end");
        // The printed mass of the whole tool does not hold for another handle.
        const heavier = weigh("heavy").mass - weigh("light").mass;
        assert.ok(Math.abs(heavier - 0.1) <= 1e-9, `${heavier} kg heavier`);
      },
    ));
