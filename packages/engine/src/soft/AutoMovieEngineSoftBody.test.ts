import type { IAutoMovieResolvedBone, IAutoMovieSoftSkin, IAutoMovieWearableSoftFrame } from "@automovie/interface";

import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "../index";

describe("AutoMovieEngineSoftBody", (): void => {
  test("finds row-major particle neighbours and marks off-lattice positions", (): void => {
    assert.deepEqual(
      [1, 7, 9].map((at: number): number =>
        AutoMovieEngineSoftBody.softBodyNeighbourOf(4, 3, 1, 1, at),
      ),
      [6, 10, 7],
      "neighbours on the lattice",
    );
    assert.deepEqual(
      [8, 10].map((at: number): number =>
        AutoMovieEngineSoftBody.softBodyNeighbourOf(4, 3, 1, 1, at),
      ),
      [-1, -1],
      "neighbours off the lattice",
    );
  });

  test("measures Euclidean distance between indexed soft-body particles", (): void => {
    const values: number[] = [0, 0, 0, 3, 4, 12];
    assert.deepEqual(
      AutoMovieEngineSoftBody.softBodyParticleDistance(values, 0, 1),
      13,
      "3-4-12",
    );
    assert.deepEqual(
      AutoMovieEngineSoftBody.softBodyParticleDistance(values, 1, 0),
      13,
      "reversed",
    );
    assert.deepEqual(
      AutoMovieEngineSoftBody.softBodyParticleDistance(values, 1, 1),
      0,
      "itself",
    );
  });
});

