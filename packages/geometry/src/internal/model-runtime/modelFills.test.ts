import { nclose } from "@automovie/config";
import type { IAutoMovieModel, IAutoMovieModelOutput, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { modelFills } from "./modelFills";
import { resolveFillOutput } from "./resolveFillOutput";

const room: IAutoMovieModelPart = {
  id: "drink", name: "drink", material: null, attachedBone: null,
  geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.4, depth: 0.1 } },
  transform: { translation: { x: 1, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
};

function scene(density?: number, part: IAutoMovieModelPart = room): Pick<IAutoMovieModel, "parts" | "outputs"> {
  return {
    parts: [part],
    outputs: [{ channel: "filling", factor: 1, to: { type: "fill", part: "drink", share: 0.5, ...(density === undefined ? {} : { density }) } }],
  };
}

describe("What lies in the rooms of a model", (): void => {
  test("reports independent fill fields in output order and keeps the valid sibling", () => {
    const sibling = { ...room, id: "sibling" };
    for (const [share, density, fields] of [
      [2, -1, ["share", "density"]],
      [0.5, -1, ["density"]],
      [2, 1000, ["share"]],
      [0.5, 1000, []],
    ] as const) {
      const issues = new ModelIssues();
      const fills = modelFills({
        parts: [room, sibling],
        outputs: [
          { channel: "a", factor: 1, to: { type: "fill", part: sibling.id, share: 0.25, mass: 1 } },
          { channel: "b", factor: 1, to: { type: "fill", part: room.id, share, density } },
        ],
      }, issues);
      assert.deepEqual(issues.errors.map(({ segments }) => segments),
        fields.map((key) => ["outputs", 1, "to", key]));
      assert.deepEqual(fills.map(({ part }) => part), fields.length ? ["sibling"] : ["sibling", "drink"]);
      assert.equal(fills[0]!.rows.find(({ share: full }) => full === 0.25)?.mass.mass, 1);
    }
  });

  test("skips the parts index for purely visual contents", () => {
    for (const count of [16, 32]) {
      let reads: number = 0;
      const parts = Array.from({ length: count }, () => ({
        ...room,
        get id() { ++reads; return room.id; },
      }));
      const issues = new ModelIssues();
      assert.deepEqual(modelFills({ ...scene(), parts }, issues), []);
      assert.deepEqual(issues.errors, []);
      assert.equal(reads, 0);
    }
  });

  test("measures depth and weighs resting kilograms in closed cylindrical rooms", (): void => {
    const issues = new ModelIssues();
    for (const [radius, height, amount, mass] of [
      [0.1495, 0.359, { depth: 0.17 }, 12],
      [0.1495, 0.359, { depth: 0.17 }, 0],
      [0.033, 0.192, { share: 0.5 }, 0.12],
      [0.1495, 0.359, { share: 1 }, 25],
    ] as const) {
      const part: IAutoMovieModelPart = {
        ...room, geometry: { type: "primitive", shape: { type: "cylinder", radius, height } },
      };
      const expected: number = "depth" in amount ? amount.depth / height : amount.share;
      const to = resolveFillOutput(part, { type: "fill", part: part.id, mass, ...amount }, ["outputs", 0], issues);
      assert.deepEqual(issues.errors, []);
      assert.ok(to);
      assert.ok(nclose(to.share, expected, 1e-12));
      assert.equal(to.mass, mass);
      assert.equal(to.density, undefined);
      const fills = modelFills({
        parts: [part], outputs: [{ channel: "filling", factor: 1, to }],
      }, issues);
      assert.deepEqual(issues.errors, []);
      assert.equal(fills.length, 1);
      const { rows } = fills[0]!;
      assert.deepEqual([rows[0]!.share, rows.at(-1)!.share], [0, 1]);
      // The contents at rest weigh what was stated, without a mixture of two rows.
      assert.ok(nclose(rows.find(({ share }) => share === to.share)!.mass.mass, mass, 1e-9));
      for (const [index, row] of rows.entries()) {
        if (index > 0) assert.ok(row.share > rows[index - 1]!.share);
        assert.ok(nclose(row.mass.mass, (mass * row.share) / expected, 1e-9));
      }
    }
  });

  test("weighs a room of 8 litres by the share that is full", (): void => {
    const issues = new ModelIssues();
    const [fill] = modelFills(scene(1000), issues);
    assert.equal(issues.errors.length, 0);
    assert.equal(fill!.share, 0.5);
    assert.deepEqual(fill!.channels, [{ id: "filling", factor: 1 }]);
    assert.equal(fill!.rows[0]!.mass.mass, 0);
    const [half, full] = [fill!.rows.find(({ share }) => share === 0.5)!, fill!.rows.at(-1)!];
    assert.ok(nclose(half.mass.mass, 4, 1e-9), "half full");
    assert.ok(nclose(half.mass.centerOfMass.x, 1, 1e-9), "beside the origin of the model");
    assert.ok(nclose(half.mass.centerOfMass.y, 0.1, 1e-9), "the middle of the lower half");
    assert.ok(nclose(full.mass.mass, 8, 1e-9), "full");
    assert.ok(nclose(full.mass.centerOfMass.y, 0.2, 1e-9), "the middle of the room");
    // A box of 0.2 x 0.4 x 0.1 m has m (a² + b²) / 12 about each axis.
    const moments = Object.values(full.mass.inertia).sort((a, b) => a - b);
    [8 * (0.04 + 0.01) / 12, 8 * (0.16 + 0.01) / 12, 8 * (0.04 + 0.16) / 12].forEach(
      (value, index) => assert.ok(nclose(moments[index]!, value, 1e-9), `moment ${index}`),
    );
  });

  test("weighs nothing that is only drawn", (): void => {
    assert.deepEqual(modelFills(scene(), new ModelIssues()), []);
  });

  test("tells a room that encloses nothing", (): void => {
    const issues = new ModelIssues();
    const flat: IAutoMovieModelPart = { ...room, geometry: { type: "primitive", shape: { type: "plane", width: 1, depth: 1 } } };
    assert.deepEqual(modelFills(scene(1000, flat), issues), []);
    assert.equal(issues.errors.length, 1);
  });

  test("weighs a room directly from its resting mass with exact parity to uniform density", (): void => {
    const byMass = (
      mass: number,
      share: number = 0.5,
      part: IAutoMovieModelPart = room,
    ): Pick<IAutoMovieModel, "parts" | "outputs"> => ({
      parts: [part],
      outputs: [{ channel: "filling", factor: 1, to: { type: "fill", part: "drink", share, mass } }],
    });
    const refIssues = new ModelIssues();
    const [refFill] = modelFills(scene(1000), refIssues);
    const massIssues = new ModelIssues();
    const [massFill] = modelFills(byMass(4, 0.5), massIssues);
    assert.equal(massIssues.errors.length, 0);
    assert.equal(massFill!.share, 0.5);
    assert.equal(massFill!.rows.length, refFill!.rows.length);
    for (let i: number = 0; i < refFill!.rows.length; ++i) {
      const a = massFill!.rows[i]!.mass;
      const b = refFill!.rows[i]!.mass;
      assert.ok(nclose(a.mass, b.mass, 1e-9), `row ${i} mass`);
      assert.ok(nclose(a.centerOfMass.x, b.centerOfMass.x, 1e-9), `row ${i} com.x`);
      assert.ok(nclose(a.centerOfMass.y, b.centerOfMass.y, 1e-9), `row ${i} com.y`);
      assert.ok(nclose(a.centerOfMass.z, b.centerOfMass.z, 1e-9), `row ${i} com.z`);
      assert.ok(nclose(a.inertia.x, b.inertia.x, 1e-9), `row ${i} inertia.x`);
      assert.ok(nclose(a.inertia.y, b.inertia.y, 1e-9), `row ${i} inertia.y`);
      assert.ok(nclose(a.inertia.z, b.inertia.z, 1e-9), `row ${i} inertia.z`);
    }

    // Non-dyadic share (0.3) with resting mass 2.4 kg gives full mass 8 kg.
    const nonDyadicIssues = new ModelIssues();
    const [nonDyadic] = modelFills(byMass(2.4, 0.3), nonDyadicIssues);
    assert.equal(nonDyadicIssues.errors.length, 0);
    assert.ok(nclose(nonDyadic!.rows.at(-1)!.mass.mass, 8, 1e-9));

    // Zero resting mass at share 0 produces no error and no fill rows; positive mass at share 0 is refused.
    const emptyIssues = new ModelIssues();
    assert.deepEqual(modelFills(byMass(0, 0), emptyIssues), []);
    assert.equal(emptyIssues.errors.length, 0);

    const badZeroShare = new ModelIssues();
    assert.deepEqual(modelFills(byMass(0.5, 0), badZeroShare), []);
    assert.equal(badZeroShare.errors.length, 1);

    const negativeMass = new ModelIssues();
    assert.deepEqual(modelFills(byMass(-1, 0.5), negativeMass), []);
    assert.equal(negativeMass.errors.length, 1);

    // Stating both density and mass is refused.
    const conflictIssues = new ModelIssues();
    assert.deepEqual(
      modelFills({
        parts: [room],
        outputs: [{ channel: "filling", factor: 1, to: { type: "fill", part: "drink", share: 0.5, density: 1000, mass: 4 } }],
      }, conflictIssues),
      [],
    );
    assert.equal(conflictIssues.errors.length, 1);
  });

  test("rejects contradictory multi-channel room declarations and is invariant to channel order", (): void => {
    const chA: IAutoMovieModelOutput = {
      channel: "pour",
      factor: -1,
      to: { type: "fill", part: "drink", share: 0.5, mass: 4, repose: 15 },
    };
    const chB: IAutoMovieModelOutput = {
      channel: "refill",
      factor: 1,
      to: { type: "fill", part: "drink", share: 0.5 },
    };
    const issuesAB = new ModelIssues();
    const issuesBA = new ModelIssues();
    const [fillAB] = modelFills({ parts: [room], outputs: [chA, chB] }, issuesAB);
    const [fillBA] = modelFills({ parts: [room], outputs: [chB, chA] }, issuesBA);
    assert.equal(issuesAB.errors.length, 0);
    assert.equal(issuesBA.errors.length, 0);
    assert.equal(fillAB!.share, fillBA!.share);
    assert.deepEqual(fillAB!.rows, fillBA!.rows);

    // Contradictory masses, densities, resting shares, and repose angles are all rejected in either order.
    const contradictions: readonly (readonly [IAutoMovieModelOutput, IAutoMovieModelOutput])[] = [
      [
        { channel: "a", factor: 1, to: { type: "fill", part: "drink", share: 0.5, mass: 1 } },
        { channel: "b", factor: 1, to: { type: "fill", part: "drink", share: 0.5, mass: 2 } },
      ],
      [
        { channel: "a", factor: 1, to: { type: "fill", part: "drink", share: 0.5, density: 800 } },
        { channel: "b", factor: 1, to: { type: "fill", part: "drink", share: 0.5, density: 1000 } },
      ],
      [
        { channel: "a", factor: 1, to: { type: "fill", part: "drink", share: 0.25, mass: 2 } },
        { channel: "b", factor: 1, to: { type: "fill", part: "drink", share: 0.5, mass: 2 } },
      ],
      [
        { channel: "a", factor: 1, to: { type: "fill", part: "drink", share: 0.5, mass: 4, repose: 10 } },
        { channel: "b", factor: 1, to: { type: "fill", part: "drink", share: 0.5, mass: 4, repose: 25 } },
      ],
      [
        { channel: "a", factor: 1, to: { type: "fill", part: "drink", share: 0.5, density: 1000 } },
        { channel: "b", factor: 1, to: { type: "fill", part: "drink", share: 0.5, mass: 4 } },
      ],
    ];
    for (const [first, second] of contradictions) {
      const fwd = new ModelIssues();
      assert.deepEqual(modelFills({ parts: [room], outputs: [first, second] }, fwd), []);
      assert.equal(fwd.errors.length, 1);
      const rev = new ModelIssues();
      assert.deepEqual(modelFills({ parts: [room], outputs: [second, first] }, rev), []);
      assert.equal(rev.errors.length, 1);
    }
  });

  test("resolves fill depth into volume share and weighs a tapered bottle room without manual frustum math", (): void => {
    // Tapered body (y = 0..0.15, r = 0.03 -> 0.06), shoulder (0.15..0.20, r = 0.06 -> 0.02),
    // and straight neck (0.20..0.25, r = 0.02).
    const baseInput = (
      outputs: readonly IAutoMovieModelOutput.IDeclared[],
      partShape: IModelInput["parts"][number]["shape"] = {
        type: "tube",
        stations: [
          { y: 0, outer: 0.03 },
          { y: 0.15, outer: 0.06 },
          { y: 0.2, outer: 0.02 },
          { y: 0.25, outer: 0.02 },
        ],
      },
      turn?: { readonly z: number },
    ): IModelInput => ({
      id: "vessel",
      family: "vessel",
      name: "vessel",
      stands: false,
      dimensions: {},
      provenance: { models: {}, bands: {}, figures: {}, units: {} },
      parts: [
        { id: "base", shape: { type: "cylinder", radius: 0.03, height: 0.01 } },
        { id: "drinkRoom", shape: partShape, drawn: true },
      ],
      connections: [
        { parent: { part: null }, child: { part: "base", align: { y: "max" } } },
        { parent: { part: null, ...(turn ? { turn } : {}) }, child: { part: "drinkRoom" } },
      ],
      sites: [],
      joints: [],
      materials: [],
      images: [],
      fragments: [],
      lines: [],
      outputs,
      physics: { mass: 0.3, material: "glass" },
    });

    // Analytical volume ratio below y = 0.10 (where r = 0.05):
    // V_below / (pi/3) = 0.10 * (0.03^2 + 0.03*0.05 + 0.05^2) = 0.00049
    // V_total / (pi/3) = 0.15*(0.0063) + 0.05*(0.0052) + 0.05*(0.0012) = 0.001265
    // Exact share = 490 / 1265 = 98 / 253.
    const expectedShare: number = 98 / 253;
    const record = assembleTestModel(baseInput([
      { channel: "filling", factor: 1, to: { type: "fill", part: "drinkRoom", depth: 0.1, mass: 0.49 } },
    ]));
    const [compiled] = record.scene.outputs ?? [];
    assert.ok(compiled && compiled.to.type === "fill");
    assert.ok(!("depth" in compiled.to));
    assert.ok(Math.abs(compiled.to.share - expectedShare) < 5e-3, `got ${compiled.to.share} vs ${expectedShare}`);
    assert.equal(compiled.to.mass, 0.49);

    const fillIssues = new ModelIssues();
    const [filled] = modelFills(record.scene, fillIssues);
    assert.equal(fillIssues.errors.length, 0);
    assert.ok(nclose(filled!.rows.at(-1)!.mass.mass, 0.49 / compiled.to.share, 1e-9));

    // A tilted box (0.2 wide x 0.4 tall rotated 90 deg about Z -> 0.2 m high along model +Y)
    // filled to depth 0.05 m holds 25% of its volume.
    const tilted = assembleTestModel(
      baseInput(
        [{ channel: "filling", factor: 1, to: { type: "fill", part: "drinkRoom", depth: 0.05, mass: 2 } }],
        { type: "box", width: 0.2, height: 0.4, depth: 0.1 },
        { z: 90 },
      ),
    );
    const [tiltedOut] = tilted.scene.outputs ?? [];
    assert.ok(tiltedOut && tiltedOut.to.type === "fill");
    assert.ok(nclose(tiltedOut.to.share, 0.25, 1e-9), `got ${tiltedOut.to.share}`);

    // Invalid depth combinations are reported during assembly.
    for (const bad of [
      { type: "fill", part: "drinkRoom", depth: -0.01, mass: 0.2 } as IAutoMovieModelOutput.IDeclared["to"],
      { type: "fill", part: "drinkRoom", share: 0.5, depth: 0.1, mass: 0.2 } as unknown as IAutoMovieModelOutput.IDeclared["to"],
      { type: "fill", part: "drinkRoom", depth: 0.1, density: 1000, mass: 0.2 } as IAutoMovieModelOutput.IDeclared["to"],
      // Direct share strictly in [0, 1] (no 1e-9 overshoot), even for drawing-only fills.
      { type: "fill", part: "drinkRoom", share: 1.0000000005 } as IAutoMovieModelOutput.IDeclared["to"],
      { type: "fill", part: "drinkRoom", share: -1e-12 } as IAutoMovieModelOutput.IDeclared["to"],
      // Repose strictly in [0, 90].
      { type: "fill", part: "drinkRoom", share: 0.5, repose: -1 } as IAutoMovieModelOutput.IDeclared["to"],
      { type: "fill", part: "drinkRoom", share: 0.5, repose: 91 } as IAutoMovieModelOutput.IDeclared["to"],
    ]) {
      assert.throws(() => assembleTestModel(baseInput([{ channel: "filling", factor: 1, to: bad }])));
    }
  });

  test("rejects open-top boxes, overflowing density*volume fullMass, overshoot shares, and out-of-range repose", (): void => {
    // Open-top unit box [0,1]^3 missing its top face at y = 1 (measureBelow still integrates 1.0 m³!).
    const openTopBox: IAutoMovieModelPart = {
      id: "openBox",
      name: "openBox",
      material: null,
      attachedBone: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions: [
            0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, // bottom (0..3)
            0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, // top rim (4..7)
          ],
          normals: null,
          uvs: null,
          indices: new Uint32Array([
            // Bottom (-Y)
            0, 1, 2, 0, 2, 3,
            // Front (+Z)
            3, 2, 6, 3, 6, 7,
            // Back (-Z)
            1, 0, 4, 1, 4, 5,
            // Left (-X)
            0, 3, 7, 0, 7, 4,
            // Right (+X)
            2, 1, 5, 2, 5, 6,
          ]),
          skin: null,
        },
      },
      transform: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const openIssues = new ModelIssues();
    assert.deepEqual(
      modelFills({
        parts: [openTopBox],
        outputs: [{ channel: "filling", factor: 1, to: { type: "fill", part: "openBox", share: 0.5, density: 1000 } }],
      }, openIssues),
      [],
    );
    assert.equal(openIssues.errors.length, 1);

    const openDepthIssues = new ModelIssues();
    assert.equal(
      resolveFillOutput(
        openTopBox,
        { type: "fill", part: "openBox", depth: 0.5, density: 1000 },
        ["outputs", 0],
        openDepthIssues,
      ),
      null,
    );
    assert.equal(openDepthIssues.errors.length, 1);

    // 2 m³ closed box with density 1e308 overflows fullMass to Infinity -> rejected cleanly (no NaN row).
    const bigBox: IAutoMovieModelPart = {
      ...room,
      geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 1 } },
    };
    const overflowIssues = new ModelIssues();
    assert.deepEqual(modelFills(scene(1e308, bigBox), overflowIssues), []);
    assert.equal(overflowIssues.errors.length, 1);

    // Direct share above 1 (even by 5e-10) and repose outside [0, 90] are rejected by modelFills.
    for (const badTo of [
      { type: "fill", part: "drink", share: 1.0000000005, mass: 4 } as const,
      { type: "fill", part: "drink", share: 0.5, density: 1000, repose: -0.1 } as const,
      { type: "fill", part: "drink", share: 0.5, density: 1000, repose: 90.1 } as const,
    ]) {
      const badIssues = new ModelIssues();
      assert.deepEqual(
        modelFills({ parts: [room], outputs: [{ channel: "filling", factor: 1, to: badTo }] }, badIssues),
        [],
      );
      assert.equal(badIssues.errors.length, 1);
    }
  });

  test("indexes parts once instead of scanning the parts list for each filled room", (): void => {
    let idReads: number = 0;
    const partCount: number = 160;
    const fillCount: number = 80;
    const parts: IAutoMovieModelPart[] = Array.from({ length: partCount }, (_, i) => {
      const ownId: string = `room_${i}`;
      return {
        ...room,
        get id(): string {
          ++idReads;
          return ownId;
        },
        name: ownId,
      };
    });
    const outputs: IAutoMovieModelOutput[] = Array.from({ length: fillCount }, (_, i) => ({
      channel: `fill_${i}`,
      factor: 1,
      to: { type: "fill", part: `room_${partCount - fillCount + i}`, share: 0.5, density: 1000 },
    }));
    const issues = new ModelIssues();
    const fills = modelFills({ parts, outputs }, issues);
    assert.deepEqual(issues.errors, []);
    assert.equal(fills.length, fillCount);
    assert.ok(nclose(fills[0]!.rows.at(-1)!.mass.mass, 8, 1e-9));
    // Old parts.find scanned ~120 parts per fill (~9,600 reads); indexing reads each part.id once (160).
    assert.ok(idReads <= 320, `expected <= 320 part.id reads, got ${idReads}`);
  });
});
