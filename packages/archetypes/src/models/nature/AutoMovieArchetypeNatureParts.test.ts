import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { quantity } from "../../internal/authored-measures/quantity";
import { archetypeRange } from "../../internal/test/archetypes/archetypeRange";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { listPublicNames } from "../../internal/test/part-changes/listPublicNames";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFireRing } from "./AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower } from "./AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "./AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "./AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "./AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent } from "./AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree } from "./AutoMovieArchetypeTree";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-6,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

const withParts = (
  parts: Parameters<typeof openPartFixture>[0],
  check: (fixture: IPartFixture) => void,
): void => {
  const fixture: IPartFixture = openPartFixture(parts);
  try {
    check(fixture);
  } finally {
    fixture.close();
  }
};

test("closes a fire ring of flat plates across their outer faces", () => {
  withParts(
    {
      round: AutoMovieArchetypeFireRing.part(),
      three: AutoMovieArchetypeFireRing.part({ plates: 3, diameter: 0.8, wall: 0.01, massKg: 9 }),
    },
    (fixture) => {
      // 30 in across, 8 in high, 3/16 in thick and 42 lb.
      near(fixture.weigh("round").mass, 19.0508798, "round mass");
      assertTriple(fixture.weigh("round").centre, [0, 0.1016, 0], "round centre", 1e-6);
      assertTriple(fixture.port("round", "edge").at, [0, 0.2032, 0.37861875], "edge");
      assertTriple(fixture.port("round", "fire").at, [0, 0, 0], "fire");
      assert.deepEqual([...fixture.sites("round")].sort(), ["edge", "fire"]);
      // The first of three plates faces +Z at 0.4 m, so its corners are 0.8 m from the axis.
      const { min, max } = fixture.extent("three");
      near(max.z, 0.4, "front plate");
      near(min.z, -0.8, "back corner");
      near(max.x, 0.4 * Math.sqrt(3), "side corner");
      near(fixture.weigh("three").mass, 9, "stated mass");
    },
  );
});

test("weighs a stone by its form and its density", () => {
  withParts(
    {
      ball: AutoMovieArchetypeRock.part({ form: "ball", diameter: 0.2, densityKgPerM3: 2500 }),
      slab: AutoMovieArchetypeRock.part({ diameter: 0.4, height: 0.1, breadth: 0.3, densityKgPerM3: 2000 }),
      cobble: AutoMovieArchetypeRock.part(),
      boulder: AutoMovieArchetypeRock.part({ kind: "boulder" }),
      seeded: AutoMovieArchetypeRock.part({
        kind: "cobble",
        form: "irregular",
        outline: "0123456789abcdef",
        diameter: 0.18,
        height: 0.09,
        breadth: 0.12,
        corners: 11,
        densityKgPerM3: 2700,
      }),
    },
    (fixture) => {
      near(fixture.weigh("ball").mass, 10.471975512, "ball");
      near(fixture.weigh("slab").mass, 24, "slab");
      assertTriple(fixture.weigh("slab").centre, [0, 0.05, 0], "slab centre");
      assertTriple(fixture.port("slab", "side").at, [0, 0.05, 0.15], "slab side");
      assertTriple(fixture.port("slab", "side").out, [0, 0, 1], "slab side");
      assertTriple(fixture.port("ball", "grip").out, [-1, 0, 0], "ball grip");
      // The class of a boulder begins where that of a cobble ends, 4 times as large.
      assertTriple(fixture.port("cobble", "top").at, [0, 0.112, 0], "cobble top");
      assertTriple(fixture.port("boulder", "top").at, [0, 0.448, 0], "boulder top");
      near(fixture.weigh("boulder").mass / fixture.weigh("cobble").mass, 64, "scale");
      near(fixture.extent("cobble").min.y, 0, "cobble foot");
      const seeded = fixture.extent("seeded");
      near(seeded.min.y, 0, "seeded stone foot");
      near(seeded.max.y, 0.09, "seeded stone height");
      near(seeded.max.x - seeded.min.x, 0.18, "seeded stone diameter");
      near(seeded.max.z - seeded.min.z, 0.12, "seeded stone breadth");
      assert.ok(fixture.weigh("seeded").mass > 0, "seeded stone mass");
    },
  );
});

test("bows a flower's stem and carries its bloom", () => {
  withParts(
    {
      daisy: AutoMovieArchetypeFlower.part({
        height: 0.5,
        bloom: 0.04,
        massKg: 0.003,
        form: { tilt: 30, leaves: 4 },
      }),
    },
    (fixture) => {
      const bloom = (values?: Readonly<Record<string, number>>) =>
        fixture.port("daisy", "bloom", values);
      const { sqrt } = Math;
      // The back rim of a bloom that leans 30 degrees stands 0.02 sin 30 over the stem.
      assertTriple(bloom().at, [0, 0.49, 0], "rest");
      assertTriple(bloom().out, [0, sqrt(0.75), 0.5], "rest");
      assertTriple(bloom({ stem: 90 }).at, [0, 0, 0.49], "felled forward");
      assertTriple(bloom({ stem: 90 }).out, [0, -0.5, sqrt(0.75)], "felled forward");
      assertTriple(bloom({ stem: -90 }).at, [0, 0, -0.49], "felled back");
      // Four links of 0.1225 m at 0, 30, 60 and 90 degrees.
      const reach: number = 0.1225 * (1.5 + sqrt(0.75));
      assertTriple(bloom({ stemBend: 30 }).at, [0, reach, reach], "bowed forward");
      assertTriple(bloom({ stemBend: -30 }).at, [0, reach, -reach], "bowed back");
      near(fixture.weigh("daisy").mass, 0.003, "mass");
    },
  );
});

