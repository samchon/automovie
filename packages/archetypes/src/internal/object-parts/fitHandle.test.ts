import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { assertTriple } from "../test/archetypes/assertTriple";
import { readObjects } from "../test/parts/readObjects";

type Triple = readonly [number, number, number];

/** A round stick 20 cm long whose every site lies on its middle. */
function stick(kg: number, matter: "wood" | "rubber" = "wood"): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: -0.1, outer: 0.01, inner: 0 },
          { y: 0.1, outer: 0.01, inner: 0 },
        ],
      },
      material: "wood",
      weight: { type: "measured", kg },
    },
    ports: { base: { frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: Object.fromEntries(
      ["grip", "upperGrip", "lowerGrip", "supportGrip", "strikeButt"].map((name) => [
        name,
        {
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          surface: { type: "point" },
          material: matter,
        },
      ]),
    ),
  });
}

const TOOLS: Readonly<
  Record<
    string,
    {
      readonly tool: (handle: IAutoMoviePartLeaf) => IAutoMoviePartAssembly;

      /** Where the head ends, by the sizes that the test states or the family publishes. */
      readonly socket: Triple;

      /** Away from the head along the handle. */
      readonly away: Triple;
    }
  >
> = {
  broom: { tool: (handle) => AutoMovieArchetypeBroom.part({ handle }), socket: [0, 0.08, 0], away: [0, 1, 0] },
  // Half of the cross stands over the pivot, which lies a shaft's diameter over the pad.
  mop: { tool: (handle) => AutoMovieArchetypeMop.part({ handle }), socket: [0, 0.065, 0], away: [0, 1, 0] },
  shovel: { tool: (handle) => AutoMovieArchetypeShovel.part({ handle }), socket: [0, 0.29, 0], away: [0, 1, 0] },
  forestAxe: { tool: (handle) => AutoMovieArchetypeForestAxe.part({ handle }), socket: [0, 0.09, 0], away: [0, 1, 0] },
  rake: { tool: (handle) => AutoMovieArchetypeRake.part({ handle }), socket: [0, 0.03, 0], away: [0, 1, 0] },
  hoe: {
    tool: (handle) => AutoMovieArchetypeRake.part({ kind: "hoe", handle }),
    socket: [0, 0.1, 0],
    away: [0, 1, 0],
  },
  hammer: { tool: (handle) => AutoMovieArchetypeHammer.part({ handle }), socket: [0, 0.3002, 0], away: [0, -1, 0] },
  handSaw: { tool: (handle) => AutoMovieArchetypeHandSaw.part({ handle }), socket: [0, 0.09, 0], away: [0, -1, 0] },
  // 8 1/4 inches with a shank of 4 inches.
  screwdriver: {
    tool: (handle) => AutoMovieArchetypeScrewdriver.part({ handle }),
    socket: [0, 4.25 * 0.0254, 0],
    away: [0, -1, 0],
  },
  tableKnife: {
    tool: (handle) => AutoMovieArchetypeTableKnife.part({ handle }),
    socket: [0, 0.1, 0],
    away: [0, -1, 0],
  },
  fishingRod: {
    tool: (handle) => AutoMovieArchetypeFishingRod.part({ handle }),
    socket: [0, 0.12, 0],
    away: [0, -1, 0],
  },
  spinningRod: {
    tool: (handle) => AutoMovieArchetypeSpinningRod.part({ handle }),
    socket: [0, 0.12, 0],
    away: [0, -1, 0],
  },
  shavingRazor: {
    tool: (handle) => AutoMovieArchetypeShavingRazor.part({ handle }),
    socket: [0, 0.007, 5.4 * 0.0254 - 0.015],
    away: [0, 0, -1],
  },
  paintbrush: {
    tool: (handle) => AutoMovieArchetypeCraftTool.part({ handle }),
    socket: [0, 0, 0.258],
    away: [0, 0, -1],
  },
  handTrowel: {
    tool: (handle) => AutoMovieArchetypeGardenTool.part({ handle }),
    socket: [0, 0.016, 0.115],
    away: [0, 0, -1],
  },
  foldingKnife: {
    tool: (scales) => AutoMovieArchetypeFoldingKnife.part({ scales }),
    socket: [0, 0, 3 * 0.0254 + 0.025 - 0.008],
    away: [0, 0, -1],
  },
  tapeDispenser: {
    tool: (handle) => AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser", handle }),
    socket: [0, 0.11, 0],
    away: [0, -1, 0],
  },
  chisel: {
    tool: (handle) => AutoMovieArchetypeWoodworkingTool.part({ kind: "chisel", handle }),
    socket: [0, 0.13, 0],
    away: [0, -1, 0],
  },
};

test("mounts one handle on every tool by its base, with its own mass and its own contact", () => {
  const light: IAutoMoviePartLeaf = stick(0.1);
  const heavy: IAutoMoviePartLeaf = stick(0.35);
  const wrapped: IAutoMoviePartLeaf = stick(0.1, "rubber");
  readObjects(
    Object.fromEntries(
      Object.entries(TOOLS).flatMap(([name, { tool }]) => [
        [name, tool(light)],
        [`${name}:heavy`, tool(heavy)],
        [`${name}:wrapped`, tool(wrapped)],
      ]),
    ),
    ({ compiler, site, weigh, extent }) => {
      const contactOf = (id: string): string | undefined => {
        const rig = compiler.model.product(
          { type: "reference", target: "part-model", id },
          { type: "statedRig" },
        );
        assert.ok(rig.success);
        return rig.value?.sites?.find((site) => site.id === "grip")?.material;
      };
      for (const [name, { socket, away }] of Object.entries(TOOLS)) {
        const { at, out, along } = site(name, "grip");
        assertTriple(
          at,
          [
            socket[0] + 0.1 * away[0],
            socket[1] + 0.1 * away[1],
            socket[2] + 0.1 * away[2],
          ],
          `${name}'s grip`,
        );
        assertTriple(out, away, `${name}'s handle runs away from the head`);
        assertTriple(along, [1, 0, 0], `${name}'s handle keeps its side`);
        // The head stays as it is while the handle changes.
        const more: number = weigh(`${name}:heavy`).mass - weigh(name).mass;
        assert.ok(Math.abs(more - 0.25) <= 1e-9, `${name} gains ${more} kg`);
        // Another contact alone changes neither the mass nor the form.
        assert.equal(weigh(`${name}:wrapped`).mass, weigh(name).mass, name);
        assert.deepEqual(extent(`${name}:wrapped`), extent(name), name);
        assert.equal(contactOf(name), "wood", name);
        assert.equal(contactOf(`${name}:wrapped`), "rubber", name);
      }
    },
  );
});
