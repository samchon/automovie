import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { quantity } from "../../internal/authored-measures/quantity";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFireRing as FireRing } from "./AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower as Flower } from "./AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass as Grass } from "./AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub as Shrub } from "./AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent as Tent } from "./AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree as Tree } from "./AutoMovieArchetypeTree";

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
      round: FireRing.part(),
      three: FireRing.part({ plates: 3, diameter: 0.8, wall: 0.01, massKg: 9 }),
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
      ball: Rock.part({ form: "ball", diameter: 0.2, densityKgPerM3: 2500 }),
      slab: Rock.part({ diameter: 0.4, height: 0.1, breadth: 0.3, densityKgPerM3: 2000 }),
      cobble: Rock.part(),
      boulder: Rock.part({ kind: "boulder" }),
      seeded: Rock.part({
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
      daisy: Flower.part({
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
      clump: Grass.part({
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
      box: Shrub.part({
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
      bare: Tree.part({ ...sizes }),
      oak: Tree.part({ ...sizes, branches: 3 }),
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
      assert.deepEqual([...fixture.sites("bare")].sort(), ["bole", "trunk"]);
      assertTriple(fixture.port("bare", "trunk").at, [0, 1.3716, 0.5], "breast height");
      assertTriple(fixture.port("bare", "trunk").out, [0, 0, 1], "breast height");
      assertTriple(fixture.port("bare", "bole").along, [0, 1, 0], "bole");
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
  withParts({ tent: Tent.part({ ...sizes, massKg: 50 }) }, (fixture) => {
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
  readonly bands: Readonly<Record<string, Pick<IAutoMovieModelBand, "minimum" | "maximum"> & Partial<IAutoMovieModelBand>>>;
  readonly units: Readonly<Record<string, AutoMovieModelUnit>>;
  readonly read: Readonly<Record<string, (fixture: IPartFixture, id: string) => number>>;
}

const extent = (axis: "x" | "y" | "z") => (fixture: IPartFixture, id: string): number => {
  const { min, max } = fixture.extent(id);
  return max[axis] - min[axis];
};

const DRAWN: Readonly<Record<string, IDrawn>> = {
  tree: {
    part: Tree.part({ height: quantity("height"), dbh: quantity("dbh") }),
    plain: Tree.part(),
    bands: { height: Tree.BANDS.whiteOak.height, dbh: Tree.BANDS.whiteOak.dbh },
    units: { height: "m", dbh: "m" },
    read: {
      height: (fixture, id) => fixture.port(id, "crownTop").at[1],
      dbh: (fixture, id) => 2 * fixture.port(id, "trunk").at[2],
    },
  },
  grass: {
    part: Grass.part({ height: quantity("height"), width: quantity("width") }),
    plain: Grass.part(),
    bands: { height: Grass.BANDS.height, width: Grass.BANDS.width },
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
    part: Shrub.part({ height: quantity("height"), width: quantity("width") }),
    plain: Shrub.part(),
    bands: { height: Shrub.BANDS.height, width: Shrub.BANDS.width },
    units: { height: "m", width: "m" },
    read: { height: (fixture, id) => fixture.extent(id).max.y },
  },
  rock: {
    part: Rock.part({ form: "ball", diameter: quantity("diameter") }),
    plain: Rock.part({ form: "ball" }),
    bands: { diameter: Rock.BANDS.cobble.diameter },
    units: { diameter: "m" },
    read: { diameter: (fixture, id) => fixture.port(id, "top").at[1] },
  },
  tent: {
    part: Tent.part({ base: quantity("base"), door: quantity("door"), doorWidth: quantity("doorWidth") }),
    plain: Tent.part(),
    bands: {
      base: Tent.BANDS.reliefFamily.base,
      door: Tent.BANDS.reliefFamily.door,
      doorWidth: Tent.BANDS.reliefFamily.doorWidth,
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
  A.use(part, {
    draw: {
      family: "nature",
      units,
      unseeded: "midpoint",
      bands: bands as Readonly<Record<string, IAutoMovieModelBand>>,
    },
    ...options,
  });

test("takes the middle and both ends of every drawn size", () => {
  const parts: Record<string, IAutoMoviePartUse> = {};
  for (const [name, drawn] of Object.entries(DRAWN)) {
    parts[name] = drawnUse(drawn);
    parts[`${name}/plain`] = A.use(drawn.plain);
    for (const size of Object.keys(drawn.read))
      for (const end of ["minimum", "maximum"] as const)
        parts[`${name}/${size}/${end}`] = drawnUse(drawn, {
          values: { [size]: drawn.bands[size]![end] },
        });
  }
  withParts(parts, (fixture) => {
    for (const [name, { bands, read }] of Object.entries(DRAWN))
      for (const [size, measure] of Object.entries(read)) {
        const { minimum, maximum } = bands[size]!;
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
  const wrong = A.use(Tree.part({ height: quantity("height") }), {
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
      oak: Tree.part({ branches: 2 }),
      fir: Tree.part({ kind: "douglasFir", colors: { bark: own }, branches: 1 }),
      ring: FireRing.part({ color: own }),
      rock: Rock.part(),
      moss: Rock.part({ color: own }),
      flower: Flower.part(),
      grass: Grass.part(),
      shrub: Shrub.part(),
      tent: Tent.part({ colors: { pegs: own } }),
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
    ring: FireRing.part({ plates: 6 }),
    flower: Flower.part(),
    grass: Grass.part(),
    stone: Rock.part(),
    seededStone: Rock.part({ outline: "0123456789abcdef", diameter: 0.18, height: 0.09, breadth: 0.12 }),
    shrub: Shrub.part(),
    tent: Tent.part(),
    tree: Tree.part({ branches: 2 }),
  };
  withParts(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, A.use(part)],
        [`${name}/high`, A.use(part, { detail: "high" })],
      ]),
    ),
    (fixture) => {
      for (const [name, part] of Object.entries(parts)) {
        assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
        for (const port of Object.keys(part.ports ?? {}))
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
      oak: Tree.part({ height: 26, branches: 2 }),
      fir: Tree.part({ kind: "douglasFir", height: 55, branches: 2 }),
    },
    (fixture) => {
      const read = (id: string) => ({
        pose: fixture.port(id, "branch1Tip", { branch1Bend: 10 }),
        mass: fixture.weigh(id),
      });
      const [oak, fir] = [read("oak"), read("fir")];
      assert.ok(Math.abs(oak.mass.mass - fir.mass.mass) > 1000);
      const grown = Tree.part({ height: 26, branches: 3 });
      const taken = fixture.compiler.parts.update(A.model("oak", A.use(grown)));
      assert.ok(taken.success);
      assert.deepEqual(read("fir"), fir);
      assert.deepEqual(read("oak").pose, oak.pose);
      assert.ok(read("oak").mass.mass > oak.mass.mass);
      assert.equal(fixture.sites("oak").length, fixture.sites("fir").length + 2);
    },
  );
});