test("leans each blade and culm of a grass clump on its own", () => {
  withParts(
    {
      clump: AutoMovieArchetypeGrass.part({
        height: 1,
        width: 0.6,
        massKg: 0.2,
        form: { crown: 0.2, culms: 4, culmBearing: 0, blades: 3 },
      }),
    },
    (fixture) => {
      const tip = (k: number, values?: Readonly<Record<string, number>>) =>
        fixture.port("clump", `culm${k}Tip`, values).at;
      // Tips over the edge of the clump, a quarter turn apart from +Z toward +X.
      assertTriple(tip(0), [0, 1, 0.3], "first tip");
      assertTriple(tip(1), [0.3, 1, 0], "second tip");
      assertTriple(tip(2), [0, 1, -0.3], "third tip");
      // The culms stand 0.03 m from the axis, half the radius of the crown.
      assertTriple(tip(1, { culm1: 90 }), [0.3, 0, 1], "second felled");
      assertTriple(tip(2, { culm2: -90 }), [0, -0.27, -1.03], "third felled back");
      assertTriple(tip(0, { culm1: 90, blade0: 90 }), [0, 1, 0.3], "first left alone");
      near(fixture.weigh("clump").mass, 0.2, "mass");
    },
  );
});

test("moves one stem of a shrub with its sector of the crown", () => {
  withParts(
    {
      box: AutoMovieArchetypeShrub.part({
        height: 2,
        width: 2,
        massKg: 6,
        form: { stems: 3, crownBase: 0, stemFoot: 0.2, stemHeart: 0.5 },
      }),
    },
    (fixture) => {
      const heart = (k: number, values?: Readonly<Record<string, number>>) =>
        fixture.port("box", `stem${k}Heart`, values).at;
      // The middle stem of three stands behind, the others 60 degrees off the front.
      assertTriple(heart(0), [0.5 * Math.sqrt(0.75), 1, 0.25], "first");
      assertTriple(heart(1), [0, 1, -0.5], "second");
      assertTriple(heart(2), [-0.5 * Math.sqrt(0.75), 1, 0.25], "third");
      assertTriple(heart(1, { stem1: 90 }), [0, 0.3, 0.8], "second leant");
      assertTriple(heart(0, { stem1: 90 }), heart(0), "first left alone");
      const { min, max } = fixture.extent("box");
      near(max.y, 2, "crown top");
      near(min.y, 0, "crown foot", 0.02);
      near(max.x, 1, "crown side", 0.02);
      near(min.x, -1, "crown side", 0.02);
      near(fixture.weigh("box").mass, 6, "mass");
    },
  );
});

test("bends each lower branch of a tree where it leaves the trunk", () => {
  const sizes = {
    height: 20,
    dbh: 1,
    crownBase: 0.5,
    moisture: 0.7,
    divergence: 90,
    branchHeight: 3,
    branchGap: 0.5,
    branchLength: 2,
    branchDiameter: 0.1,
    seatOut: 0.4,
  } as const;
  withParts(
    {
      bare: AutoMovieArchetypeTree.part({ ...sizes }),
      oak: AutoMovieArchetypeTree.part({ ...sizes, branches: 3 }),
    },
    (fixture) => {
      // Jenkins et al. 2003 for a white oak of 100 cm: 9869.507838 kg dry, 0.828534507 of it stem.
      near(fixture.weigh("bare").mass, 16778.163324, "green mass", 1e-3);
      near(
        fixture.weigh("bare").centre[1],
        5 * 0.828534507 + 15 * (1 - 0.828534507),
        "centre of the trunk at 5 m and of the crown at 15 m",
        1e-3,
      );
      assert.deepEqual([...fixture.sites("bare")].sort(), ["trunk"]);
      assertTriple(fixture.port("bare", "trunk").at, [0, 1.3716, 0.5], "breast height");
      assertTriple(fixture.port("bare", "trunk").out, [0, 0, 1], "breast height");
      assertTriple(fixture.port("oak", "bole").along, [0, 1, 0], "bole");
      assertTriple(fixture.port("bare", "crownTop").at, [0, 20, 0], "crown top");
      // Three branches of 0.005 pi m³ at 1020 kg/m³.
      near(
        fixture.weigh("oak").mass - fixture.weigh("bare").mass,
        3 * 1020 * 0.005 * Math.PI,
        "branches",
      );

      const at = (port: string, values?: Readonly<Record<string, number>>) =>
        fixture.port("oak", port, values).at;
      const [sine, cosine] = [
        Math.sin(Math.PI / 10),
        Math.cos(Math.PI / 10),
      ];
      assertTriple(at("branch0Tip"), [0, 3, 2.5], "first tip");
      assertTriple(at("branch1Tip"), [2.5, 3.5, 0], "second tip");
      assertTriple(at("branch2Tip"), [0, 4, -2.5], "third tip");
      assertTriple(at("branch1Tip", { branch1Bend: 18 }), [0.5 + 2 * cosine, 3.5 - 2 * sine, 0], "second down");
      assertTriple(at("branch1Tip", { branch1Bend: -18 }), [0.5 + 2 * cosine, 3.5 + 2 * sine, 0], "second up");
      assertTriple(at("branch2Tip", { branch2Bend: 18 }), [0, 4 - 2 * sine, -0.5 - 2 * cosine], "third down");
      assertTriple(at("branch0Tip", { branch1Bend: 18 }), [0, 3, 2.5], "first left alone");
      // The sites ride the branch: its middle, and a seat 0.4 m out on its top.
      assertTriple(at("branch1"), [1.5, 3.5, 0], "second middle");
      assertTriple(fixture.port("oak", "branch1").along, [1, 0, 0], "second middle");
      assertTriple(at("branch1", { branch1Bend: 18 }), [0.5 + cosine, 3.5 - sine, 0], "second middle down");
      assertTriple(at("seat1"), [0.9, 3.55, 0], "second seat");
      assertTriple(fixture.port("oak", "seat1").out, [0, 1, 0], "second seat");
    },
  );
});

