import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll } from "vitest";
import { listArchetypeFaults } from "./internal/listArchetypeFaults";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const rounded = (values: object) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      Math.round((value as number) * 1e6) / 1e6,
    ]),
  );

/** The volume inside a closed skin, a tetrahedron to the origin per triangle. */
function closedVolume(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
): number {
  const count: number = indices?.length ?? positions.length / 3;
  const corner = (at: number): [number, number, number] => {
    const from: number = 3 * (indices?.[at] ?? at);
    return [positions[from]!, positions[from + 1]!, positions[from + 2]!];
  };
  let volume: number = 0;
  for (let at: number = 0; at < count; at += 3) {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = [
      corner(at),
      corner(at + 1),
      corner(at + 2),
    ];
    volume +=
      (ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)) /
      6;
  }
  return volume;
}

describe("a plant drawn within its species' bands", (): void => {
  const compiler = new AutoMovieCompiler();
  afterAll(() => compiler.close());
  const location = {
    file: "src/executable/cases/natureModels.test.ts",
    line: 25,
    column: 18,
  } as const;

  // NC State's extension pages, Stutz et al. and Go Botany give the bands.
  test("admits its species' band middles and hinges each stem a quarter turn either way", (): void => {
    for (const [declaration, dimensions, hinges] of [
      [
        AutoMovieArchetypeFlower.create({
          location,
          height: 0.6096,
          bloom: 0.0381,
          leaf: 0.1143,
          mass: 0.00213,
        }),
        // The compiler also publishes what it reads from the bloom and its tilt.
        {
          height: 0.6096,
          bloom: 0.0381,
          leaf: 0.1143,
          mass: 0.00213,
          tilt: 45,
          radius: 0.01905,
          incline: 45,
          rise: 0.01347,
        },
        ["stem"],
      ],
      [
        AutoMovieArchetypeGrass.create({
          location,
          height: 0.9144,
          width: 0.6858,
          blade: 0.27,
          bladeWidth: 0.00525,
          mass: 0.2445,
        }),
        {
          height: 0.9144,
          width: 0.6858,
          blade: 0.27,
          bladeWidth: 0.00525,
          mass: 0.2445,
        },
        ["culm0", "culm1", "culm2", "culm3", "culm4"],
      ],
      [
        AutoMovieArchetypeShrub.create({
          location,
          height: 3.81,
          width: 3.048,
          mass: 7.4,
        }),
        { height: 3.81, width: 3.048, mass: 7.4 },
        ["stem0", "stem1", "stem2"],
      ],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(declaration),
      );
      const plant = publication.model;
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, {
          tables: ["pose"],
          sites: plant.affordances.map(({ id }) => id),
        }),
      );
      assert.deepEqual(rounded(plant.dimensions), dimensions);
      const found = plant.affordances.filter(({ kind }) => kind === "hinge");
      assert.deepEqual(
        found.map(({ id }) => id),
        [...hinges],
      );
      for (const hinge of hinges) {
        for (const travel of [-90, 90])
          assert.ok(
            reader.read({ type: "pose", state: { [hinge]: [travel] } }).success,
            hinge,
          );
        for (const beyond of [91, -91])
          requireDrawnFaults(
            reader.read({ type: "pose", state: { [hinge]: [beyond] } }),
            `${hinge} at ${beyond}`,
          );
      }
    }
  });
});

