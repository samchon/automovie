import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeDress } from "./AutoMovieArchetypeDress";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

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
      slope: 13,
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
  it("sews the closed sleeved bodice to the skirt at the waist without an open waist rim", (): void => {
    const result = cutGarment(AutoMovieArchetypeDress.draft(undefined, dressParams()));
    assert.ok(result.success, JSON.stringify(result));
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
    assert.ok(result.success, JSON.stringify(result));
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
    assert.ok(buttoned.success, JSON.stringify(buttoned));
    assert.deepEqual(
      buttoned.value.solids!.map(({ id }) => id).sort(),
      ["button0", "button1", "button2", "leftCuffButton", "rightCuffButton"],
    );

    const gathered = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({
        skirt: { gather: 1.4, pockets: { front: 0.14 } },
      })),
    );
    assert.ok(gathered.success, JSON.stringify(gathered));
    assert.ok(gathered.value.sites.some(({ id }) => id === "frontLeftPocket"));

    const zipped = cutGarment(
      AutoMovieArchetypeDress.draft(undefined, dressParams({
        skirt: { zip: [0.25, 0.5, 0.75] },
      })),
    );
    assert.ok(zipped.success, JSON.stringify(zipped));
    assert.deepEqual(zipped.value.closures.map(({ id }) => id), ["zip.0", "zip.1", "zip.2"]);
    assert.deepEqual(zipped.value.solids!.map(({ id }) => id), ["zipPull"]);
    assert.deepEqual(
      zipped.value.sites.find(({ id }) => id === "zipPull")!.stops!.map(({ closure }) => closure),
      ["zip.0", "zip.1", "zip.2"],
    );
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