test("draws each flap of a tent across its half of the door", () => {
  const sizes = { width: 4, base: 6.6, wall: 1.25, centre: 2.2, ridge: 4, door: 1.4, doorWidth: 1.3, canvas: 0.001 } as const;
  withParts({ tent: AutoMovieArchetypeTent.part({ ...sizes, massKg: 50 }) }, (fixture) => {
    near(fixture.weigh("tent").mass, 50, "mass");
    const { min, max } = fixture.extent("tent");
    near(min.y, 0, "ground");
    near(max.y, 2.2, "ridge", 0.002);
    near(max.z, 3.3, "vestibule", 0.002);
    near(min.z, -3.3, "vestibule", 0.002);
    // The pegs stand as far from a wall as it is high.
    near(max.x, 3.25, "pegs", 0.006);
    for (const [end, z] of [["front", 1], ["back", -1]] as const) {
      const door = fixture.port("tent", `${end}Door`).at;
      assertTriple(door, [0, 0, 3.3 * z], `${end} door`);
      for (const [side, x] of [["Left", 1], ["Right", -1]] as const) {
        const flap: string = `${end}${side}Flap`;
        const edge = (angle: number) =>
          fixture.port("tent", `${flap}Edge`, { [flap]: angle }).at;
        // Open along the way in, half a door deep; shut, the free edge is in the middle.
        assertTriple(edge(0), [0.6505 * x, 0.7, (3.299 - 0.65) * z], `${flap} open`);
        assertTriple(edge(90), [0, 0.7, (3.299 - 0.0005) * z], `${flap} shut`);
        // The seam stays at the jamb, but for half the cloth, and turns to face its side.
        const seam = (angle: number) =>
          fixture.port("tent", `${flap}Seam`, { [flap]: angle });
        assertTriple(seam(0).at, [0.6505 * x, 0.7, 3.299 * z], `${flap} seam open`);
        assertTriple(seam(0).out, [0, 0, z], `${flap} seam open`);
        assertTriple(seam(0).along, [0, 1, 0], `${flap} seam open`);
        assertTriple(seam(90).at, [0.65 * x, 0.7, (3.299 - 0.0005) * z], `${flap} seam shut`);
        assertTriple(seam(90).out, [x, 0, 0], `${flap} seam shut`);
      }
    }
  });
});

/** A family with sizes left to the draw, and where its highest named point or its extent tells them. */
interface IDrawn {
  readonly part: IAutoMoviePartAssembly;
  readonly plain: IAutoMoviePartAssembly;
  readonly bands: Readonly<Record<string, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>;
  readonly units: Readonly<Record<string, AutoMovieModelUnit>>;
  readonly read: Readonly<Record<string, (fixture: IPartFixture, id: string) => number>>;
}

const extent = (axis: "x" | "y" | "z") => (fixture: IPartFixture, id: string): number => {
  const { min, max } = fixture.extent(id);
  return max[axis] - min[axis];
};

const DRAWN: Readonly<Record<string, IDrawn>> = {
  tree: {
    part: AutoMovieArchetypeTree.part({ height: quantity("height"), dbh: quantity("dbh") }),
    plain: AutoMovieArchetypeTree.part(),
    bands: { height: AutoMovieArchetypeTree.BANDS.whiteOak.height, dbh: AutoMovieArchetypeTree.BANDS.whiteOak.dbh },
    units: { height: "m", dbh: "m" },
    read: {
      height: (fixture, id) => fixture.port(id, "crownTop").at[1],
      dbh: (fixture, id) => 2 * fixture.port(id, "trunk").at[2],
    },
  },
  grass: {
    part: AutoMovieArchetypeGrass.part({ height: quantity("height"), width: quantity("width") }),
    plain: AutoMovieArchetypeGrass.part(),
    bands: { height: AutoMovieArchetypeGrass.BANDS.height, width: AutoMovieArchetypeGrass.BANDS.width },
    units: { height: "m", width: "m" },
    read: {
      height: (fixture, id) => fixture.port(id, "culm0Tip").at[1],
      width: (fixture, id) => {
        const [x, , z] = fixture.port(id, "culm0Tip").at;
        return 2 * Math.sqrt(x * x + z * z);
      },
    },
  },
  shrub: {
    part: AutoMovieArchetypeShrub.part({ height: quantity("height"), width: quantity("width") }),
    plain: AutoMovieArchetypeShrub.part(),
    bands: { height: AutoMovieArchetypeShrub.BANDS.height, width: AutoMovieArchetypeShrub.BANDS.width },
    units: { height: "m", width: "m" },
    read: { height: (fixture, id) => fixture.extent(id).max.y },
  },
  rock: {
    part: AutoMovieArchetypeRock.part({ form: "ball", diameter: quantity("diameter") }),
    plain: AutoMovieArchetypeRock.part({ form: "ball" }),
    bands: { diameter: AutoMovieArchetypeRock.BANDS.cobble.diameter },
    units: { diameter: "m" },
    read: { diameter: (fixture, id) => fixture.port(id, "top").at[1] },
  },
  tent: {
    part: AutoMovieArchetypeTent.part({ base: quantity("base"), door: quantity("door"), doorWidth: quantity("doorWidth") }),
    plain: AutoMovieArchetypeTent.part(),
    bands: {
      base: AutoMovieArchetypeTent.BANDS.reliefFamily.base,
      door: AutoMovieArchetypeTent.BANDS.reliefFamily.door,
      doorWidth: AutoMovieArchetypeTent.BANDS.reliefFamily.doorWidth,
    },
    units: { base: "m", door: "m", doorWidth: "m" },
    read: {
      base: extent("z"),
      door: (fixture, id) => 2 * fixture.port(id, "frontLeftFlapEdge").at[1],
    },
  },
};

