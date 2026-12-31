import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBar } from "./AutoMovieArchetypeBar";
import { AutoMovieArchetypeBin } from "./AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "./AutoMovieArchetypeBoard";
import { AutoMovieArchetypeClimbingHold } from "./AutoMovieArchetypeClimbingHold";

test("places a climbing hold's grip on its front edge and the toe halfway back", () => {
  for (const depth of [0.09, 0.15]) {
    const params = { id: "ledge", width: 0.2, rise: 0.08, depth, mass: 1.1, color: "#772396" };
    const hold = prepareArchetype(AutoMovieArchetypeClimbingHold.create(params, 7));
    assert.equal(hold.model.id, params.id);
    assert.ok(hold.model.materials.some(({ baseColor }) => baseColor.hex === params.color));
    assertNear(archetypeExtent(hold.reader, "z").size, depth, "projection");
    assertNear(hold.affordance("grip").length!, 0.2, "grip span");
    assertNear(hold.affordance("toe").depth!, depth, "toe surface");
    readPart(AutoMovieArchetypeClimbingHold.part(params), (part) => {
      part.spans([-0.1, 0, 0], [0.1, 0.08, depth]);
      assertNear(part.weigh().mass, 1.1, "hold mass");
      for (const [name, z] of [["grip", depth], ["toe", depth / 2]] as const) {
        const at = hold.site(name);
        assertTriple([at.x, at.y, at.z], [0, 0.08, z], name);
        assertTriple(part.port(name).at, [0, 0.08, z], name);
      }
    });
  }
});

test("mounts grab bars on the selected wall and sizes the supports independently of the grip", () => {
  for (const [wall, length] of [["side", 1.065], ["rear", 0.915]] as const) {
    const rail = prepareArchetype(AutoMovieArchetypeBar.create({ kind: "grab", wall, mass: 6 }, 4));
    assertNear(rail.affordance("bar").length!, length, wall);
  }
  for (const held of ["posts", "wall"] as const) {
    const params = {
      id: "rail", form: { name: "practice", held }, height: 1.1, diameter: 0.04,
      length: 1.6, mass: 18, colors: { bar: "#442277", support: "#777755" },
      ...(held === "posts" ? { post: 0.06 } : { gap: 0.08 }),
    };
    const rail = prepareArchetype(AutoMovieArchetypeBar.create(params, 4));
    assert.equal(rail.model.id, "rail");
    for (const color of Object.values(params.colors))
      assert.ok(rail.model.materials.some(({ baseColor }) => baseColor.hex === color));
    const { x, y, z } = rail.site("bar");
    assertTriple([x, y, z], [0, 1.08, 0], "axis below gripping top");
    assertNear(rail.affordance("bar").aperture!, 0.04, "grip diameter");
    assertNear(archetypeExtent(rail.reader, "x").size, held === "posts" ? 1.66 : 1.64, "supports");
    assertNear(archetypeExtent(rail.reader, "z").low, held === "posts" ? -0.03 : -0.1, "wall plane");
    assertNear(Object.values(rail.model.masses).reduce((a, b) => a + b, 0), 18, "steel mass");
    readPart(AutoMovieArchetypeBar.part(params), (part) => assertTriple(part.port("bar").at, [x, y, z], held));
  }
});

test("keeps a board's face fixed as its tray changes projection or is removed", () => {
  for (const tray of [0, 0.08, 0.12]) {
    const params = {
      id: "chalk", form: { name: "chalk", tray: tray > 0, color: "#175646" },
      width: 1.6, height: 0.9, depth: 0.025, mount: 0.8, mass: 26,
      colors: { board: "#335064", tray: "#787851" },
      ...(tray ? { tray, trayHeight: 0.02 } : {}),
    };
    const board = prepareArchetype(AutoMovieArchetypeBoard.create(params, 7));
    assert.equal(board.model.id, "chalk");
    assertNear(archetypeExtent(board.reader, "z").high, tray || 0.025, "projection");
    assertNear(archetypeExtent(board.reader, "x").size, 1.6, "width");
    assertNear(Object.values(board.model.masses).reduce((a, b) => a + b, 0), 26, "board mass");
    const face = board.site("face");
    assertTriple([face.x, face.y, face.z], [0, 1.25, 0.025], "writing surface");
    assert.equal(board.model.affordances.some(({ id }) => id === "top"), tray > 0);
    assert.equal(board.model.parts.some(({ id }) => id === "tray"), tray > 0);
    assert.ok(board.model.materials.some(({ baseColor }) => baseColor.hex === params.colors.board));
    if (tray) {
      const top = board.site("top");
      assertTriple([top.x, top.y, top.z], [0, 0.81, tray], "tray lip");
      assert.ok(board.model.materials.some(({ baseColor }) => baseColor.hex === params.colors.tray));
    }
  }
  const board = prepareArchetype(AutoMovieArchetypeBoard.create({ kind: "blackboard", size: "3x4ft", mount: 0.8, mass: 24 }, 7));
  assertNear(board.affordance("face").width!, 4 * 0.3048, "catalogue width");
  assertNear(board.affordance("face").depth!, 3 * 0.3048, "catalogue height");
});