describe("a cobble and a boulder", (): void => {
  const compiler = new AutoMovieCompiler();
  afterAll(() => compiler.close());
  for (const kind of AutoMovieArchetypeRock.KINDS)
    for (const form of AutoMovieArchetypeRock.FORMS)
      test(`${kind} ${form} keeps shape and mass when concrete friction is unknown`, (): void => {
        const diameter = kind === "cobble" ? 0.125 : 0.5;
        const rock = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeRock.create({
          location: { file: "src/executable/cases/natureModels.test.ts", line: 72, column: 67 },
          kind, diameter, gravity: 2.65, ground: "concrete",
          ...(form === "ball" ? { form } : { form, outline: "0000000000000001" }),
        }, 1)));
        assert.equal(rock.model.friction, null);
        assert.equal(rock.model.kineticFriction, null);
        for (const part of ["stone", null]) {
          const pair = compiler.model.product(rock, { type: "friction", part, against: "concrete" });
          assert.ok(!pair.success);
          assert.equal(pair.errors[0]!.kind, "unsupported");
          assert.equal(pair.errors[0]!.value, "concrete");
          assert.equal(pair.errors[0]!.producer, "model.friction");
          assert.deepEqual(pair.errors[0]!.segments, ["against"]);
          assert.ok(pair.errors[0]!.path.endsWith(".against"));
        }
        const body = requireArchetypeFixture(compiler.model.product(rock, { type: "body" }));
        assert.ok(body && body.mass > 0);
        assert.equal(body.friction, undefined);
        assert.equal(body.kineticFriction, undefined);
        assert.equal(rock.model.surfaces.stone, "stone");
        assert.equal(requireArchetypeFixture(compiler.model.product(rock, {
          type: "surface", part: "stone",
        })), "stone");
        const reader = requireArchetypeFixture(compiler.model.prepare(rock, {
          tables: ["extent", "mesh"], sites: [],
        }));
        const width = archetypeExtent(reader, "x", ["stone"]);
        const height = archetypeExtent(reader, "y", ["stone"]);
        assert.ok(Math.abs(width.size - diameter) < 1e-12);
        assert.ok(Math.abs(height.low) < 1e-12);
        if (form === "ball")
          assert.ok(Math.abs(body.mass - 2650 * Math.PI * diameter ** 3 / 6) < 1e-9);
        else {
          const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: "stone", state: {} }));
          const volume: number = closedVolume(mesh.positions, mesh.indices);
          assert.ok(volume > 0 && volume < diameter ** 3);
          // The drawn stone's vertices are rounded to binary32.
          assert.ok(Math.abs(body.mass - 2650 * volume) <= 1e-5 * body.mass, `${body.mass} is not ${2650 * volume}`);
        }
        const site = (name: string) => rock.model.affordances.find(({ id }) => id === name)!;
        assert.equal(site("grip").aperture, diameter);
        assert.ok(Math.abs(site("top").frame.translation.y - height.high) < 1e-12);
      });

  test("takes a stone of any size and rock from its author, and tells where a published one leaves its class", (): void => {
    for (const [source, diameter, gravity, told] of [
      ["specimen", 2.4, 0.65, null],
      ["published", 2.4, 2.65, "diameter"],
      ["published", 0.5, 0.65, "gravity"],
    ] as const) {
      const rock = compiler.model.compile(AutoMovieArchetypeRock.create({
        location: { file: "src/executable/cases/natureModels.test.ts", line: 181, column: 43 },
        kind: "boulder", form: "ball", source, diameter, gravity, color: "#c9c2b4",
      }));
      assert.ok(rock.success, `${source} ${diameter} ${gravity}`);
      assert.deepEqual(
        listArchetypeFaults(rock).map(({ segments }) => segments.at(-1)),
        told === null ? [] : [told],
      );
      const mass: number = requireArchetypeFixture(compiler.model.product(rock.value, { type: "body" }))!.mass;
      const expected: number = 1000 * gravity * Math.PI * diameter ** 3 / 6;
      assert.ok(Math.abs(mass - expected) <= 1e-9 * expected, `${mass} is not ${expected}`);
    }
  });

  test("draws an irregular stone as high and as broad as its author states", (): void => {
    for (const corners of [undefined, 24]) {
      const rock = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeRock.create({
        location: { file: "src/executable/cases/natureModels.test.ts", line: 217, column: 63 },
        kind: "cobble", form: "irregular", outline: "0123456789abcdef",
        diameter: 0.2, gravity: 2.65, height: 0.03, breadth: 0.12, corners,
      })));
      const reader = requireArchetypeFixture(compiler.model.prepare(rock, {
        tables: ["extent"], sites: [],
      }));
      for (const [axis, size] of [["x", 0.2], ["y", 0.03], ["z", 0.12]] as const)
        assert.ok(
          Math.abs(archetypeExtent(reader, axis, ["stone"]).size - size) < 1e-12,
          `${axis} with ${corners ?? "the default"} corners`,
        );
      assert.equal(rock.model.affordances.find(({ id }) => id === "grip")?.aperture, 0.12);
    }
  });

  test("a concrete slab against stone also lacks a measured pair", (): void => {
    const slab = requireArchetypeFixture(compiler.model.compile({
      type: "model", name: "test slab", id: "slab",
      location: { file: "src/executable/cases/natureModels.test.ts", line: 109, column: 63 },
      draw: { family: "slab", units: {} },
      parts: [{
        id: "slab", surface: "concrete",
        shape: { type: "box", width: 1, height: 0.1, depth: 1 },
      }],
      physics: { material: "concrete", mass: 240, rests: "concrete", ground: "stone" },
    }));
    assert.equal(slab.model.friction, null);
    assert.equal(slab.model.kineticFriction, null);
    for (const part of ["slab", null]) {
      const pair = compiler.model.product(slab, { type: "friction", part, against: "stone" });
      assert.ok(!pair.success);
      assert.equal(pair.errors[0]!.kind, "unsupported");
      assert.equal(pair.errors[0]!.value, "stone");
      assert.equal(pair.errors[0]!.producer, "model.friction");
      assert.deepEqual(pair.errors[0]!.segments, ["against"]);
      assert.ok(pair.errors[0]!.path.endsWith(".against"));
    }
    assert.equal(requireArchetypeFixture(compiler.model.product(slab, { type: "body" }))?.mass, 240);
  });
});

