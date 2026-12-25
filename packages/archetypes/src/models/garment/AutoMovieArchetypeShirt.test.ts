import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { listUnnamedMeasures } from "../../internal/test/archetypes/listUnnamedMeasures";
import { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

/** A shirt for a 1.0 m chest and a 0.92 m hip, ease and sleeve measured on a standing adult. */
function params(
  change: Partial<AutoMovieArchetypeShirt.IParams> = {},
): AutoMovieArchetypeShirt.IParams {
  return {
    left: {
      shoulder: 0.21,
      arm: 0.3,
      ease: 0.04,
      length: 0.62,
      cuff: 0.24,
      passage: 0.22,
      lowered: 0,
      forward: 0,
    },
    chest: quarters(1.0 / 4),
    chestEase: quarters(0.02),
    hip: quarters(0.92 / 4),
    hipEase: quarters(0.02),
    levels: [],
    allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
    density: 0.12,
    torso: 0.7,
    depth: 0.2,
    slope: 13,
    halfNeck: 0.08,
    frontDrop: 0.08,
    backDrop: 0.02,
    placket: 0.02,
    band: 0.04,
    stations: [0.1, 0.25, 0.4, 0.55],
    segments: 8,
    ...change,
  };
}

describe("AutoMovieArchetypeShirt", (): void => {
  it("cuts a shirt from a body's measures", (): void => {
    const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params()));
    assert.ok(cut.success, JSON.stringify(cut));
  });

  it("cuts a larger shirt for a larger chest", (): void => {
    const small = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params()));
    const large = cutGarment(AutoMovieArchetypeShirt.draft(undefined,
      params({ chest: quarters(1.2 / 4), hip: quarters(1.12 / 4) }),
    ));
    assert.ok(small.success && large.success);
    // Each quarter is measured outward from its centre line, so its underarm lies at its width.
    const girth = ({ pattern: { panels } }: typeof small.value): number =>
      ["left.front", "left.back", "right.front", "right.back"].reduce((sum, id) => {
        const { points } = panels.find((panel) => panel.id === id)!.edges.find((edge) => edge.id === "armhole")!;
        return sum + Math.max(...points.map(({ x }) => Math.abs(x)));
      }, 0);
    // The chest and four times 20 mm of ease.
    assert.ok(Math.abs(girth(small.value) - 1.08) < 1e-9, `${girth(small.value)}`);
    assert.ok(Math.abs(girth(large.value) - 1.28) < 1e-9, `${girth(large.value)}`);
  });

  it("meshes a collar as finely as its author states", (): void => {
    const collar = { standHeight: 0.03, leafWidth: 0.05 };
    const particles = (spacing?: number): number =>
      cutShirt({ spacing: 0.05, collar: { ...collar, ...(spacing === undefined ? {} : { spacing }) } })
        .topology!.panels.filter((panel) => panel === "stand" || panel === "leaf").length;
    assert.ok(particles(0.01) > particles());
    const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ collar: { ...collar, spacing: 0 } })));
    assert.ok(!cut.success);
    assert.ok(cut.errors.some(({ path }) => path === "$.collar.spacing"), JSON.stringify(cut.errors));
  });

  it("cuts a waist that is wider than the chest, with a hem as wide", (): void => {
    const { solution } = cutShirt({ levels: [{ drop: 0.3, arcs: quarters(0.28), ease: quarters(0.02) }] });
    for (const side of ["left", "right"]) {
      assert.ok(Math.abs(solution[`${side}.level0.front`]! - 0.3) < 1e-12);
      assert.equal(solution[`${side}.hem.front`], solution[`${side}.level0.front`]);
    }
  });

  it("gives every level its own ease, and bulges nowhere between them", (): void => {
    const stated = [[0.1, 0.24], [0.25, 0.3], [0.35, 0.28]] as const;
    const { pattern: { panels }, solution } = cutShirt({
      levels: stated.map(([drop, arc]) => ({ drop, arcs: quarters(arc), ease: quarters(0.02) })),
    });
    for (const id of ["left.front", "left.back", "right.front", "right.back"]) {
      const { edges } = panels.find((panel) => panel.id === id)!;
      const points = edges.filter((edge) => edge.id.startsWith("side")).flatMap((edge) => edge.points);
      // From the underarm down, where 0.27 m is the eased chest and the hem as wide as the last level.
      const places = [[0, 0.27], ...stated.map(([drop, arc]) => [drop, arc + 0.02]), [0.5, 0.3]] as const;
      const down = (y: number): number => solution.underarm! - y;
      for (const [drop, width] of places)
        assert.ok(points.some(({ x, y }) => Math.hypot(Math.abs(x) - width!, down(y) - drop!) < 1e-9), `${id} ${drop}`);
      for (const { x, y } of points) {
        const next = places.findIndex(([drop], i) => i > 0 && down(y) <= drop! + 1e-9);
        const [a, b] = [places[next - 1]![1]!, places[next]![1]!];
        assert.ok(Math.abs(x) > Math.min(a, b) - 1e-9 && Math.abs(x) < Math.max(a, b) + 1e-9, `${id} ${x} ${y}`);
      }
    }
  });

  it("cuts the shoulder at the measured slope", (): void => {
    // The steepest shoulder turns the neckline tighter than an allowance of 10 mm.
    const allowance = { ...params().allowance, neck: 0.006 };
    for (const slope of [0, 13, 25]) {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ slope, allowance })));
      assert.ok(cut.success, JSON.stringify(cut));
      assert.equal(cut.value.solution.slopeTurn, 180 - slope);
    }
  });

  it("cuts the front as deep as the stated length of the neckline takes", (): void => {
    for (const neckline of [0.36, 0.4]) {
      const { pattern: { panels } } = cutShirt({ frontDrop: { neckline } });
      const runs = panels.flatMap(({ edges }) => edges.filter(({ id }) => id === "neck"));
      const length: number = runs.flatMap(({ points }) => points.slice(1).map((b, i) => Math.hypot(b.x - points[i]!.x, b.y - points[i]!.y)))
        .reduce((sum, part) => sum + part, 0);
      assert.equal(runs.length, 6);
      assert.ok(Math.abs(length - neckline) < 1e-6, `${length}`);
    }
  });

  it("repeats the same cut for the same measures", (): void => {
    const first = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params()));
    const again = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params()));
    assert.deepEqual(first, again);
  });

  it("names each measure that is no number by its public field", (): void => {
    assert.deepEqual(
      listUnnamedMeasures(
        params({
          slope: 20,
          spacing: 0.05,
          levels: [
            { drop: 0.3, arcs: quarters(0.23), ease: quarters(0.02) },
          ],
        }),
        (changed) => AutoMovieArchetypeShirt.draft(undefined, changed),
      ),
      [],
    );
  });

  it("names where hands take its cuffs, and its collar and pocket if it has them", (): void => {
    const buttons: string[] = params().stations.map((_, i) => `button${i}`);
    const cuffs: string[] = [...buttons, "leftCuffButton", "leftCuffEdge", "rightCuffButton", "rightCuffEdge"].sort();
    const sites = (change: Partial<AutoMovieArchetypeShirt.IParams>): string[] => {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change)));
      assert.ok(cut.success, JSON.stringify(cut));
      return cut.value.sites.map(({ id }) => id).sort();
    };
    assert.deepEqual(sites({}), cuffs);
    assert.deepEqual(
      sites({ collar: { standHeight: 0.03, leafWidth: 0.05 }, breastPocket: true }),
      [...cuffs, "collarBack", "collarLeft", "collarRight", "pocketOpeningLeft", "topButton"].sort(),
    );
  });

  /** Cut a shirt that has to be cut. */
  function cutShirt(change: Partial<AutoMovieArchetypeShirt.IParams>) {
    const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change)));
    assert.ok(cut.success, JSON.stringify(cut));
    return cut.value;
  }

  it("has a button at each place that is named for one, on the centre front", (): void => {
    const collar = { standHeight: 0.03, leafWidth: 0.05 };
    const { placket, stations } = params();
    const { solids, sites } = cutShirt({ collar });
    assert.deepEqual(solids!.map(({ id }) => id).sort(), sites.map(({ id }) => id).filter((id) => /button/i.test(id)).sort());
    assert.ok(solids!.every(({ id, site, mass }) => id === site && mass > 0));
    // The stand ends a placket's width past the centre front.
    const middle = (id: string): number => {
      const [a, b] = solids!.find((solid) => solid.id === id)!.line;
      return (a.y + b.y) / 2;
    };
    assert.ok(Math.abs(middle("topButton") + placket) < 0.001 && Math.abs(middle("button0")) < 0.001);
    const button = { shape: { type: "sphere", radius: 0.006 }, mass: 0.002 } as const;
    assert.deepEqual(cutShirt({ button }).solids!.map(({ mass }) => mass), Array.from({ length: stations.length + 2 }, () => 0.002));
  });

  it("turns the collar's leaf down along its whole stand", (): void => {
    const { topology } = cutShirt({ collar: { standHeight: 0.03, leafWidth: 0.05 } });
    const { folds, particles } = topology!;
    assert.ok(folds!.length > 0 && folds!.every(({ degrees }) => degrees === 180));
    const uses: Map<number, number> = new Map();
    for (const corner of folds!.flatMap(({ edges }) => edges.flat()).map((v) => particles[v]!))
      uses.set(corner, (uses.get(corner) ?? 0) + 1);
    assert.deepEqual([...uses.values()].filter((count) => count !== 2), [1, 1]);
  });

  it("sews the chest pocket on by three sides", (): void => {
    const { overlays, topology } = cutShirt({ breastPocket: true });
    assert.deepEqual(overlays.map(({ panel, side, runs }) => [panel, side, runs.length]), [["left.front", "outer", 3]]);
    assert.equal(topology!.rims.filter(({ names }) => names.includes("breastPocket")).length, 1);
  });

  it("folds a sleeve that is rolled up on the cuff, on its seam or on the sleeve, all the way round", (): void => {
    const { left, band } = params();
    for (const [rolled, part] of [[band / 2, "cuff"], [band, "cuff"], [3 * band, "sleeve"]] as const) {
      const { folds, sites, topology } = cutShirt({ left: { ...left, rolled } });
      assert.equal(folds.length, 4);
      assert.ok(folds.every(({ panel, degrees }) => panel.endsWith(`.${part}`) && degrees === 180), `${rolled}`);
      assert.ok(sites.filter(({ id }) => id.includes("Cuff")).every(({ side }) => side === "inner"));
      // Both halves of a sleeve share one closed fold.
      const { particles } = topology!;
      const uses: Map<number, number> = new Map();
      for (const corner of topology!.folds!.flatMap(({ edges }) => edges.flat()).map((v) => particles[v]!))
        uses.set(corner, (uses.get(corner) ?? 0) + 1);
      assert.ok([...uses.values()].every((count) => count === 2), `${rolled}`);
    }
    for (const rolled of [0, left.length]) {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ left: { ...left, rolled } })));
      assert.ok(!cut.success);
      assert.ok(cut.errors.some(({ path }) => path === "$.left.rolled"), JSON.stringify(cut.errors));
    }
  });

  it("refuses measures that cannot be a shirt", (): void => {
    const refused: [string, Partial<AutoMovieArchetypeShirt.IParams>][] = [
      ["a negative torso", { torso: -0.7 }],
      ["a zero density", { density: 0 }],
      ["a slope of ninety degrees", { slope: 90 }],
      ["a button above the shirt", { stations: [0.1, 0.25, 5] }],
      ["a single segment", { segments: 1 }],
    ];
    for (const [name, change] of refused) {
      const cut = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params(change)));
      assert.ok(!cut.success, name);
    }
  });

  it("draws the block by the author's own shares", (): void => {
    const { BLOCK } = AutoMovieArchetypeShirt;
    const { solution } = cutShirt({ block: { pitch: 0.95, deeper: 0.01, cap: { ...BLOCK.cap, height: 0.2 } } });
    assert.ok(Math.abs(solution["left.pitch"]! - 0.21 * 0.95) < 1e-12);
    assert.ok(Math.abs(solution.deeper! - 0.01) < 1e-12);
    // The arm's girth of 0.34 m with its ease.
    assert.ok(Math.abs(solution["left.capStart"]! - 0.34 * 0.2) < 1e-12);
    // What the author leaves out stays the block's.
    assert.equal(cutShirt({}).solution["left.pitch"], 0.21 * BLOCK.pitch);
  });

  it("sews on a chest pocket of the author's own width and depth", (): void => {
    const cut = cutShirt({ breastPocket: { width: 0.4, depth: 0.6 } });
    const { edges } = cut.pattern.panels.find(({ id }) => id === "breastPocket")!;
    const length = (run: string): number => {
      const { points } = edges.find(({ id }) => id === run)!;
      const [a, b] = [points[0]!, points.at(-1)!];
      return Math.hypot(b.x - a.x, b.y - a.y);
    };
    // The front is 0.27 m wide at the chest and the armhole 0.2 m deep.
    assert.ok(Math.abs(length("mouth") - 0.27 * 0.4) < 1e-9, `${length("mouth")}`);
    assert.ok(Math.abs(length("inner") - 0.2 * 0.6) < 1e-9, `${length("inner")}`);
  });

  it("makes up the cuffs, the hem and the collar of the cloths its author states", (): void => {
    const collar = { standHeight: 0.03, leafWidth: 0.05 };
    const plies = (change: Partial<AutoMovieArchetypeShirt.IParams>) => {
      const { pieces, finishes } = AutoMovieArchetypeShirt.draft(undefined, params({ collar, ...change }));
      const of = (id: string) => pieces.find((piece) => piece.id === id)!.plies;
      return [of("left.front.cuff"), of("left.placket"), of("leaf"), finishes!.find(({ opening }) => opening === "hem")!.plies];
    };
    assert.deepEqual(plies({}), [3, 3, 3, 3]);
    assert.deepEqual(plies({ plies: { cuff: 1, hem: 2, collar: 2 } }), [1, 3, 2, 2]);
  });

  it("makes up the chest pocket of the cloths its author states", (): void => {
    const plies = (own?: Partial<AutoMovieArchetypeShirt.IPlies>) =>
      AutoMovieArchetypeShirt.draft(undefined, params({ breastPocket: true, plies: own })).finishes!
        .flatMap(({ opening, plies: count }) => (opening.startsWith("breastPocket") ? [[opening, count]] : []));
    assert.deepEqual(plies(), [["breastPocket", 2], ["breastPocket.mouth", 3]]);
    assert.deepEqual(plies({ pocket: 1, pocketMouth: 2 }), [["breastPocket", 1], ["breastPocket.mouth", 2]]);
  });

  it("names a share of the block, the pocket or the leaf that is no number by its public field", (): void => {
    const { BLOCK, POCKET, LEAF } = AutoMovieArchetypeShirt;
    const own = { block: BLOCK, breastPocket: POCKET, collar: { standHeight: 0.03, leafWidth: 0.05, leaf: LEAF } };
    assert.deepEqual(
      listUnnamedMeasures(own, (changed) => AutoMovieArchetypeShirt.draft(undefined, params(changed))),
      [],
    );
  });

  it("cuts a hem band with its own fabric when hemBand or hemFabric is stated", (): void => {
    const rib = { id: "rib-knit", density: 0.28, thickness: 0.0012, warp: 400, weft: 120, shear: 30, bending: 0.00004, damping: 0.02 } as const;
    const cut = cutShirt({ cuffFabric: rib, hemFabric: rib, hemBand: 0.05 });
    const ribbed = cut.pattern.panels.filter(({ fabric }) => fabric?.id === "rib-knit").map(({ id }) => id).sort();
    assert.deepEqual(ribbed, [
      "left.back.cuff", "left.back.hem", "left.front.cuff", "left.front.hem",
      "right.back.cuff", "right.back.hem", "right.front.cuff", "right.front.hem",
    ]);
    const bad = cutGarment(AutoMovieArchetypeShirt.draft(undefined, params({ hemBand: 0 })));
    assert.ok(!bad.success);
    assert.ok(bad.errors.some(({ path }) => path === "$.hemBand"), JSON.stringify(bad.errors));
  });

  it("cuts a closed T-shirt with sewn front, short sleeves and no buttons", (): void => {
    const base = params();
    const tee: AutoMovieArchetypeShirt.IClosed = {
      ...base,
      closed: true,
      left: { ...base.left, length: 0.22, cuff: 0.34, passage: 0.3 },
      band: 0.02,
      stations: undefined,
    };
    const result = cutGarment(AutoMovieArchetypeShirt.draft(undefined, tee));
    assert.ok(result.success, JSON.stringify(result));
    assert.equal(result.value.closures.length, 0);
    assert.equal(result.value.solids, undefined);
    assert.deepEqual(result.value.sites.map(({ id }) => id).sort(), ["leftCuffEdge", "rightCuffEdge"]);
    assert.ok(result.value.seams.some(({ id }) => id === "front"));
  });

  it("cuts a sleeveless vest, either closed pullover or open with buttons and no sleeves", (): void => {
    const { left: _l, right: _r, band: _b, cuffFabric: _cf, stations, allowance, ...torso } = params();
    const vestBase = {
      ...torso,
      sleeveless: true as const,
      left: { shoulder: 0.19 },
      allowance: { seam: allowance.seam, neck: allowance.neck, hem: allowance.hem },
    };
    const closedVest = cutGarment(AutoMovieArchetypeShirt.draft(undefined, { ...vestBase, closed: true }));
    assert.ok(closedVest.success, JSON.stringify(closedVest));
    assert.equal(closedVest.value.closures.length, 0);
    assert.equal(closedVest.value.solids, undefined);
    assert.deepEqual(closedVest.value.sites.map(({ id }) => id).sort(), ["leftArmhole", "rightArmhole"]);
    assert.ok(closedVest.value.pattern.panels.every(({ id }) => !id.endsWith(".sleeve") && !id.endsWith(".cuff")));
    const rims = closedVest.value.topology!.rims.map(({ names }) => [...new Set(names)].sort()).sort();
    assert.deepEqual(rims, [["hem"], ["left.armhole"], ["neck"], ["right.armhole"]]);

    const openVest = cutGarment(AutoMovieArchetypeShirt.draft(undefined, { ...vestBase, stations }));
    assert.ok(openVest.success, JSON.stringify(openVest));
    assert.equal(openVest.value.closures.length, stations.length);
    assert.deepEqual(
      openVest.value.solids!.map(({ id }) => id).sort(),
      stations.map((_, i) => `button${i}`).sort(),
    );
    assert.deepEqual(
      openVest.value.sites.map(({ id }) => id).sort(),
      [...stations.map((_, i) => `button${i}`), "leftArmhole", "rightArmhole"].sort(),
    );
  });
});
