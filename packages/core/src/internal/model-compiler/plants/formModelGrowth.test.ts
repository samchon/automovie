import { nclose } from "@automovie/config";
import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { appendMeshTopology } from "../../shape-validation/appendMeshTopology";
import { AutoMovieCoreViolationCollector } from "../../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { IModelGrownLimb } from "./IModelGrownLimb";
import { MODEL_PLANT_TRIANGLES } from "./MODEL_PLANT_TRIANGLES";
import { formModelGrowth } from "./formModelGrowth";
import { growModelLimbs } from "./growModelLimbs";

const DEGREE: number = 180 / Math.PI;

/** `oak_medium.json` of ez-tree `dcf309bd86`, its thicker twigs brought to 1. */
const OAK: IAutoMovieModelShapeGrowth = {
  type: "growth",
  seed: 35729,
  height: 18,
  radius: 0.3,
  habit: "fork",
  pull: { direction: { x: 0, y: 1, z: 0 }, strength: 0.02 * DEGREE },
  levels: [
    { length: 37.24, radius: 1.41, taper: 0.73, gnarl: 0, twist: -0.23 * DEGREE, sections: 8, sides: 7, bears: { count: 6, start: 0.49, angle: 54 } },
    { length: 11.08, radius: 0.9, taper: 0.42, gnarl: -0.1 * DEGREE, twist: 0.42 * DEGREE, sections: 6, sides: 5, bears: { count: 4, start: 0.06, angle: 58 } },
    { length: 12.39, radius: 0.69, taper: 0.69, gnarl: -0.15 * DEGREE, twist: 0, sections: 3, sides: 3, bears: { count: 3, start: 0.12, angle: 32 } },
    { length: 7.16, radius: 1, taper: 0.75, gnarl: 0.09 * DEGREE, twist: 0, sections: 1, sides: 3 },
  ],
};

/** `pine_medium.json` of ez-tree `dcf309bd86`. */
const PINE: IAutoMovieModelShapeGrowth = {
  type: "growth",
  seed: 13977,
  height: 40,
  radius: 0.4,
  habit: "leader",
  pull: { direction: { x: 0, y: 1, z: 0 }, strength: -0.003 * DEGREE },
  levels: [
    { length: 50, radius: 1.05, taper: 0.7, gnarl: 0.05 * DEGREE, twist: 0, sections: 12, sides: 8, bears: { count: 82, start: 0.27, angle: 110 } },
    { length: 23.87, radius: 0.36, taper: 0.7, gnarl: 0.08 * DEGREE, twist: 0, sections: 10, sides: 6 },
  ],
};

const reach = (limbs: readonly IModelGrownLimb[]): number =>
  Math.max(
    ...limbs.flatMap(({ rings }) => rings.map(({ position: { x, z } }) => Math.hypot(x, z))),
  );