describe("AutoMovieEngineSoftBody lattice measures", (): void => {
  test("counts a cloth lattice's structural, shear and bend constraints and gathers", (): void => {
    // 3 x 3: structural (C-1)R + C(R-1) = 12, shear 2(C-1)(R-1) = 8,
    // bend (C-2)R + C(R-2) = 6, two xyz arrays of 9 numbers = 432 bytes,
    // gathers 2 iterations * 26 constraints * 2 ends * 1000 steps.
    const budget = AutoMovieEngineSoftBody.softBodyBudget(softPanel({ columns: 3, rows: 3 }));
    assert.deepEqual(
      [
        budget.particles,
        budget.structural,
        budget.shear,
        budget.bend,
        budget.triangles,
        budget.stateBytes,
        budget.worstCaseGathers,
        budget.worstCaseSelfContactPairs,
      ],
      [9, 12, 8, 6, 8, 432, 104000, 0],
    );
    assert.equal(AutoMovieEngineSoftBody.softBodyBudget(softPanel({ columns: 2, rows: 2 })).bend, 0);
    const strip = AutoMovieEngineSoftBody.softBodyBudget(softPanel({ columns: 2, rows: 1 }));
    assert.deepEqual([strip.particles, strip.structural, strip.shear, strip.bend], [2, 1, 0, 0]);
  });

  test("states a 5 x 4 drape's cost and draws exactly its declared triangles", (): void => {
    const domain = softPanel({ columns: 5, rows: 4, overrides: { id: "drape" } });
    const budget = AutoMovieEngineSoftBody.softBodyBudget(domain);
    // structural 4*4 + 5*3 = 31, shear 2*4*3 = 24, bend 3*4 + 5*2 = 22, 2 xyz arrays * 20 * 8 bytes.
    assert.deepEqual(
      [budget.domain, budget.particles, budget.triangles, budget.structural, budget.shear, budget.bend],
      ["drape", 20, 24, 31, 24, 22],
    );
    assert.deepEqual(
      [budget.colliders, budget.stateBytes, budget.maxSteps, budget.worstCaseGathers, budget.travel],
      [0, 960, 1_000, 2 * (31 + 24 + 22) * 2 * 1_000, 0.25],
    );
    assert.ok(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success);
    const drawn = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(domain)(
      AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(0),
    );
    assert.equal(drawn.mesh.indices!.length / 3, budget.triangles);
    assert.equal(drawn.mesh.positions.length / 3, budget.particles);
    const cord = softPanel({ columns: 1, rows: 4, overrides: { id: "cord" } });
    assert.equal(AutoMovieEngineSoftBody.softBodyBudget(cord).triangles, 0);
    assert.deepEqual(
      AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(cord)(AutoMovieEngineSoftBody.prepareSimulateSoftBody(cord)(0))
        .mesh.indices,
      [],
    );
  });

  test("measures an undeclarable lattice without walking it and refuses a lone particle", (): void => {
    const absurd = softPanel({ columns: 2, rows: 2, overrides: { id: "absurd", lattice: { columns: 1e9, rows: 1e9 } } });
    assert.ok(Object.is(AutoMovieEngineSoftBody.softBodyTravelNumber(absurd), 0));
    assert.ok(Object.is(AutoMovieEngineSoftBody.softBodyBudget(absurd).travel, 0));
    const refused = AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: absurd });
    assert.ok(hasViolation(refused, "range", "$input.lattice"));
    assert.ok(hasViolation(refused, "type", "$input.rest"));
    const lone = softPanel({ columns: 1, rows: 1, overrides: { id: "lone" } });
    assert.equal(AutoMovieEngineSoftBody.softBodyBudget(lone).structural, 0);
    assert.ok(hasViolation(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: lone }), "range", "lattice"));
  });

  test("refuses a step whose travel number exceeds one with the overshoot measured", (): void => {
    const hasty = softPanel({ columns: 5, rows: 4, overrides: { id: "hasty" } });
    hasty.solver = { ...hasty.solver, fixedStepDuration: 0.25, maxSteps: 100 };
    // (1/4 s)(4 m/s) / 0.25 m = 4.
    assert.ok(nclose(AutoMovieEngineSoftBody.softBodyTravelNumber(hasty), 4, 1e-12));
    const validation = AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: hasty });
    assert.ok(hasViolation(validation, "range", "solver.fixedStepSeconds"));
    assert.ok(!validation.success && validation.violations.some((item): boolean => nclose(item.overshoot ?? 0, 3, 1e-9)));
  });

  test("reads whole fixed steps with a rounding allowance and holds negative time at zero", (): void => {
    const stepAt = AutoMovieEngineSoftBody.prepareSoftBodyStepAt(softPanel({ columns: 2, rows: 2 }));
    assert.deepEqual([stepAt(0.5), stepAt(0.51), stepAt(0.5 - 1e-15), stepAt(-1)], [32, 32, 32, 0]);
  });

  test("measures the shortest rest edge and the per-step travel along it", (): void => {
    assert.equal(
      AutoMovieEngineSoftBody.shortestRestLength(
        softPanel({ columns: 3, rows: 2, spacing: { u: 0.5, v: 0.25 } }),
      ),
      0.25,
    );
    assert.equal(AutoMovieEngineSoftBody.shortestRestLength(softPanel({ columns: 1, rows: 1 })), Infinity);
    // (1/64 s)(4 m/s) / 0.25 m.
    assert.ok(
      nclose(AutoMovieEngineSoftBody.softBodyTravelNumber(softPanel({ columns: 2, rows: 2 })), 0.25, 1e-15),
    );
    assert.equal(AutoMovieEngineSoftBody.softBodyTravelNumber(softPanel({ columns: 1, rows: 1 })), 0);
  });
});

describe("AutoMovieEngineSoftBody closed volume", (): void => {
  const RING: readonly (readonly [number, number])[] = [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ];

  /** A sphere-closure octahedron: four south poles, an equator ring, four north poles. */
  function octahedron(ring: readonly (readonly [number, number])[]): number[] {
    return [
      ...ring.flatMap((): number[] => [0, -1, 0]),
      ...ring.flatMap(([x, z]): number[] => [x, 0, z]),
      ...ring.flatMap((): number[] => [0, 1, 0]),
    ];
  }

  test("encloses the octahedron's 4/3 m^3 under a sphere closure", (): void => {
    const rest: number[] = octahedron(RING);
    const domain = softPanel({
      columns: 4,
      rows: 3,
      overrides: { rest, pressure: { amount: 1, ambient: 0, closure: "sphere" } },
    });
    assert.ok(nclose(AutoMovieEngineSoftBody.prepareSoftBodyVolume(domain)(rest), 4 / 3, 1e-12));
  });

  test("balances gas against ambient pressure and refuses an inside-out enclosure", (): void => {
    const dt: number = 1 / 64;
    const domain = softPanel({ columns: 4, rows: 3 });
    domain.rest = octahedron(RING);
    domain.solver.fixedStepDuration = dt;
    domain.solver.gravity = { x: 0, y: 0, z: 0 };
    domain.solver.stiffness = { structural: 0, shear: 0, bend: 0 };
    domain.pressure = { closure: "sphere", amount: 4, ambient: 3 };
    assert.ok(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success, "coincident poles close");
    const volume = AutoMovieEngineSoftBody.prepareSoftBodyVolume(domain);
    // 4 J of gas at 3 Pa holds 4/3 m^3.
    const equilibrium = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(64);
    assert.ok(nclose(volume(equilibrium.positions), 4 / 3, (4 / 3) * 0.01));
    // In vacuum the four incident faces each give one sixth of the outward
    // impulse at 3 Pa on 1/8 kg: 16 m/s^2 at the +x equator particle.
    domain.pressure = { ...domain.pressure, ambient: 0 };
    const inflated = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(1);
    assert.ok(nclose(inflated.positions[12]!, 1 + 16 * dt * dt, 1e-12));
    assert.ok(volume(inflated.positions) > 4 / 3);
    domain.rest = octahedron([...RING].reverse());
    assert.ok(!AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success);
  });
});