const drawnUse = (
  { part, bands, units }: IDrawn,
  options: Partial<IAutoMoviePartUse> = {},
): IAutoMoviePartUse =>
  AutoMovieArchetypePart.use(part, {
    draw: {
      family: "nature",
      units,
      unseeded: "midpoint",
      bands,
    },
    ...options,
  });

test("takes the middle and both ends of every drawn size", () => {
  const parts: Record<string, IAutoMoviePartUse> = {};
  for (const [name, drawn] of Object.entries(DRAWN)) {
    parts[name] = drawnUse(drawn);
    parts[`${name}/plain`] = AutoMovieArchetypePart.use(drawn.plain);
    for (const size of Object.keys(drawn.read))
      for (const end of ["minimum", "maximum"] as const)
        parts[`${name}/${size}/${end}`] = drawnUse(drawn, {
          values: { [size]: archetypeRange(drawn.bands[size]!)[end] },
        });
  }
  withParts(parts, (fixture) => {
    for (const [name, { bands, read }] of Object.entries(DRAWN))
      for (const [size, measure] of Object.entries(read)) {
        const { minimum, maximum } = archetypeRange(bands[size]!);
        const middle: number = measure(fixture, name);
        near(middle, (minimum + maximum) / 2, `${name} ${size} middle`, 2e-3);
        near(middle, measure(fixture, `${name}/plain`), `${name} ${size} without a draw`);
        near(measure(fixture, `${name}/${size}/minimum`), minimum, `${name} ${size} least`, 2e-3);
        near(measure(fixture, `${name}/${size}/maximum`), maximum, `${name} ${size} most`, 2e-3);
        // Nothing else of the family follows the one size.
        for (const [other, beside] of Object.entries(read))
          if (other !== size)
            near(beside(fixture, `${name}/${size}/maximum`), beside(fixture, name), `${name} ${other} beside ${size}`);
      }
  });
});

test("refuses a size of a tree in another unit", () => {
  const wrong = AutoMovieArchetypePart.use(AutoMovieArchetypeTree.part({ height: quantity("height") }), {
    draw: {
      family: "nature",
      units: { height: "kg" },
      bands: {
        height: AutoMovieArchetypeBand.value("kg", 26, {
          type: "estimate",
          reason: "a mass bound as the height of the oak",
        }),
      },
    },
  });
  refusePart(wrong, /unit m, received kg/);
});

test("colors every piece of a natural thing or a tent", () => {
  const own: string = "#0a141e";
  withParts(
    {
      oak: AutoMovieArchetypeTree.part({ branches: 2 }),
      fir: AutoMovieArchetypeTree.part({ kind: "douglasFir", colors: { bark: own }, branches: 1 }),
      ring: AutoMovieArchetypeFireRing.part({ color: own }),
      rock: AutoMovieArchetypeRock.part(),
      moss: AutoMovieArchetypeRock.part({ color: own }),
      flower: AutoMovieArchetypeFlower.part(),
      grass: AutoMovieArchetypeGrass.part(),
      shrub: AutoMovieArchetypeShrub.part(),
      tent: AutoMovieArchetypeTent.part({ colors: { pegs: own } }),
    },
    (fixture) => {
      const paint = (id: string) => tallyPartColors(fixture, id);
      // Trunk, leader, four roots, twelve limbs and the posed branches in bark.
      // The twelve leaf clusters and the invisible crown collider share the leaf colour.
      assert.deepEqual(paint("oak"), { "#6b4a2b": 20, "#4f6b3a": 13 });
      assert.deepEqual(paint("fir"), { [own]: 19, "#35503a": 13 });
      assert.deepEqual(paint("ring"), { [own]: 1 });
      assert.deepEqual(paint("rock"), { "#7d7a74": 1 });
      assert.deepEqual(paint("moss"), { [own]: 1 });
      const tent = paint("tent");
      assert.ok(tent[own]! > 0 && tent["#c9c2a8"]! > 0 && tent["#6d7468"]! > 0, "tent");
      for (const id of ["flower", "grass", "shrub", "tent"])
        assert.equal(paint(id).none, undefined, id);
    },
  );
});

