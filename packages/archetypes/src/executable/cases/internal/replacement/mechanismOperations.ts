import { AutoMovieArchetypeChain } from "../../../../templates/mechanisms/AutoMovieArchetypeChain";
import { AutoMovieArchetypeHeldTool } from "../../../../templates/mechanisms/AutoMovieArchetypeHeldTool";
import { AutoMovieArchetypeKeyField } from "../../../../templates/mechanisms/AutoMovieArchetypeKeyField";
import { AutoMovieArchetypeLeaves } from "../../../../templates/mechanisms/AutoMovieArchetypeLeaves";
import { AutoMovieArchetypeRotor } from "../../../../templates/mechanisms/AutoMovieArchetypeRotor";
import { AutoMovieArchetypeRunner } from "../../../../templates/mechanisms/AutoMovieArchetypeRunner";
import { AutoMovieArchetypeShell } from "../../../../templates/mechanisms/AutoMovieArchetypeShell";
import { AutoMovieArchetypeSkin } from "../../../../templates/mechanisms/AutoMovieArchetypeSkin";
import assert from "node:assert/strict";
import { expectProduct } from "./expectProduct";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame, accepts: "both" } as const;
const body = AutoMovieArchetypePart.frame({ socket: mount });
const leaf = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.02, height: 0.02, depth: 0.1 },
    material: "wood", weight: { type: "measured", kg: 0.1 },
  },
  ports: { base: mount, tip: { ...mount, frame: { ...frame, xyz: [0, 0, 0.1] } } },
  sites: {
    touch: { frame, surface: { type: "point" } },
    end: { frame: { ...frame, xyz: [0, 0, 0.1] }, surface: { type: "point" } },
  },
});
const at = AutoMovieArchetypePart.ref("base", "socket");
const demand = { mount: "base" };
const publish = { sites: { touch: "touch" } };
const slot = { part: leaf, at, demand, publish };
const link = { part: leaf, demand, joint: { type: "hinge", range: [-45, 45] }, tip: "tip" } as const;

export const MECHANISM_OPERATIONS = [
  ["AC12:HeldTool.part", "HeldTool", "part", "default", () => {
    expectProduct(AutoMovieArchetypeHeldTool.part({ base: "handle", handle: leaf, fittings: {}, grips: { grip: { use: "handle", name: "touch" } }, ends: { tip: { use: "handle", name: "end" } } }), { sites: ["grip", "tip"], kg: 0.1 });
  }],
  ["AC12:Runner.part", "Runner", "part", "default", () => {
    expectProduct(AutoMovieArchetypeRunner.part({ base: "base", body, gear: { bar: { part: leaf, demand, at } }, sites: { grip: { use: "bar", name: "touch" } } }), { sites: ["grip"], kg: 0.1 });
  }],
  ["AC12:Shell.part", "Shell", "part", "default", () => {
    expectProduct(AutoMovieArchetypeShell.part({ base: "base", body, panels: { panel: slot } }), { sites: ["touch"], kg: 0.1 });
  }],
  ["AC12:Leaves.part", "Leaves", "part", "default", () => {
    expectProduct(AutoMovieArchetypeLeaves.part({ base: "base", body, leaves: { page: { ...slot, swing: [-15, 90] } } }), { sites: ["touch"], controls: ["page"], kg: 0.1 });
  }],
  ["AC12:KeyField.part", "KeyField", "part", "default", () => {
    expectProduct(AutoMovieArchetypeKeyField.part({ base: "base", body, keys: { key: { ...slot, stroke: 0.012 } } }), { sites: ["touch"], controls: ["key"], kg: 0.1 });
  }],
  ["AC12:Rotor.part", "Rotor", "part", "default", () => {
    expectProduct(AutoMovieArchetypeRotor.part({
      base: "base", body,
      hub: { part: AutoMovieArchetypePart.frame({ base: mount, outside: mount }), at, demand },
      members: { blade: { part: leaf, demand, socket: "outside", publish } },
    }), { sites: ["touch"], controls: ["hub"], kg: 0.1 });
  }],
  ["AC12:Chain.arm", "Chain", "arm", "default", () => {
    expectProduct(AutoMovieArchetypeChain.arm({ base: "base", body, socket: "socket", links: { first: link, second: link, third: link } }), { ports: ["tip"], controls: ["first", "second", "third"], kg: 0.3 });
  }],
  ["AC12:Chain.growth", "Chain", "growth", "default", () => {
    expectProduct(AutoMovieArchetypeChain.growth({ base: "base", body }, { branch: { ...link, at, publish: { ports: { fork: "tip" } } } }), { ports: ["fork"], kg: 0.1 });
  }],
  ["AC12:Chain.bodyPlan", "Chain", "bodyPlan", "default", () => {
    const plan = AutoMovieArchetypeChain.bodyPlan({
      base: "base", body,
      limb: { part: leaf, demand, joinName: "limb", joint: link.joint, publish: { ports: { foot: "tip" } } },
      places: { left: { at, side: "left" } },
    });
    expectProduct(plan.part, { kg: 0.1, ports: ["foot-left"], controls: ["limb-left"] });
  }],
  ["AC12:Skin.declare", "Skin", "declare", "outcome=drawn", () => {
    const shape = AutoMovieArchetypeSkin.declare({
      outcome: "drawn",
      web: { lines: ["front", "back"].map((use) => [
        { at: AutoMovieArchetypePart.ref(use, "left") }, { at: AutoMovieArchetypePart.ref(use, "right") },
      ]) },
    });
    assert.equal(shape.contact, "none");
    assert.deepEqual(shape.web.lines.map((line) => line.map((point) => point.at.use)),
      [["front", "front"], ["back", "back"]]);
  }],
] as const;