// USDA silvics, Allegheny National Forest FHM Table 4, Ishii and Wilson 2001, Hummel 2009; dry mass
// ln(m) = b0 + b1 ln(dbh cm), wood and bark shares exp(c0 + c1 / dbh cm).
const SPECIES = {
  whiteOak: {
    height: [24, 30],
    dbh: [0.91, 1.22],
    crown: [0.251, 0.75],
    b: [-2.0127, 2.4342],
    wood: [-0.3065, -5.424],
    bark: [-2.0129, -1.6805],
    moisture: [0.64, 0.78],
  },
  douglasFir: {
    height: [50.8, 61.6],
    dbh: [0.871, 1.535],
    crown: [0.36, 0.55],
    b: [-2.2304, 2.4435],
    wood: [-0.3737, -1.8055],
    bark: [-2.098, -1.1432],
    moisture: [0.37, 1.15],
  },
} as const;

describe("a tree", (): void => {
  const compiler = new AutoMovieCompiler();
  afterAll((): void => compiler.close());

  test("stays in its species' bands and weighs and balances by its allometry", (): void => {
    for (const kind of ["whiteOak", "douglasFir"] as const)
      for (let seed: number = 0; seed < 8; ++seed) {
        const read = SPECIES[kind];
        const publication = requireArchetypeFixture(compiler.model.compile(
          AutoMovieArchetypeTree.create({ kind, location: { file: "src/executable/cases/natureModels.test.ts", line: 110, column: 11 } }, seed),
        ));
        const tree = publication.model;
        assert.ok(tree.parts.some(({ id }) => id === "wood"));
        assert.ok(tree.parts.some(({ id }) => id === "leaves"));
        assert.equal(tree.masses.wood, undefined);
        assert.equal(tree.masses.leaves, undefined);
        assert.ok(tree.masses.crown! > 0);
        const body = requireArchetypeFixture(compiler.model.product(publication, { type: "body" }));
        assert.ok(body);
        const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
          tables: ["extent"],
          sites: [],
        }));
        const span = (axis: "x" | "y", parts: readonly string[] | null) => {
          const { min, max } = requireArchetypeFixture(reader.read({
            type: "extent",
            geometry: "solids",
            state: {},
            parts,
            along: axis === "x" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
          }));
          return [min, max] as const;
        };
        const inside = (
          value: number,
          [low, high]: readonly [number, number],
          label: string,
        ): void =>
          assert.ok(
            value >= low - 1e-6 && value <= high + 1e-6,
            `${kind}@${seed} ${label}: ${value}`,
          );
        const top: number = span("y", null)[1];
        const base: number = span("y", ["trunk"])[1];
        const [left, right] = span("x", ["trunk"]);
        inside(top - span("y", null)[0], read.height, "height");
        inside(right - left, read.dbh, "dbh");
        inside(base / top, read.crown, "crown base");
        const dbh: number =
          tree.dimensions.dbh! / AutoMovieArchetypeUnits.CENTIMETRE;
        const moisture: number = tree.dimensions.moisture!;
        inside(moisture, read.moisture, "moisture");
        const mass: number =
          Math.exp(read.b[0] + read.b[1] * Math.log(dbh)) * (1 + moisture);
        assert.ok(
          Math.abs(body.mass - mass) <= 1e-6 * mass,
          `${kind}@${seed} mass`,
        );
        // The stem's share sits at half the bole, the crown's at its middle.
        const stem: number =
          Math.exp(read.wood[0] + read.wood[1] / dbh) +
          Math.exp(read.bark[0] + read.bark[1] / dbh);
        const balance: number =
          stem * (base / 2) + (1 - stem) * ((base + top) / 2);
        assert.ok(
          Math.abs(body.centerOfMass!.y - balance) <= 1e-6 * top,
          `${kind}@${seed} balance: ${body.centerOfMass!.y} is not ${balance}`,
        );
      }
  });

  test("rates each branch by the load its root ruptures under, and grows none unasked", (): void => {
    for (const kind of ["whiteOak", "douglasFir"] as const) {
      const bare = requireArchetypeFixture(compiler.model.product(
        AutoMovieArchetypeTree.create({ kind, location: { file: "src/executable/cases/natureModels.test.ts", line: 166, column: 9 } }, 2),
        { type: "affordances" },
      ));
      assert.ok(!bare.some(({ id }) => id.startsWith("branch")));
      const seatOut = 0.45;
      const rupture = kind === "whiteOak" ? 57e6 : 53e6;
      const tree = requireArchetypeFixture(compiler.model.compile(
        AutoMovieArchetypeTree.create({
          location: { file: "src/executable/cases/natureModels.test.ts", line: 173, column: 9 },
          kind,
          branches: 2,
          branchHeight: 2,
          branchGap: 0.75,
          branchLength: 2,
          branchDiameter: 0.14,
          divergence: 137.5,
          seatOut,
          rupture,
        }, 2),
      )).model;
      const diameter: number = tree.dimensions.branchDiameter!;
      for (const [id, distance] of [
        ["branch0", tree.dimensions.branchLength! / 2],
        ["seat0", seatOut],
      ] as const) {
        const load: number =
          (rupture * Math.PI * diameter ** 3) /
          (32 * distance);
        const stated: number = tree.affordances.find((site) => site.id === id)!.load!;
        assert.ok(Math.abs(stated - load) <= 1e-6 * load, `${id}: ${stated}`);
      }
    }
  });
});
