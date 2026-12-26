import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieCompilerFinding,
  IAutoMovieDressingSurface,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { UNDERWEAR_CUTS } from "../../internal/underwear/UNDERWEAR_CUTS";
import { AutoMovieArchetypeDressing as D } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypePatch as Patch } from "./AutoMovieArchetypePatch";
import { AutoMovieArchetypePattern } from "./AutoMovieArchetypePattern";
import { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";

const FABRIC: IAutoMovieGarmentFabric = {
  id: "knit",
  density: 0.2,
  thickness: 0.001,
  warp: 600,
  weft: 400,
  shear: 50,
  bending: 0.0001,
  damping: 0,
};

/** A neutral cylindrical trunk with the limb landmarks underwear reads. */
function wearer(halfWidth: number = 0.135): IAutoMovieDressingSurface {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= 120; ++row)
    for (let column = 0; column < 32; ++column) {
      const angle: number = (Math.PI * column) / 16;
      positions.push(
        halfWidth * AutoMovieGeometryMath.cos(angle),
        (40 + row) / 100,
        0.135 * AutoMovieGeometryMath.sin(angle),
      );
      if (row === 120) continue;
      const a: number = row * 32 + column;
      const b: number = row * 32 + ((column + 1) % 32);
      indices.push(a, a + 32, b, b, a + 32, b + 32);
    }
  const bottom: number = positions.length / 3;
  positions.push(0, 0.4, 0);
  const top: number = positions.length / 3;
  positions.push(0, 1.6, 0);
  for (let column = 0; column < 32; ++column) {
    const next: number = (column + 1) % 32;
    indices.push(bottom, column, next);
    indices.push(top, 120 * 32 + next, 120 * 32 + column);
  }
  return {
    type: "surface",
    sections: { waist: { x: 0, y: 1, z: 0 } },
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
    joints: {
      leftUpperLeg: { x: 0.09, y: 0.9, z: 0 },
      rightUpperLeg: { x: -0.09, y: 0.9, z: 0 },
      leftLowerLeg: { x: 0.09, y: 0.45, z: 0 },
      rightLowerLeg: { x: -0.09, y: 0.45, z: 0 },
      leftUpperArm: { x: 0.18, y: 1.45, z: 0 },
      rightUpperArm: { x: -0.18, y: 1.45, z: 0 },
    },
  };
}

const PARAMS: AutoMovieArchetypeUnderwear.IParams = {
  measures: {
    waist: 0.76,
    hips: 0.96,
    seat: 1.0,
    upperLeg: 0.55,
    chest: 1.0,
    neck: 0.38,
    shoulderToShoulder: 0.42,
    shoulderSlope: 20,
    hpsToBust: 0.28,
    hpsToWaistBack: 0.42,
    waistToArmpit: 0.2,
    waistToUnderbust: "block",
    waistToHips: 0.2,
    waistToSeat: 0.25,
    waistToUpperLeg: 0.3,
    crossSeam: 0.7,
    crossSeamFront: 0.35,
  },
  support: {
    at: { x: 0, y: 1, z: 0 },
    fabric: FABRIC,
    clearance: 0.002,
    stretch: 0.5,
  },
  segments: 8,
  allowance: 0.006,
  spacing: 0.06,
};

const BOTH: IAutoMovieHumanUnderwear = {
  top: "bra",
  bottom: "boxerBriefs",
  color: "#124155",
};

function fitUnderwear(
  skin: IAutoMovieDressingSurface,
  params: AutoMovieArchetypeUnderwear.IParams,
  choice: IAutoMovieHumanUnderwear,
): IAutoMovieResult<
  IAutoMovieModelProducts["fit"],
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
  IAutoMovieModelProducts["fit"] | null
> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return compiler.model.product(
      {
        type: "dressing",
        id: "sports",
        wearer: skin,
        ...AutoMovieArchetypeUnderwear.draft(undefined, params, choice),
      },
      { type: "fit" },
    );
  } finally {
    compiler.close();
  }
}
describe("AutoMovieArchetypeUnderwear", (): void => {
  test("joins either lower cut to a bra through four stretch panels without an open waist", () => {
    const top = AutoMovieArchetypeUnderwear.block("bra", PARAMS, { id: "bra", attachedWaist: true });
    const order = ["frontLeft", "backLeft", "backRight", "frontRight"] as const;
    const trunk = order.map((id) => G.strip({
      id, width: 0.19, length: 0.25, allowance: PARAMS.allowance,
    }));
    for (const garment of ["briefs", "boxerBriefs"] as const) {
      const lower = AutoMovieArchetypeUnderwear.block(garment, PARAMS, { id: "lower", attachedWaist: true });
      const cut = cutGarment(G.draft(undefined, {
        id: garment, density: FABRIC.density, spacing: PARAMS.spacing,
        parts: [
          top, lower, ...trunk,
          ...order.flatMap((q, i) => [
            G.join({ id: `band.${q}`, a: top.ports[`band.${q}`]!, b: trunk[i]!.ports.top!, ease: "spread" }),
            G.join({ id: `waist.${q}`, a: trunk[i]!.ports.bottom!, b: lower.ports[`waist.${q}`]!, ease: "spread" }),
            G.join({ id: q, a: trunk[i]!.ports.right!, b: trunk[(i + 1) % order.length]!.ports.left! }),
          ]),
        ],
      }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      assert.deepEqual(cut.value.holds, []);
      assert.deepEqual(cut.value.topology!.rims.map((rim) => rim.names[0]).sort(), [
        "bra.left.armhole", "bra.neck", "bra.right.armhole", "lower.left.leg", "lower.right.leg",
      ]);
    }
  });

  for (const halfWidth of [0.135, 0.125])
  test(`layers a dressing patch under a sports set without consuming its free openings at width ${2 * halfWidth}`, (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const set = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH);
      const patch = Patch.draft(undefined, {
        density: FABRIC.density, cut: {
          id: "gauze", grain: { x: 0, y: 1 }, allowance: 0,
          shape: { type: "strip", width: 0.04, length: 0.08 },
          placement: { translation: { x: 0, y: 0, z: 0 } },
        },
      });
      const layer = D.layer({
        ...PARAMS.support, id: "dressing", garment: patch, color: "#ffffff",
        at: { x: 0, y: 1.3, z: 0.136 }, clearance: 0.001,
      });
      const skin: IAutoMovieDressingSurface = wearer(halfWidth);
      const stack = D.draft(undefined, {
        id: "sports", wearer: skin, coverage: set.coverage, layers: [layer, set.layers],
      });
      const result = compiler.model.product(stack, { type: "layers" });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      assert.deepEqual(result.value.map(({ id, cut }) => [
        id, cut.topology!.rims.map((r) => r.names[0]).sort(),
      ]), [
        ["dressing", ["gauze.rim"]],
        ["boxerBriefs", ["left.leg", "right.leg", "waist"]],
        ["bra", ["band", "left.armhole", "neck", "right.armhole"]],
      ]);
      const fit = compiler.model.product(stack, { type: "fit" });
      assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
      const report = fit.value.update(
        skin.positions,
        fit.value.layers.map(({ positions }) => new Float32Array(positions.length)),
        true,
      );
      assert.equal(report.contacts?.length, 6, JSON.stringify(report));
      assert.deepEqual(report.contacts!.map(({ inner, outer }) => `${inner ?? "skin"}:${outer}`).sort(), [
        "boxerBriefs:bra", "dressing:boxerBriefs", "dressing:bra",
        "skin:boxerBriefs", "skin:bra", "skin:dressing",
      ]);
      for (const contact of report.contacts!) assert.ok(contact.gap >= 0, JSON.stringify(contact));
    } finally {
      compiler.close();
    }
  });

  test("cuts the named waist arc of the selected dressing", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const added = compiler.add({
        type: "dressing",
        id: "stand",
        wearer: wearer(),
        layers: [],
      });
      assert.ok(added.success, JSON.stringify(added));
      const dressing = { target: "dressing", id: "stand" } as const;
      const waist = compiler.model.product(dressing, { type: "section", name: "waist" });
      assert.ok(waist.success, JSON.stringify(waist));
      const block = AutoMovieArchetypePattern.draft(undefined, [{
        id: "quarter",
        waist: { type: "section", section: "waist", arc: "frontLeft" },
        ease: 0,
        hem: 0.3,
        length: 0.5,
        allowance: 0,
        grain: { x: 0, y: 1 },
      }]);
      const cut = compiler.model.product(block, { type: "cut", dressing });
      assert.ok(cut.success, JSON.stringify(cut));
      assert.equal(cut.value.solution["quarter.width"], waist.value.frontLeft);
    } finally {
      compiler.close();
    }
  });
  test("holds the Bruce rim one rise above the high hip and keeps the bra at its own origin", (): void => {
    const set = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH);
    const [boxer, bra] = set.layers;
    assert.ok(boxer && bra);
    // Both are placed about the same waist. The boxer's cut says how far below it is held.
    for (const { at } of [boxer, bra]) assert.deepEqual(at, { x: 0, y: 1, z: 0 });
    const compiler = new AutoMovieCompiler();
    try {
      const cut = compiler.model.product(boxer.garment, { type: "cut" });
      assert.ok(cut.success, JSON.stringify(cut));
      // A 100 mm thigh drop gives a 10 mm rise from the hips, 200 mm below the waist.
      const level = cut.value.holds[0]!.level!;
      assert.ok(Math.abs(level - (0.01 - 0.2)) < 1e-12);
      for (const placement of Object.values(cut.value.placements))
        assert.ok(Math.abs(level + placement.translation.y + 0.2) < 1e-12);
    } finally {
      compiler.close();
    }
  });

  test("the close cut changes the block ease without changing the wearer or fit gates", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const normal = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH);
      const close = AutoMovieArchetypeUnderwear.draft(undefined, { ...PARAMS, fit: "close" }, BOTH);
      assert.deepEqual(close.coverage, normal.coverage);
      const worn = (set: AutoMovieArchetypeUnderwear.ISet) => set.layers.map(({ garment: _, ...layer }) => layer);
      assert.deepEqual(worn(close), worn(normal));
      for (const set of [normal, close]) {
        const [boxer, bra] = set.layers;
        const lower = compiler.model.product(boxer!.garment, { type: "cut" });
        const upper = compiler.model.product(bra!.garment, { type: "cut" });
        assert.ok(lower.success, lower.success ? "" : JSON.stringify(lower.errors));
        assert.ok(upper.success, upper.success ? "" : JSON.stringify(upper.errors));
        const fitted = set === close;
        const cuts = UNDERWEAR_CUTS[fitted ? "close" : "block"];
        // The seat, 1.0 m, is wider than the hips, 0.96 m.
        assert.equal(lower.value.solution.girth, cuts.boxerBriefs.hips);
        assert.equal(lower.value.solution.thigh, 0.55 * cuts.boxerBriefs.leg);
        assert.equal(lower.value.solution.height, fitted ? (0.35 - 0.2) * Number(cuts.boxerBriefs.height) : 0.3 - 0.2);
        assert.equal(upper.value.solution.chestWidth, cuts.bra.chest / 4);
        assert.equal(upper.value.solution.slopeAngle, 20);
        assert.equal(upper.value.solution.shoulder, 0.42 * 0.5 * cuts.bra.shoulder);
        assert.equal(upper.value.solution.band, (0.42 + PARAMS.measures.waistToHips) * cuts.bra.bandHeight);
        // The block shortens the way to the armpit by 2 % for its depth and half of 5 % for the biceps.
        assert.equal(upper.value.solution.underarm, 0.42 - 0.2 * cuts.bra.underarm);
        if (fitted) {
          const underbust = 0.42 - 0.42 / 6;
          assert.equal(upper.value.solution.bustDrop, (underbust - 0.28) * 0.5);
          assert.ok(
            upper.value.solution.hemWidth! < upper.value.solution.chestWidth! &&
              upper.value.solution.hemWidth! > upper.value.solution.waistWidth!,
            "close bra hem tapers between waistWidth and chestWidth",
          );
        }
      }
    } finally {
      compiler.close();
    }
  });

  test("cuts each garment by the author's own figures", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const own = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...PARAMS,
        cut: { bra: { chest: 0.9, bandHeight: 0.05 }, boxerBriefs: { hips: 0.8, rise: 0.2 } },
      }, BOTH);
      const [boxer, bra] = own.layers.map(({ garment }) => compiler.model.product(garment, { type: "cut" }));
      assert.ok(boxer?.success, JSON.stringify(boxer));
      assert.ok(bra?.success, JSON.stringify(bra));
      assert.equal(boxer.value.solution.girth, 1.0 * 0.8);
      // A figure that the author leaves out stays the block's.
      assert.equal(boxer.value.solution.thigh, 0.55 * UNDERWEAR_CUTS.block.boxerBriefs.leg);
      // 100 mm from the hips, 200 mm below the waist, to the thigh, and a fifth of it above them.
      assert.ok(Math.abs(boxer.value.holds[0]!.level! - (0.02 - 0.2)) < 1e-12);
      assert.equal(bra.value.solution.chestWidth, 0.9 / 4);
      assert.equal(bra.value.solution.band, (0.42 + PARAMS.measures.waistToHips) * 0.05);
      const wide = compiler.model.product(
        AutoMovieArchetypeUnderwear.draft(undefined, { ...PARAMS, cut: { bra: { strapWidth: 0.95 } } }, BOTH).layers[1]!.garment,
        { type: "cut" },
      );
      assert.ok(!wide.success);
      assert.ok(wide.errors.some(({ path }) => path.includes("strapWidth")), JSON.stringify(wide.errors));
    } finally {
      compiler.close();
    }
  });

  test("cuts briefs alone, held at the waist and asked to cover the pelvis only", (): void => {
    const set = AutoMovieArchetypeUnderwear.draft(
      undefined,
      PARAMS, { ...BOTH, top: "none", bottom: "briefs" },
    );
    assert.deepEqual(set.layers.map(({ id }) => id), ["briefs"]);
    assert.deepEqual(set.coverage.regions.map(({ name }) => name), ["pelvis"]);
    const compiler = new AutoMovieCompiler();
    try {
      const cut = compiler.model.product(set.layers[0]!.garment, { type: "cut" });
      assert.ok(cut.success, JSON.stringify(cut));
      assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id).sort(),
        ["left.back", "left.front", "right.back", "right.front"]);
      assert.deepEqual(cut.value.holds.map(({ opening }) => opening), ["waist"]);
      // One waist and two legs stay open.
      assert.deepEqual(cut.value.topology!.rims.map(({ names }) => names[0]).sort(), ["left.leg", "right.leg", "waist"]);
    } finally {
      compiler.close();
    }
  });

  test("ends the bra at the measured underbust", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [waistToUnderbust, level] of [["block", 0.42 - 0.42 / 6], [0.08, 0.42 - 0.08]] as const) {
        const set = AutoMovieArchetypeUnderwear.draft(
          undefined,
          { ...PARAMS, measures: { ...PARAMS.measures, waistToUnderbust } }, { ...BOTH, bottom: "none" },
        );
        const cut = compiler.model.product(set.layers[0]!.garment, { type: "cut" });
        assert.ok(cut.success, JSON.stringify(cut));
        const hem = cut.value.pattern.panels.find(({ id }) => id === "left.front")!.edges.find(({ id }) => id === "hem")!;
        assert.ok(hem.points.every(({ y }) => Math.abs(y + level) < 1e-12), JSON.stringify(hem.points));
      }
    } finally {
      compiler.close();
    }
  });

  test("omits a garment chosen as none, leaving no layer to cover its region", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    const bare = fitUnderwear(
      skin,
      PARAMS,
      { top: "none", bottom: "none", color: "#124155" },
    );
    assert.ok(bare.success, JSON.stringify(bare));
    assert.equal(bare.value.layers.length, 0);
  });

  test("refuses negative stretch and clearance below half the fabric thickness", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    for (const [change, field] of [
      [{ stretch: -0.1 }, "stretch"],
      [{ clearance: 0 }, "clearance"],
    ] satisfies [Partial<AutoMovieArchetypeUnderwear.IParams["support"]>, string][]) {
      const fit = fitUnderwear(
        skin,
        { ...PARAMS, support: { ...PARAMS.support, ...change } },
        BOTH,
      );
      assert.ok(!fit.success, field);
      assert.ok(
        fit.errors.some((error) => error.path === `$.layers[0].${field}`),
        `${field}: ${JSON.stringify(fit.errors)}`,
      );
    }
  });

  test("refuses an invalid underwear colour by its layer path", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    const fit = fitUnderwear(skin, PARAMS, {
      ...BOTH,
      color: "not-a-colour",
    });
    assert.ok(!fit.success);
    assert.ok(
      fit.errors.some((error) => error.path === "$.layers[0].color"),
      JSON.stringify(fit.errors),
    );
  });

  test("refuses impossible measures with their public fields", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    const bad = fitUnderwear(
      skin,
      {
        ...PARAMS,
        measures: {
          ...PARAMS.measures,
          chest: -0.5,
          hpsToBust: Number.NaN,
        },
      },
      BOTH,
    );
    assert.ok(!bad.success);
    const paths = bad.errors.map((error) => error.path);
    assert.ok(paths.some((path) => path.includes("chest")), paths.join(", "));
    assert.ok(paths.some((path) => path.includes("hpsToBust")), paths.join(", "));
  });

  test("draws each garment by the author's own proportions", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const { BLOCKS } = AutoMovieArchetypeUnderwear;
      const [boxer, bra] = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...PARAMS,
        block: { bra: { pitch: 0.95 }, boxerBriefs: { leg: { inset: 0.32, back: 0.33 } } },
      }, BOTH).layers.map(({ garment }) => compiler.model.product(garment, { type: "cut" }));
      assert.ok(boxer?.success, JSON.stringify(boxer));
      assert.ok(bra?.success, JSON.stringify(bra));
      const { thigh, legBack, legSide, gusset, tipShort } = boxer.value.solution;
      assert.ok(Math.abs(legBack! / thigh! - 0.33) < 1e-12);
      // The side takes what the inset and the back leave.
      assert.ok(Math.abs(legSide! / thigh! - 0.35) < 1e-12);
      assert.ok(Math.abs(-tipShort! / gusset! - BLOCKS.boxerBriefs.tusk) < 1e-12);
      assert.ok(Math.abs(bra.value.solution.pitch! / bra.value.solution.shoulder! - 0.95) < 1e-12);
      const [briefs] = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...PARAMS,
        block: { briefs: { back: { ...BLOCKS.briefs.back, plain: 1 } } },
      }, { ...BOTH, bottom: "briefs" }).layers;
      const cut = compiler.model.product(briefs!.garment, { type: "cut" });
      assert.ok(!cut.success);
      assert.ok(cut.errors.some(({ path }) => path === "$.block.briefs.back.plain"), JSON.stringify(cut.errors));
    } finally {
      compiler.close();
    }
  });
});