describe("AutoMovieEngineSoftBody constraint budgets", (): void => {
  const [columns, rows] = [4, 3];
  const sheet = softPanel({ columns, rows });
  const halves = [
    { bone: "chest", weight: 0.5 },
    { bone: "spine", weight: 0.5 },
  ] as const;
  const skin: IAutoMovieSoftSkin = {
    actor: "actor",
    particles: [
      { particle: 5, weights: [...halves], maxDistance: 0.1 },
      { particle: 6, weights: [...halves], maxDistance: 0.1 },
      { particle: 9, weights: [{ bone: "chest", weight: 1 }], maxDistance: 0 },
    ],
  };

  test("counts dihedral bends in place of distance bends, tethers and skin weights", (): void => {
    const plain = AutoMovieEngineSoftBody.softBodyBudget(sheet);
    const declared = AutoMovieEngineSoftBody.softBodyBudget({
      ...sheet,
      solver: { ...sheet.solver, compliance: { structural: 0, shear: 0, bend: 0, dihedral: 0 } },
      anchors: [
        { id: "left", particle: 0, position: null },
        { id: "right", particle: 3, position: null },
      ],
      tethers: { distance: "euclidean", stretch: 1 },
      skin,
    });
    const measure = (budget: typeof plain): number[] => [budget.bend, budget.dihedral, budget.tethers, budget.skinned, budget.skinWeights];
    // 4 x 3: 17 structural, 12 shear, 10 second-neighbour bends; 6 diagonals,
    // 3 interior row and 4 interior column edges bend dihedrally; 10 particles are free.
    assert.deepEqual(measure(plain), [10, 0, 0, 0, 0]);
    assert.deepEqual(measure(declared), [0, 13, 10, 3, 5]);
    // Two ends per distance edge, four corners per dihedral bend, one root per skinned particle.
    assert.equal(declared.worstCaseGathers, (2 * (17 + 12 + 10) + 4 * 13 + 3) * sheet.solver.iterations * sheet.solver.maxSteps);
  });

  test("tethers every other particle to a lone moving anchor", (): void => {
    const budget = AutoMovieEngineSoftBody.softBodyBudget({
      ...sheet,
      anchors: [{ id: "hand", particle: 0, position: null, binding: { kind: "node", node: "hand", offset: { x: 0, y: 0, z: 0 } } }],
      tethers: { distance: "geodesic", stretch: 1 },
    });
    assert.equal(budget.tethers, columns * rows - 1);
  });

  test("counts the skin bones a wearable seek resolves at every step", (): void => {
    const frames: IAutoMovieWearableSoftFrame[] = [0, 1, 2].map((step) => ({
      step,
      nodes: [],
      actors: [
        {
          actor: "actor",
          bones: (["chest", "spine"] as const).map(
            (bone): IAutoMovieResolvedBone => ({
              bone,
              localRotation: { x: 0, y: 0, z: 0, w: 1 },
              worldPosition: { x: 0, y: bone === "chest" ? -0.4 : -0.6, z: 0 },
              worldRotation: { x: 0, y: 0, z: 0, w: 1 },
            }),
          ),
        },
      ],
    }));
    const worn = AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({ domain: { ...sheet, skin }, subjectIndex: 0, maxSubjects: 1 })({
      step: 2,
      frames,
    }).budget;
    // Two bones at each of steps 0 to 2.
    assert.deepEqual([worn.bonesPerStep, worn.boundaryRecords], [2, 6]);
  });
});