test("keeps every mass and place in high detail", () => {
  const parts: Readonly<Record<string, IAutoMoviePartAssembly>> = {
    ring: AutoMovieArchetypeFireRing.part({ plates: 6 }),
    flower: AutoMovieArchetypeFlower.part(),
    grass: AutoMovieArchetypeGrass.part(),
    stone: AutoMovieArchetypeRock.part(),
    seededStone: AutoMovieArchetypeRock.part({ outline: "0123456789abcdef", diameter: 0.18, height: 0.09, breadth: 0.12 }),
    shrub: AutoMovieArchetypeShrub.part(),
    tent: AutoMovieArchetypeTent.part(),
    tree: AutoMovieArchetypeTree.part({ branches: 2 }),
  };
  withParts(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, AutoMovieArchetypePart.use(part)],
        [`${name}/high`, AutoMovieArchetypePart.use(part, { detail: "high" })],
      ]),
    ),
    (fixture) => {
      for (const [name, part] of Object.entries(parts)) {
        assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
        for (const port of listPublicNames(part, "ports"))
          assert.deepEqual(fixture.port(`${name}/high`, port), fixture.port(name, port), `${name} ${port}`);
      }
      // The drawn end of the roof closes between the ridge and the outer door, not beyond it.
      const [low, high] = ["tent", "tent/high"].map((id) => fixture.extent(id));
      near(high!.max.z, low!.max.z, "drawn front", 2e-3);
      near(high!.min.z, low!.min.z, "drawn back", 2e-3);
      near(high!.max.y, low!.max.y, "drawn ridge", 2e-3);
    },
  );
});

test("leaves the other tree as it stands when one takes another branch", () => {
  withParts(
    {
      oak: AutoMovieArchetypeTree.part({ height: 26, branches: 2 }),
      fir: AutoMovieArchetypeTree.part({ kind: "douglasFir", height: 55, branches: 2 }),
    },
    (fixture) => {
      const read = (id: string) => ({
        pose: fixture.port(id, "branch1Tip", { branch1Bend: 10 }),
        mass: fixture.weigh(id),
      });
      const [oak, fir] = [read("oak"), read("fir")];
      assert.ok(Math.abs(oak.mass.mass - fir.mass.mass) > 1000);
      const grown = AutoMovieArchetypeTree.part({ height: 26, branches: 3 });
      const taken = fixture.compiler.parts.update(AutoMovieArchetypePart.model("oak", AutoMovieArchetypePart.use(grown)));
      assert.ok(taken.success);
      assert.deepEqual(read("fir"), fir);
      assert.deepEqual(read("oak").pose, oak.pose);
      assert.ok(read("oak").mass.mass > oak.mass.mass);
      assert.equal(fixture.sites("oak").length, fixture.sites("fir").length + 2);
    },
  );
});

test("a grass specimen puts its blade between the stalks and turns the culm fan separately", () => {
  const sizes = { height: 1, width: 0.6, blade: 0.22, bladeWidth: 0.014 };
  const form = {
    crown: 0.2, blades: 1, bladeLean: 0, bladeThickness: 0.001,
    culms: 2, culmBearing: 90, culmRadius: 0.003, racemeRadius: 0.008, raceme: 0.2,
  };
  const colors = { blade: "#53a747", culm: "#724712", raceme: "#ebbe87" };
  const specimen = { ...sizes, source: "specimen", mass: 0.24, form, colors } as const;
  const declaration = AutoMovieArchetypeGrass.create(specimen);
  const model = prepareArchetype(declaration);
  const detail = assertArchetypeDetail(declaration, AutoMovieArchetypeGrass.create({ ...specimen, detail: "high" }));
  assert.ok(detail.drawn.has("blade-0"));
  near(detail.dimensions.mass!, 0.24, "grass mass");
  for (const color of Object.values(colors))
    assert.ok(model.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  const blade = model.site("blade0");
  near(blade.x, 0, "blade centre");
  near(blade.z, -0.06, "half a pitch from the front", 0.001);
  const first = model.site("culm0");
  near(first.x, 0.03, "culm foot");
  near(first.z, 0, "culm bearing");
  const grass = AutoMovieArchetypeGrass.part({ ...sizes, massKg: 0.24, form, colors, material: "straw" });
  withParts({ grass }, (fixture) => {
    near(fixture.weigh("grass").mass, 0.24, "mass");
    assertTriple(fixture.port("grass", "culm0Tip").at, [0.3, 1, 0], "east");
    assertTriple(fixture.port("grass", "culm1Tip").at, [-0.3, 1, 0], "west");
    const solids = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "grass" }, { type: "solids" },
    ));
    const cells = Object.values(solids).flat();
    assert.ok(cells.length >= 5);
    assert.ok(cells.every(({ material }) => material === "straw"));
    const painted = tallyPartColors(fixture, "grass");
    assert.equal(painted[colors.blade], 1);
    assert.equal(painted[colors.culm], 2);
    assert.equal(painted[colors.raceme], 2);
  });
  readPartPieces(grass, (extent) => {
    const { x, y, z } = extent("blade");
    near(x.size, 0.014, "width");
    near(y.size, 0.22, "length");
    near(z.size, 0.001, "thickness");
    near(z.high, -0.0595, "front face");
    near(extent("culm0/culm").z.size, 0.006, "stalk diameter");
    near(extent("culm0/raceme").z.size, 0.016, "raceme diameter");
    const stalk = extent("culm0/culm");
    const raceme = extent("culm0/raceme");
    // The stalk axis covers four fifths of the 1 m rise and 0.27 m run.
    near((stalk.y.low + stalk.y.high) / 2, 0.4, "stalk centre");
    near((raceme.y.low + raceme.y.high) / 2, 0.9, "raceme centre");
    near((raceme.x.low + raceme.x.high) / 2, 0.273, "raceme bearing");
  });
});