test("carries the wheeled bin lid past halfway without moving the axle or the mouth", () => {
  for (const [model, width, depth, height, top, overall, handle, wheel, mass] of [
    ["240L", 0.585, 0.66, 0.99, 1.06, 0.73, 0.4, 0.2, 12.5],
    ["360L", 0.68, 0.77, 1.028, 1.1, 0.848, 0.52, 0.25, 17],
  ] as const) {
    const params = {
      kind: "wheelieBin", model, source: "published", wall: 0.006, bar: 0.032,
      wheelWidth: 0.05, axle: 0.018, lidTravel: 110, colors: { body: "#733911", wheel: "#215624" },
    } as const;
    const bin = prepareArchetype(AutoMovieArchetypeBin.create(params, 2));
    assertNear(Object.values(bin.model.masses).reduce((a, b) => a + b, 0), mass, "listed mass");
    assertNear(bin.affordance("mouth").width!, width - 0.012, "opening");
    assertNear(bin.affordance("grip").length!, handle, "handle");
    assertNear(bin.affordance("lid").travel!, 110, "stop");
    assertNear(archetypeExtent(bin.reader, "y", ["lid"]).high, top, "lid top");
    assertNear(archetypeExtent(bin.reader, "y", ["axle"]).size, 0.018, "axle diameter");
    assertNear(archetypeExtent(bin.reader, "x", ["wheel-left"]).size, 0.05, "wheel tread");
    assertNear(archetypeExtent(bin.reader, "y", ["wheel-right"]).size, wheel, "wheel diameter");
    for (const color of Object.values(params.colors))
      assert.ok(bin.model.materials.some(({ baseColor }) => baseColor.hex === color));
    for (const angle of [0, 55, 110]) {
      const state = { lid: [angle] };
      const grip = bin.site("grip", state);
      assertTriple([grip.x, grip.y, grip.z], [0, height - 0.016, depth / 2 - overall + 0.016], "handle");
      assert.deepEqual(bin.site("mouth", state), bin.site("mouth"));
      const lid = archetypeExtent(bin.reader, "y", ["lid"], state);
      // The hinge runs along the upper back edge. Beyond vertical, the underside rises highest.
      const radians = angle * Math.PI / 180;
      assertNear(lid.high, top + depth * Math.sin(radians)
        + (top - height) * Math.max(0, -Math.cos(radians)), "lid crown");
      assertNear(lid.low, top - (top - height) * Math.max(0, Math.cos(radians)), "heel");
    }
  }
});

test("keeps fork pockets symmetric when the dumpster wall changes", () => {
  for (const wall of [0.004, 0.009]) {
    const params = {
      id: "skip", kind: "dumpster", source: "specimen", width: 2, depth: 1.2, height: 1.1, top: 1.25,
      baseDepth: 0.95, wall, waist: 0.54, lidThickness: 0.035, pocketWidth: 0.14, pocketHeight: 0.2,
      mass: 265, lidTravel: 125, colors: { body: "#451298", lid: "#734932" },
    } as const;
    const bin = prepareArchetype(AutoMovieArchetypeBin.create(params, 8));
    assert.equal(bin.model.id, "skip");
    assertNear(bin.affordance("mouth").width!, 1.72 - 2 * wall, "opening inside pockets");
    assertNear(bin.affordance("lid").travel!, 125, "lid stop");
    for (const [name, sign] of [["pocket-left", 1], ["pocket-right", -1]] as const) {
      assertNear(bin.affordance(name).width!, 0.14 - 2 * wall, "fork width");
      assertNear(bin.affordance(name).height!, 0.2 - 2 * wall, "fork height");
      const pocket = bin.site(name, { lid: [62.5] });
      assertTriple([pocket.x, pocket.y, pocket.z], [sign * 0.93, 0.64, 0], name);
    }
  }
});
