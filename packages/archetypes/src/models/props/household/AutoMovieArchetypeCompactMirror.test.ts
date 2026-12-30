import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readModelAndPart } from "../../../internal/test/archetypes/readModelAndPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCompactMirror as Mirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeMakeupItem as Makeup } from "./AutoMovieArchetypeMakeupItem";

function bounds(points: readonly IAutoMovieVector3[], axis: keyof IAutoMovieVector3) {
  const values = points.map((point) => point[axis]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  return { low, high, size: high - low };
}

const shell = {
  diameter: 0.08, thickness: 0.02,
  build: {
    opening: 120, chamfer: 0.125, tab: 0.2, tabDepth: 0.35, tabRoot: 0.05,
    pan: 0.15, glass: 0.1, knuckle: { width: 0.15, play: 0.01, behind: 1.4, leaf: 0.05 },
  },
  colors: { case: "#315b44", pan: "#ca9871", glass: "#c7d6ed" },
};

for (const powder of [true, false])
  test(`opens the ${powder ? "powder compact" : "pocket mirror"} on its three knuckles and keeps the pan fixed`, () => {
    const compact = { ...shell, kind: "compactMirror" } as const;
    const pocket = { ...shell, kind: "clamshellCompact" } as const;
    const { colors } = shell;
    const check: Parameters<typeof readModelAndPart>[2] = ({ model, reader, piece, site }) => {
      assertNear(model.properties!.mass, 0.078, "closed case");
      const hinge = powder ? "lid" : "lidHinge";
      const face = powder ? "mirrorFace" : "face";
      const grip = powder ? "grip" : "baseGrip";
      const joint = reader.joints.find(({ id }) => id === hinge);
      assert.deepEqual(joint?.axes[0]?.range, [0, 120]);
      assert.equal(model.affordances.some(({ id }) => id === "pan"), powder);
      const base = piece("baseFloor", colors.case);
      assertNear(bounds(base, "x").size, 0.08, "outside diameter");
      assertNear(bounds(piece("lidCover", colors.case), "y").high, 0.02, "shut thickness");
      const glass = piece("mirror", colors.glass);
      assertNear(bounds(glass, "x").size, 0.065, "glass clear of the rim");
      assertNear(bounds(glass, "y").size, 0.002, "glass thickness");
      const tab = piece("tab", colors.case);
      assertTriple([bounds(tab, "x").size, bounds(tab, "z").low, bounds(tab, "z").high],
        [0.016, 0.038, 0.045], "tab overlaps two millimetres of rim");
      const middle = bounds(piece("hingeLidLeaf", colors.case), "x");
      const left = bounds(piece("hingeLeftLeaf", colors.case), "x");
      const right = bounds(piece("hingeRightLeaf", colors.case), "x");
      assertTriple([middle.size, left.low - middle.high, middle.low - right.high],
        [0.006, 0.0004, 0.0004], "knuckle and play");
      const leaf = bounds(piece("hingeLidLeaf", colors.case), "z");
      assertNear(leaf.low, -0.0435, "hinge behind the case");
      assertNear(leaf.high, -0.038, "leaf reaches into the rim");
      const closedTab = site("lidTab");
      const hold = site(grip);
      for (const [angle, cos, sin] of [[0, 1, 0], [60, 0.5, Math.sqrt(3) / 2], [120, -0.5, Math.sqrt(3) / 2]] as const) {
        const state = { [hinge]: [angle] };
        const turn = (y: number, z: number) => [
          0, 0.01 + cos * (y - 0.01) + sin * (z - leaf.low),
          leaf.low + cos * (z - leaf.low) - sin * (y - 0.01),
        ] as const;
        assertTriple(site(face, state), turn(0.013, 0), "reflecting face");
        assertTriple(site("lidTab", state), turn(closedTab[1], closedTab[2]), "lifting tab");
        assertTriple(site(grip, state), hold, "fixed grip");
        const pan = piece("pan", colors.pan, state);
        assertTriple([bounds(pan, "x").size, bounds(pan, "y").low, bounds(pan, "y").high],
          [0.065, 0.005, 0.008], "powder beneath the glass");
        if (powder) assertTriple(site("pan", state), [0, 0.008, 0], "top of pan");
        const moving = piece("mirror", colors.glass, state);
        const plane = site(face, state);
        const offsets = moving.map(({ y, z }) => cos * (y - plane[1]) - sin * (z - plane[2]));
        assertNear(Math.min(...offsets), 0, "face lies on the moving glass");
        assertNear(Math.max(...offsets), 0.002, "glass follows the lid");
      }
    };
    if (powder)
      readModelAndPart(Makeup.create({ ...compact, mass: 0.078 }), Makeup.part({ ...compact, kg: 0.078 }), check);
    else
      readModelAndPart(Mirror.create({ ...pocket, mass: 0.078 }), Mirror.part({ ...pocket, kg: 0.078 }), check);
  });

test("wears powder off the compact pan without tinting the mirror or changing the case mass", () => {
  const powder = { r: 0.62, g: 0.34, b: 0.22 };
  const plain = { ...shell, kind: "compactMirror", mass: 0.078 } as const;
  const scene = (coated: boolean) => requireArchetypeFixture(archetypeFamilyCompiler.model.product(
    Makeup.create(coated ? { ...plain, powder } : plain), { type: "scene" },
  ));
  const bare = scene(false);
  const full = scene(true);
  assert.deepEqual(bare.outputs ?? [], []);
  assert.deepEqual(full.body, bare.body);
  const target = full.outputs?.find(({ channel }) => channel === "worn")?.to;
  assert.ok(target?.type === "material");
  const layer = full.materials.find(({ id }) => id === target.material);
  assert.ok(layer);
  const { r, g, b } = layer.baseColor;
  assert.deepEqual({ r, g, b }, powder);
  assert.equal(layer.opacity, 1);
  const painted = full.parts.filter(({ material }) => material === layer.id);
  const pan = full.parts.find(({ name }) => name === "pan");
  assert.ok(pan);
  assert.equal(painted.length, 1);
  assert.deepEqual(painted[0]!.geometry, pan.geometry);
  assert.deepEqual(painted[0]!.transform, pan.transform);
  assert.deepEqual(full.parts.find(({ name }) => name === "mirror"), bare.parts.find(({ name }) => name === "mirror"));
});

const hand = {
  kind: "handMirror", diameter: 0.16, thickness: 0.015, frameWidth: 0.009,
  handleLength: 0.12, handleThickness: 0.01, handleWidth: 0.024,
  build: { bevel: 0.2, back: 0.6, glass: 0.12 }, colors: { frame: "#883413", glass: "#aacfee" },
} as const;

test("recesses a hand mirror in its bevelled frame and centres the grip on the exposed handle", () => {
  readModelAndPart(Mirror.create({ ...hand, mass: 0.21 }), Mirror.part({ ...hand, kg: 0.21 }),
    ({ model, piece, site, reader }) => {
      assertNear(model.properties!.mass, 0.21, "hand mirror");
      assert.equal(reader.joints.length, 0);
      const frame = piece("frame", hand.colors.frame);
      const rim = frame.filter(({ y }) => Math.abs(y) < 1e-9);
      assertTriple([bounds(frame, "x").size, bounds(frame, "y").size, bounds(rim, "x").size],
        [0.16, 0.015, 0.154], "3 mm bevel");
      const glass = piece("glass", hand.colors.glass);
      assertTriple([bounds(glass, "x").size, bounds(glass, "y").low, bounds(glass, "y").high],
        [0.142, 0.009, 0.0108], "glass on backing");
      assertNear(bounds(piece("back", hand.colors.frame), "y").high, 0.009, "back supports glass");
      assertTriple(site("face"), [0, 0.0108, 0], "reflecting face");
      const handle = piece("handle", hand.colors.frame);
      assertTriple([bounds(handle, "x").size, bounds(handle, "y").size, bounds(handle, "z").high],
        [0.024, 0.01, 0.2], "oval handle");
      assertTriple(site("grip"), [0, 0.005, 0.14], "usable handle");
    });
  const narrow = { ...hand, mass: 0.21, frameWidth: 0.005 };
  const slight = prepareArchetype(Mirror.create({ ...narrow, build: { ...hand.build, bevel: 0.1 } }));
  assertNear(slight.affordance("face").width!, 0.15, "a shallow bevel leaves the narrower frame usable");
  assertArchetypeFault(Mirror.create(narrow),
    "The frame is wide beside its bevelled edge.");
});