test("a turned planter carries the flower and the numbered culm through a lift", () => {
  const flower = AutoMovieArchetypeFlower.part({ height: 0.4, form: { tilt: 0, leaves: 1 }, massKg: 0.01 });
  const grass = AutoMovieArchetypeGrass.part({
    height: 0.6, width: 0.2, massKg: 0.25, form: { blades: 2, culms: 2, culmBearing: 0 },
  });
  const pot = AutoMovieArchetypePart.assemble({
    base: "rim",
    uses: {
      rim: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { accepts: "base", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } },
        left: { accepts: "support", frame: { xyz: [0.2, 0, 0], xyzw: [0, 0, 0, 1] } },
        right: { accepts: "support", frame: { xyz: [-0.2, 0, 0], xyzw: [0, 0, 0, 1] } },
      })),
      flower: AutoMovieArchetypePart.use(flower),
      grass: AutoMovieArchetypePart.use(grass),
    },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rim", "left"), AutoMovieArchetypePart.ref("flower", "base")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rim", "right"), AutoMovieArchetypePart.ref("grass", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("rim", "base"),
      bloom: AutoMovieArchetypePart.ref("flower", "bloom"),
      tip: AutoMovieArchetypePart.ref("grass", "culm1Tip"),
    },
    controls: { lean: AutoMovieArchetypePart.ref("flower", "stem"), wind: AutoMovieArchetypePart.ref("grass", "culm1") },
  });
  const lifted = (socket: string) => AutoMovieArchetypePart.assemble({
    base: "stand",
    uses: {
      stand: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        shelf: { accepts: "support", frame: { type: "turns", xyz: [1, 2, 3], turns: [{ axis: "y", degrees: 90 }] } },
      })),
      pot: AutoMovieArchetypePart.use(pot),
    },
    joins: { lift: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("stand", socket), AutoMovieArchetypePart.ref("pot", "base"), [0, 0.2]) },
    ports: { bloom: AutoMovieArchetypePart.ref("pot", "bloom"), tip: AutoMovieArchetypePart.ref("pot", "tip") },
    controls: { lift: { joint: "lift" }, lean: AutoMovieArchetypePart.ref("pot", "lean"), wind: AutoMovieArchetypePart.ref("pot", "wind") },
  });
  const planter = lifted("shelf");
  withParts({ flower, grass, planter, high: AutoMovieArchetypePart.use(planter, { detail: "high" }) }, (fixture) => {
    near(fixture.weigh("planter").mass, 0.26, "combined mass");
    for (const [lift, lean, wind] of [[0, -90, 90], [0.1, 30, -45], [0.2, 90, -90]] as const) {
      const local = [
        ["bloom", 0.2, fixture.port("flower", "bloom", { stem: lean })],
        ["tip", -0.2, fixture.port("grass", "culm1Tip", { culm1: wind })],
      ] as const;
      for (const [key, offset, { at: [x, y, z], out: [i, j, k] }] of local) {
        const state = { lift, lean, wind };
        const moved = fixture.port("planter", key, state);
        assertTriple(moved.at, [1 + z, 2 + y + lift, 3 - offset - x], key);
        assertTriple(moved.out, [k, j, -i], key);
        assert.deepEqual(fixture.port("high", key, state), moved);
      }
    }
  });
  withParts({ broken: lifted("missingShelf") }, ({ compiler }) => {
    const result = compiler.model.compile({ target: "part-model", id: "broken" });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ segments, value, reason }) =>
      segments.includes("lift") && (value === "missingShelf" || reason.includes("missingShelf"))));
  });
});

test("a blade leans from its crown independently of the culms", () => {
  const blade = AutoMovieArchetypeGrass.part({
    blade: 0.22, bladeWidth: 0.014, width: 0.6,
    form: { blades: 1, culms: 0, bladeThickness: 0.001, bladeLean: 30, crown: 0.2 },
  });
  const culm = AutoMovieArchetypeGrass.part({ form: { blades: 0, culms: 1, culmBearing: 0 }, width: 0.6, height: 1 });
  withParts({ blade, culm }, (fixture) => {
    near(fixture.weigh("blade").mass, 0.2445, "blade alone");
    near(fixture.weigh("culm").mass, 0.2445, "culm alone");
    assertTriple(fixture.port("culm", "culm0Tip").at, [0, 1, 0.3], "single stalk");
  });
  readPartPieces(blade, (extent) => {
    const rest = extent("blade0");
    near(rest.y.size, 0.22 * Math.sqrt(0.75) + 0.0005, "inclined blade height");
    near(rest.z.size, 0.11 + 0.001 * Math.sqrt(0.75), "inclined blade depth");
    const raised = extent("blade0", { blade0: 30 });
    near(raised.y.size, 0.22, "upright blade");
    near(raised.z.low, -0.0605, "back of the crown");
    near(raised.z.high, -0.0595, "front of the crown");
  });
});

test("a rejected plant count leaves the other growth and its mass intact", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [field, part, present, missing, mass] of [
      ["leaves", AutoMovieArchetypeFlower.part({ form: { leaves: 1.5 } }), "stem0", "leaf0", 0.00213],
      ["blades", AutoMovieArchetypeGrass.part({ form: { blades: 1.5, culms: 1 } }), "culm0", "blade0", 0.2445],
      ["culms", AutoMovieArchetypeGrass.part({ form: { blades: 1, culms: 1.5 } }), "blade0", "culm0", 0.2445],
    ] as const) {
      const product = readPartProducts(compiler, part);
      assert.ok(product.errors.some(({ kind, path, value }) =>
        kind === "range" && value === 1.5 && path.endsWith("." + field)), field);
      const ids = Object.keys(product.solids!);
      assert.ok(ids.some((id) => id.includes(present)), present);
      assert.ok(!ids.some((id) => id.includes(missing)), missing);
      near(product.weight!.mass, mass, field);
    }
    const empty = readPartProducts(compiler, AutoMovieArchetypeGrass.part({ form: { blades: 0, culms: 0 } }));
    assert.deepEqual(empty.errors, []);
    assert.deepEqual(empty.solids, {});
    assert.equal(empty.weight, null);
  } finally {
    compiler.close();
  }
});

