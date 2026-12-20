import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll } from "vitest";

const rounded = (values: object) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      Math.round((value as number) * 1e6) / 1e6,
    ]),
  );

describe("a plant drawn without a seed", (): void => {
  // NC State's extension pages, Stutz et al. and Go Botany give the bands.
  test("takes its species' band middles and hinges each stem a quarter turn either way", (): void => {
    for (const [plant, dimensions, hinges] of [
      [
        requireArchetypeFixture(AutoMovieArchetypeFlower.create({})),
        { height: 0.6096, bloom: 0.0381, leaf: 0.1143, mass: 0.00213 },
        ["stem"],
      ],
      [
        requireArchetypeFixture(AutoMovieArchetypeGrass.create({})),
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
        requireArchetypeFixture(AutoMovieArchetypeShrub.create({})),
        { height: 3.81, width: 3.048, mass: 7.4 },
        ["stem0", "stem1", "stem2"],
      ],
    ] as const) {
      assert.deepEqual(rounded(plant.dimensions), dimensions);
      const found = plant.affordances.filter(({ kind }) => kind === "hinge");
      assert.deepEqual(
        found.map(({ id }) => id),
        [...hinges],
      );
      for (const hinge of hinges) {
        for (const travel of [-90, 90])
          assert.ok(plant.articulate({ [hinge]: travel }).success, hinge);
        assert.ok(!plant.articulate({ [hinge]: 91 }).success, `${hinge} +91`);
        assert.ok(!plant.articulate({ [hinge]: -91 }).success, `${hinge} -91`);
      }
    }
  });
});

describe("a cobble and a boulder", (): void => {
  const compiler = new AutoMovieCompiler();
  afterAll(() => compiler.close());
  // Stone on concrete: 0.57 static, 0.53 kinetic.
  test("are stone resting at stone's friction pair on concrete", (): void => {
    for (const kind of ["cobble", "boulder"] as const) {
      const rock = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeRock.create({
          location: { file: "src/executable/cases/natureModels.test.ts", line: 71, column: 32 },
          kind, form: "irregular", outline: "0000000000000001", ground: "concrete",
        }, 1)),
      );
      const body = requireArchetypeFixture(compiler.model.product(rock, { type: "body" }));
      assert.ok(body);
      assert.equal(rock.model.surfaces.stone, "stone", kind);
      assert.equal(body.friction, 0.57, kind);
      assert.equal(body.kineticFriction, 0.53, kind);
    }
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
        const body = requireArchetypeFixture(compiler.model.product(publication, { type: "body" }));
        assert.ok(body);
        const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
          tables: ["extent"],
          sites: [],
        }));
        const span = (axis: "x" | "y", parts: readonly string[] | null) => {
          const { min, max } = requireArchetypeFixture(reader.read({
            type: "extent",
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