describe("growModelLimbs", () => {
  it("stands at the stated height, radius and width", () => {
    for (const shape of [OAK, PINE])
      for (const width of [undefined, 9]) {
        const { limbs, scale } = growModelLimbs({ ...shape, ...(width === undefined ? {} : { width }) });
        const top: number = Math.max(...limbs.flatMap(({ rings }) => rings.map((ring) => ring.position.y)));
        assert.ok(nclose(top, shape.height, 1e-9));
        assert.ok(nclose(limbs[0]!.rings[0]!.radius, shape.radius, 1e-12));
        if (width !== undefined) assert.ok(nclose(reach(limbs), 4.5, 1e-9));
        // The trunk's first section runs straight up before it turns, whatever the width.
        const [trunk] = shape.levels;
        assert.ok(nclose(limbs[0]!.rings[1]!.position.y, (scale * trunk!.length) / trunk!.sections, 1e-12));
      }
  });

  it("starts every limb on the axis of a thicker one, over 20 seeds", () => {
    for (const shape of [OAK, PINE])
      for (let seed: number = 0; seed < 20; ++seed) {
        const { limbs } = growModelLimbs({ ...shape, seed });
        const known = new Map(limbs.map((limb) => [limb.key, limb]));
        assert.equal(known.size, limbs.length, "no two limbs share an identity");
        for (const { parent, rings, level } of limbs.slice(1)) {
          const bearer = known.get(parent!)!;
          assert.equal(level, bearer.level + 1);
          const { position: p, radius } = rings[0]!;
          const inside: boolean = bearer.rings.slice(1).some((b, i) => {
            const a = bearer.rings[i]!;
            const d = { x: b.position.x - a.position.x, y: b.position.y - a.position.y, z: b.position.z - a.position.z };
            const run: number = d.x ** 2 + d.y ** 2 + d.z ** 2;
            const share: number = Math.max(0, Math.min(1,
              ((p.x - a.position.x) * d.x + (p.y - a.position.y) * d.y + (p.z - a.position.z) * d.z) / run));
            const off: number = Math.hypot(
              a.position.x + d.x * share - p.x,
              a.position.y + d.y * share - p.y,
              a.position.z + d.z * share - p.z,
            );
            return off < 1e-9 && radius <= (a.radius + (b.radius - a.radius) * share) * (1 + 1e-9) + 1e-3 * shape.radius;
          });
          assert.ok(inside);
        }
      }
  });

  it("carries a broadleaf's limb on and runs a conifer's leader out to a point", () => {
    const oak = growModelLimbs(OAK).limbs;
    const trunk = oak[0]!;
    const next = oak.find(({ parent, rings }) =>
      parent === trunk.key && rings[0]!.position.y === trunk.rings.at(-1)!.position.y)!;
    assert.equal(next.rings[0]!.radius, trunk.rings.at(-1)!.radius);
    assert.ok(next.rings[0]!.radius > 0.2 * OAK.radius);
    // 1 + 6 forks to 7, each bearing 4 and itself, each bearing 3 and itself.
    assert.deepEqual([0, 1, 2, 3].map((level) => oak.filter((limb) => limb.level === level).length), [1, 7, 35, 140]);
    const pine = growModelLimbs(PINE).limbs;
    assert.ok(pine[0]!.rings.at(-1)!.radius < 0.01 * PINE.radius);
    // Conifer limbs are shorter toward the top.
    const run = ({ rings }: IModelGrownLimb): number =>
      Math.hypot(
        rings[1]!.position.x - rings[0]!.position.x,
        rings[1]!.position.y - rings[0]!.position.y,
        rings[1]!.position.z - rings[0]!.position.z,
      );
    const limbs = pine.slice(1).sort((a, b) => a.rings[0]!.position.y - b.rings[0]!.position.y);
    for (let i: number = 1; i < limbs.length; ++i) assert.ok(run(limbs[i]!) < run(limbs[i - 1]!));
  });

  it("repeats itself for one seed, and differs for another", () => {
    assert.deepEqual(growModelLimbs(OAK), growModelLimbs(OAK));
    assert.notDeepEqual(growModelLimbs(OAK), growModelLimbs({ ...OAK, seed: 1 }));
  });

  it("bends toward a pull and away from its opposite", () => {
    const lean = (strength: number): number =>
      growModelLimbs({
        ...OAK,
        height: 1,
        width: undefined as unknown as number,
        habit: "leader",
        pull: { direction: { x: 1, y: 0, z: 0 }, strength },
        levels: [{ length: 10, radius: 1, taper: 0, gnarl: 0, twist: 0, sections: 8, sides: 4 }],
      }).limbs[0]!.rings.at(-1)!.position.x;
    assert.ok(lean(3) > 0);
    assert.ok(nclose(lean(-3), -lean(3), 1e-9));
  });

  it("refuses limbs thicker than their bearer, no levels and too much wood", () => {
    const [trunk, limb] = PINE.levels;
    assert.throws(() => growModelLimbs({ ...PINE, levels: [] }), /no level/);
    assert.throws(() => growModelLimbs({ ...PINE, levels: [trunk!, { ...limb!, radius: 1.19 }] }), /as thick/);
    assert.throws(() => growModelLimbs({ ...PINE, height: 0 }), /height/);
    assert.throws(
      () => growModelLimbs({ ...PINE, levels: [{ ...trunk!, bears: { count: 9000, start: 0, angle: 90 } }, limb!] }),
      new RegExp(`more than ${MODEL_PLANT_TRIANGLES}`),
    );
    assert.throws(() => growModelLimbs({ ...PINE, levels: [trunk!] }), /last/);
  });
});

describe("formModelGrowth", () => {
  it("draws finite, whole triangles within the limit over 20 seeds", () => {
    for (const shape of [OAK, PINE])
      for (let seed: number = 0; seed < 20; ++seed) {
        const { drawn, solids } = formModelGrowth({ ...shape, seed });
        assert.equal(solids.length, 0);
        assert.ok(drawn?.type === "mesh");
        const { positions, normals, indices } = drawn.mesh;
        assert.ok(positions.every(Number.isFinite) && normals!.every(Number.isFinite));
        assert.ok(indices!.length / 3 <= MODEL_PLANT_TRIANGLES);
        for (const index of indices!) assert.ok(index >= 0 && index < positions.length / 3);
      }
  });

  it("sweeps a fork's limb and the one carrying it on as one sound tube, over 20 seeds", () => {
    for (const shape of [OAK, PINE])
      for (let seed: number = 0; seed < 20; ++seed) {
        const { drawn } = formModelGrowth({ ...shape, seed });
        assert.ok(drawn?.type === "mesh");
        const collector = new AutoMovieCoreViolationCollector();
        appendMeshTopology(drawn.mesh, "$mesh", collector, false);
        assert.deepEqual(collector.items.map(({ expected }) => expected), [], `seed ${seed}`);
      }
    // A chain of a limb and those carrying it on caps once, at its tip, and at
    // its base too only on the ground.
    const { drawn } = formModelGrowth(OAK);
    assert.ok(drawn?.type === "mesh");
    const { limbs } = growModelLimbs(OAK);
    const started = limbs.filter((limb) => !limbs.some((other) => other.next === limb.key));
    const caps: number = started.reduce(
      (sum, limb) => sum + (limb.parent === null ? 2 : 1) * (limb.sides - 2),
      0,
    );
    const walls: number = limbs.reduce(
      (sum, limb) => sum + 2 * limb.sides * (limb.rings.length - 1),
      0,
    );
    assert.equal(drawn.mesh.indices!.length / 3, walls + caps);
  });
});