test("only the first stalk or stem link takes the author's high-detail drawing", () => {
  const drawing = {
    type: "finish",
    unit: "x",
    bodies: [{
      form: { type: "turned", axis: "y", meridian: [[0.6, 0], [1, 0.1], [1, 0.9], [0.6, 1]] },
    }],
  } as const;
  const grass = { form: { blades: 0, culms: 2 }, material: "straw" };
  const flower = { form: { leaves: 2 }, material: "silk" };
  for (const [stock, custom, first, second] of [
    [AutoMovieArchetypeGrass.part(grass), AutoMovieArchetypeGrass.part({ ...grass, drawing }), "culm0/culm", "culm1/culm"],
    [AutoMovieArchetypeFlower.part(flower), AutoMovieArchetypeFlower.part({ ...flower, drawing }), "stem0/stem", "stem1/stem"],
  ] as const) {
    assertPartDualDetail({ custom });
    withParts({
      stock, custom, high: AutoMovieArchetypePart.use(custom, { detail: "high" }), plain: AutoMovieArchetypePart.use(stock, { detail: "high" }),
    }, (fixture) => {
      const geometry = (id: string, piece: string) => {
        const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
        const pieces = appearance.parts.filter((part) => part.id.includes(piece));
        assert.ok(pieces.length, piece);
        return pieces.map((part) => part.geometry);
      };
      assert.deepEqual(geometry("stock", first), geometry("custom", first));
      assert.notDeepEqual(geometry("plain", first), geometry("high", first));
      assert.deepEqual(geometry("plain", second), geometry("high", second));
      assert.deepEqual(fixture.weigh("custom"), fixture.weigh("stock"));
    });
  }
});

test("a flower keeps the roots of its shaped leaves fixed as the bloom moves", () => {
  const sizes = { height: 0.6, bloom: 0.08, leaf: 0.16 };
  const form = {
    leaves: 2, leafWidth: 0.25, leafThickness: 0.002, leafWidest: 0.4, leafRise: 0,
    stemRadius: 0.002, disc: 0.5, discThickness: 0.004, rayThickness: 0.002, tilt: 0,
  };
  const colors = { stem: "#284434", leaf: "#518440", disc: "#bf6b2a", rays: "#ffd25a" };
  const specimen = { ...sizes, source: "specimen", form, colors, mass: 0.01 } as const;
  const model = AutoMovieArchetypeFlower.create(specimen);
  const detail = assertArchetypeDetail(model, AutoMovieArchetypeFlower.create({ ...specimen, detail: "high" }));
  assert.ok(detail.drawn.has("disc"));
  near(detail.dimensions.mass!, 0.01, "live mass");
  const plant = prepareArchetype(model);
  for (const color of Object.values(colors))
    assert.ok(plant.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  const flower = AutoMovieArchetypeFlower.part({ ...sizes, form, colors, material: "silk", massKg: 0.01 });
  withParts({ flower }, (fixture) => {
    const painted = tallyPartColors(fixture, "flower");
    assert.equal(painted[colors.stem], 4);
    assert.equal(painted[colors.leaf], 2);
    assert.equal(painted[colors.disc], 1);
    assert.equal(painted[colors.rays], 1);
    const pieces = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "flower" }, { type: "solids" },
    ));
    for (const [name, cells] of Object.entries(pieces)) {
      const matter = name.includes("/disc") ? "plant" : name.includes("/rays") ? "petal" : "silk";
      assert.ok(cells.every(({ material }) => material === matter), name);
    }
    assertTriple(fixture.port("flower", "bloom").at, [0, 0.6, 0], "upright");
    assertTriple(fixture.port("flower", "bloom", { stem: 90 }).at, [0, 0, 0.6], "lean");
  });
  readPartPieces(flower, (extent, points) => {
    near(extent("stem0").x.size, 0.004, "stem diameter");
    near(extent("rays").y.size, 0.002, "ray thickness");
    near(extent("disc").x.size, 0.04, "disc width");
    near(extent("disc").y.size, 0.004, "disc thickness");
    const leaf = extent("leaf0");
    near(leaf.y.size, 0.002, "leaf thickness");
    near(leaf.z.high, 0.16, "leaf tip");
    near(extent("leaf1").z.low, -0.16, "opposite tip");
    assert.ok(points("leaf0").some(([x, , z]) => Math.abs(x - 0.02) < 1e-9 && Math.abs(z - 0.064) < 1e-9));
    for (const name of ["leaf0", "leaf1"])
      for (const turn of [-1, 1])
        assert.deepEqual(extent(name, { stem: turn * 90, stemBend: turn * 30 }), extent(name));
  });
});

test.each([0, 1])("keeps the broad end of a leaf at station %i", (leafWidest) => {
  const flower = AutoMovieArchetypeFlower.part({
    leaf: 0.16, form: { leaves: 1, leafWidth: 0.25, leafRise: 0, leafWidest },
  });
  assertPartDualDetail({ flower });
  readPartPieces(flower, (_, points) => {
    const corners = points("leaf0").filter(([x]) => Math.abs(x) > 0.019);
    assert.ok(corners.length >= 4);
    for (const [, , z] of corners) near(z, 0.16 * leafWidest, "broad end");
  }, "high");
});

