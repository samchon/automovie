import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeDress } from "./AutoMovieArchetypeDress";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";
import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

function dressParams(
  change: {
    readonly bodice?: Partial<AutoMovieArchetypeDress.ISleevedBodice>;
    readonly skirt?: Partial<AutoMovieArchetypeDress.ISkirt>;
  } = {},
): AutoMovieArchetypeDress.IParams {
  return {
    density: 0.18,
    segments: 8,
    spacing: 0.05,
    allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
    bodice: {
      left: {
        shoulder: 0.19,
        arm: 0.28,
        ease: 0.04,
        length: 0.22,
        cuff: 0.32,
        passage: 0.28,
        lowered: 0,
        forward: 0,
      },
      chest: quarters(0.23),
      chestEase: quarters(0.02),
      waist: quarters(0.18),
      waistEase: quarters(0.01),
      levels: [],
      torso: 0.42,
      depth: 0.19,
      slope: { front: 13, back: 13 },
      halfNeck: 0.075,
      frontDrop: 0.09,
      backDrop: 0.025,
      placket: 0.015,
      band: 0.02,
      ...change.bodice,
    },
    skirt: {
      length: 0.55,
      hipDrop: 0.18,
      hip: quarters(0.24),
      hipEase: quarters(0.01),
      dart: { centre: 0.07, depth: 0.09 },
      inclination: 6,
      flare: 1.2,
      ...change.skirt,
    },
  };
}