test("four shrub stems stand midway through their sectors and carry the crown independently", () => {
  const sizes = { height: 2, width: 2 };
  const form = { stems: 4, crownBase: 0.2, stemFoot: 0.2, stemHeart: 0.5, stemRadius: 0.01 };
  const specimen = { ...sizes, form, source: "specimen", mass: 8 } as const;
  const model = prepareArchetype(AutoMovieArchetypeShrub.create(specimen));
  const shrub = AutoMovieArchetypeShrub.part({ ...sizes, form, massKg: 8, colors: { stem: "#712c20" } });
  withParts({ shrub }, (fixture) => {
    const foot = 0.2 * Math.SQRT1_2;
    const heart = 0.5 * Math.SQRT1_2;
    for (const [k, x, z] of [[0, 1, 1], [1, 1, -1], [2, -1, -1], [3, -1, 1]] as const) {
      const origin = model.site(`stem${k}`);
      assertTriple([origin.x, origin.y, origin.z], [x * foot, 0, z * foot], "stem foot");
      assertTriple(fixture.port("shrub", `stem${k}Heart`).at, [x * heart, 1.2, z * heart], "heart");
    }
    const other = fixture.port("shrub", "stem2Heart", { stem0: 45 });
    assertTriple(other.at, [-heart, 1.2, -heart], "opposite heart");
    near(fixture.weigh("shrub").mass, 8, "crown and stems");
    assert.equal(tallyPartColors(fixture, "shrub")["#712c20"], 4);
  });
});

test("a leafless flower keeps its tilted bloom and the same mass through a half bow", () => {
  const sizes = { height: 0.6, bloom: 0.08, leaf: 0.16 };
  const form = { tilt: 30, leafRise: 0, leafWidth: 0.25, leafWidest: 0.4, leaves: 1 };
  const colors = { leaf: "#135922" };
  const plant = { ...sizes, form, colors, massKg: 0.01 };
  const leaf = AutoMovieArchetypeFlower.part(plant);
  const raised = AutoMovieArchetypeFlower.part({ ...plant, form: { ...form, leafRise: 30 } });
  readPartPieces(raised, (extent) => {
    near(extent("leaf0").y.high, 0.08, "raised leaf");
    near(extent("leaf0").z.high, 0.16 * Math.sqrt(0.75), "foreshortened leaf");
  });
  const bare = AutoMovieArchetypeFlower.part({ ...plant, form: { ...form, leaves: 0 } });
  withParts({ bare, leaf }, (fixture) => {
    assert.equal(tallyPartColors(fixture, "leaf")[colors.leaf], 1);
    assert.equal(tallyPartColors(fixture, "bare")[colors.leaf], undefined);
    for (const id of ["leaf", "bare"]) {
      near(fixture.weigh(id).mass, 0.01, "stated mass");
      assertTriple(fixture.port(id, "bloom").at, [0, 0.58, 0], "bloom");
      const bowed = fixture.port(id, "bloom", { stemBend: 15 });
      assertTriple(bowed.out, [0, Math.cos(5 * Math.PI / 12), Math.sin(5 * Math.PI / 12)], "bloom normal");
    }
  });
  readPartPieces(leaf, (extent) => {
    const { x, z } = extent("leaf0");
    near(x.size, 0.04, "leaf width");
    near(z.size, 0.16, "leaf length");
  });
});

test("the tent's ridge sits one pole radius below both roof slopes and the guys end on the pegs", () => {
  const sizes = {
    width: 4, base: 6.6, wall: 1.2, centre: 2.4, ridge: 4, door: 1.4, doorWidth: 1.3,
    canvas: 0.001, endWidth: 2.2, cabinWidth: 3.6, cabinLength: 3.8, cabinCentre: 1.95,
    cabinWall: 1, innerWidth: 1.1, innerHeight: 1.3,
  };
  const build = { pole: 0.02, line: 0.003, reach: 0.75, peg: { radius: 0.006, stands: 0.09 } };
  const specimen = { ...sizes, kind: "reliefFamily", build, source: "specimen", mass: 55 } as const;
  const model = prepareArchetype(AutoMovieArchetypeTent.create(specimen));
  const detail = assertArchetypeDetail(AutoMovieArchetypeTent.create(specimen), AutoMovieArchetypeTent.create({ ...specimen, detail: "high" }));
  assert.ok(detail.drawn.has("pegFrontLeft"));
  const tent = AutoMovieArchetypeTent.part({ ...sizes, build, massKg: 55, colors: { pegs: "#4a6480" } });
  withParts({ tent }, (fixture) => {
    near(fixture.weigh("tent").mass, 55, "tent mass");
    assertTriple(fixture.port("tent", "inside").at, [0, 0.001, 0], "groundsheet");
    for (const [door, z] of [["frontInnerDoor", 1.9], ["backInnerDoor", -1.9]] as const) {
      near(model.site(door).z, z, door);
      assertTriple(fixture.port("tent", door).at, [0, 0, z], door);
    }
    assert.equal(tallyPartColors(fixture, "tent")["#4a6480"], 6);
  });
  readPartPieces(tent, (extent) => {
    const pole = extent("poleRidge");
    near(2.4 - (pole.y.low + pole.y.high) / 2, 0.02 * Math.hypot(2, 1.2) / 2, "ridge drop");
    near(pole.z.size, 4, "ridge length");
    const peg = extent("pegFrontLeft");
    near(peg.y.high, 0.09, "head height");
    near(peg.x.high, 2.906, "peg outer face");
    near(peg.z.high, 2.006, "front guy");
  });
});