describe("AutoMovieArchetypeDress", (): void => {
  it("joins asymmetric waist arcs across darted and undarted skirt quarters", () => {
    const cut = cutGarment(AutoMovieArchetypeDress.draft(undefined, dressParams({
      bodice: {
        chest: { frontLeft: 0.22, frontRight: 0.23, backLeft: 0.24, backRight: 0.25 },
        waist: { frontLeft: 0.17, frontRight: 0.18, backLeft: 0.19, backRight: 0.20 },
        plies: { hem: 4 },
      },
      skirt: {
        hip: { frontLeft: 0.24, frontRight: 0.18, backLeft: 0.19, backRight: 0.25 },
      },
    })));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { seams, pattern, topology } = cut.value;
    // Both faces taper by the same amount on each side, leaving each waist arc its own ease.
    for (const [id, expected, count] of [
      ["front.left", 0.18, 2], ["front.right", 0.19, 1],
      ["back.left", 0.20, 1], ["back.right", 0.21, 2],
    ] as const) {
      const join = seams.find((seam) => seam.id === `waist.${id}`)!;
      assert.equal(join.b.length, count);
      for (const spans of [join.a, join.b]) {
        let length: number = 0;
        for (const span of spans) {
          const panel = pattern.panels.find((p) => p.id === span.panel)!;
          const { points } = panel.edges.find((e) => e.id === span.edge)!;
          for (let i = 1; i < points.length; ++i) {
            const dx: number = points[i]!.x - points[i - 1]!.x;
            const dy: number = points[i]!.y - points[i - 1]!.y;
            length += Math.sqrt(dx * dx + dy * dy);
          }
        }
        assert.ok(nclose(length, expected, 1e-9), `${id} measured ${length}`);
      }
    }
    assert.equal(topology!.finishes!.find((f) => f.opening === "hem")!.plies, 4);
    assert.deepEqual(topology!.rims.map((rim) => rim.names[0]).sort(), ["hem", "left.cuff", "neck", "right.cuff"]);
  });

  it("sews the closed sleeved bodice to the skirt at the waist without an open waist rim", (): void => {
    const result = cutGarment(AutoMovieArchetypeDress.draft(undefined, dressParams()));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const { seams, topology, sites, holds } = result.value;
    assert.equal(holds.length, 0);
    for (const id of ["waist.front.left", "waist.front.right", "waist.back.left", "waist.back.right"])
      assert.ok(seams.some((seam) => seam.id === id), id);
    const rims = topology!.rims.map(({ names }) => [...new Set(names)].sort()).sort();
    assert.deepEqual(rims, [["hem"], ["left.cuff"], ["neck"], ["right.cuff"]]);
    assert.deepEqual(
      sites.map(({ id }) => id).sort(),
      ["leftCuffEdge", "leftHem", "rightCuffEdge", "rightHem", "wear"],
    );
  });

  it("cuts a sleeveless dress with open armholes and no sleeves", (): void => {
    const base = dressParams();
    const { left: _l, band: _b, cuffFabric: _cf, ...bodice } = base.bodice as AutoMovieArchetypeDress.ISleevedBodice;
    const result = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, {
        ...base,
        bodice: { ...bodice, sleeveless: true, left: { shoulder: 0.19 } },
      }),
    );
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const rims = result.value.topology!.rims.map(({ names }) => [...new Set(names)].sort()).sort();
    assert.deepEqual(rims, [["hem"], ["left.armhole"], ["neck"], ["right.armhole"]]);
    assert.deepEqual(
      result.value.sites.map(({ id }) => id).sort(),
      ["leftArmhole", "leftHem", "rightArmhole", "rightHem", "wear"],
    );
  });

  it("cuts a buttoned shirtdress, a gathered-waist dress, and a side-zip dress with travelling slider", (): void => {
    const buttoned = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({
        bodice: { closed: false, stations: [0.08, 0.18, 0.28] },
      })),
    );
    assert.ok(buttoned.success, buttoned.success ? "" : JSON.stringify(buttoned));
    assert.equal(buttoned.value.topology!.finishes!.find((f) => f.opening === "hem")!.plies, 3);
    assert.deepEqual(
      buttoned.value.solids!.map(({ id }) => id).sort(),
      ["button0", "button1", "button2", "leftCuffButton", "rightCuffButton"],
    );

    const gathered = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({
        skirt: { gather: 1.4, pockets: { front: 0.14 } },
      })),
    );
    assert.ok(gathered.success, gathered.success ? "" : JSON.stringify(gathered));
    assert.equal(gathered.value.topology!.finishes!.find((f) => f.opening === "hem")!.plies, 2);
    assert.ok(gathered.value.sites.some(({ id }) => id === "frontLeftPocket"));

    const zipped = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({
        skirt: { zip: [0.25, 0.5, 0.75] },
      })),
    );
    assert.ok(zipped.success, zipped.success ? "" : JSON.stringify(zipped));
    assert.deepEqual(zipped.value.closures.map(({ id }) => id), ["zip.0", "zip.1", "zip.2"]);
    assert.deepEqual(zipped.value.solids!.map(({ id }) => id), ["zipPull"]);
    assert.deepEqual(
      zipped.value.sites.find(({ id }) => id === "zipPull")!.stops!.map(({ closure }) => closure),
      ["zip.0", "zip.1", "zip.2"],
    );
  });

  it("draws the skirt below the bodice by the author's own darts, block, hem and mouths", (): void => {
    const slider = { shape: { type: "sphere", radius: 0.004 }, mass: 0.003 } as const;
    const depths = { frontLeft: 0.06, frontRight: 0.07, backLeft: 0.08, backRight: 0.09 };
    const dart = Object.fromEntries(Object.entries(depths).map(([id, depth]) => [id, { centre: 0.07, depth }])) as
      Record<keyof typeof depths, AutoMovieArchetypeDress.IDart>;
    const cut = (skirt: Partial<AutoMovieArchetypeDress.ISkirt> = {}) => {
      const result = cutGarment(AutoMovieArchetypeDress.draft(undefined, dressParams({
        skirt: { dart, lowAngle: 4, block: { back: 1.1 }, zip: [0.25, 0.75], slider, pockets: { back: 0.12 }, ...skirt },
      })));
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      return result.value;
    };
    const { solution, solids, pattern, placements } = cut();
    // The back rises a tenth of the hip's drop of 0.18 m, and its darts end below the same waist.
    for (const [id, depth] of [["front.left", 0.06], ["front.right", 0.07], ["back.left", 0.098], ["back.right", 0.108]] as const)
      assert.ok(nclose(solution[`${id}.depth`]!, depth, 1e-12), id);
    assert.deepEqual(solids!.map(({ id, mass }) => [id, mass]), [["zipPull", 0.003]]);
    // A quarter of the hip's 1.0 m, and its share of a fifth more.
    const lowered = AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(4)) * 0.3;
    for (const [face, left] of [["front", 1], ["back", -1]] as const) {
      const { points } = pattern.panels.find(({ id }) => id === face)!.edges.find(({ id }) => id === "hem")!;
      for (const { x, y } of [points[0]!, points.at(-1)!])
        assert.ok(nclose(y, -0.55 - Math.sign(x) * left * lowered, 1e-12), `${face} ${x} ${y}`);
      assert.ok(nclose(placements[face]!.translation.y, placements["left.front"]!.translation.y, 1e-12), face);
    }
    const mouth = (value: ReturnType<typeof cut>): number => {
      const { points } = value.pattern.panels.find(({ id }) => id === "back")!.openings![0]!.lips[0];
      return Math.abs(points.at(-1)!.x - points[0]!.x);
    };
    const { width } = AutoMovieArchetypeSkirt.MOUTHS.back;
    assert.ok(nclose(mouth(cut({ mouths: { back: { width: 0.4 } } })) / mouth(cut()), 0.4 / width, 1e-9));
  });

  it("reports out-of-range skirt gather and bodice/skirt measures by their public paths", (): void => {
    const badGather = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({ skirt: { gather: 0.8 } })),
    );
    assert.ok(!badGather.success);
    assert.ok(badGather.errors.some(({ path }) => path === "$.skirt.gather"), JSON.stringify(badGather.errors));

    const badLength = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({ skirt: { length: 0 } })),
    );
    assert.ok(!badLength.success);
    assert.ok(badLength.errors.some(({ path }) => path === "$.skirt.length"), JSON.stringify(badLength.errors));
  });

  it("carries the author's fabric onto the cut and a separate skirt fabric onto skirt panels", (): void => {
    const fabric: NonNullable<AutoMovieArchetypeDress.IParams["fabric"]> = {
      id: "cotton-poplin",
      thickness: 0.0006,
      warp: 550,
      weft: 420,
      shear: 70,
      bending: 0.00004,
      damping: 0.015,
      friction: 0.5,
    };
    const skirtFabric: NonNullable<AutoMovieArchetypeDress.ISkirt["fabric"]> = {
      id: "silk-organza",
      density: 0.06,
      thickness: 0.00025,
      warp: 480,
      weft: 460,
      shear: 60,
      bending: 0.00002,
      damping: 0.01,
      friction: 0.5,
    };
    const plain = cutGarment(AutoMovieArchetypeDress.draft(undefined, dressParams()));
    const dressed = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, {
        ...dressParams({ skirt: { fabric: skirtFabric } }),
        fabric,
      }),
    );
    assert.ok(plain.success && dressed.success, JSON.stringify([plain, dressed]));
    assert.equal(plain.value.fabric, undefined);
    assert.deepEqual(dressed.value.fabric, fabric);
    assert.deepEqual(
      dressed.value.pattern.panels
        .filter(({ fabric: own }) => own?.id === "silk-organza")
        .map(({ id }) => id)
        .sort(),
      ["back", "front"],
    );
  });
});
