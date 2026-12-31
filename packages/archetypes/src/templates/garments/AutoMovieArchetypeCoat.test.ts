import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeCoat } from "./AutoMovieArchetypeCoat";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentMeasure } from "../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

const QUARTERS = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

/** A hip-length coat over a 1.0 m chest, without the collar its kind has. */
const TORSO = {
  left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.28, passage: 0.22, lowered: 0, forward: 0 },
  chest: quarters(0.25),
  chestEase: quarters(0.03),
  hip: quarters(0.23),
  hipEase: quarters(0.04),
  levels: [],
  allowance: { seam: 0.01, neck: 0.01, hem: 0.04, cuff: 0.03 },
  density: 0.3,
  torso: 0.75,
  depth: 0.22,
  slope: { front: 13, back: 13 },
  halfNeck: 0.08,
  frontDrop: 0.2,
  backDrop: 0.02,
  placket: 0.02,
  band: 0.04,
  stations: [0.1, 0.25, 0.4, 0.55],
  segments: 8,
  pocket: { level: 0.25, centre: 0.13, width: 0.14, depth: 0.16 },
} satisfies AutoMovieArchetypeCoat.IBase & Pick<AutoMovieArchetypeCoat.ITailored, "frontDrop">;

const COLLARS = {
  tailored: { width: 0.08, standHeight: 0.03, gorge: 0.07, lapel: 0.09, notch: 0.03 },
  shawl: { width: 0.07, standHeight: 0.03 },
  shirt: { standHeight: 0.03, leafWidth: 0.05 },
} as const;

/** As long as the hem above, so its ends meet in front. */
const BELT: AutoMovieArchetypeCoat.IBelt = { level: 0.45, width: 0.04, girth: 1.08 };

const KINDS: readonly AutoMovieArchetypeCoat.IParams[] = [
  { ...TORSO, kind: "blazer", collar: COLLARS.tailored },
  { ...TORSO, kind: "overcoat", collar: COLLARS.tailored, torso: 0.95 },
  { ...TORSO, kind: "trench", collar: COLLARS.tailored, torso: 1.1 },
  { ...TORSO, kind: "cardigan", collar: COLLARS.shawl },
  { ...TORSO, kind: "casualJacket", collar: COLLARS.shirt, frontDrop: 0.08 },
];

/** The places every coat gives a hand, besides its lapels. */
const SITES: readonly string[] = [
  "backCollar", "leftCollar", "rightCollar", "frontLeftEdge", "frontRightEdge",
  "backHem", "leftHem", "rightHem", "leftCuffEdge", "leftSleeveMouth",
  "leftPocket", "rightPocket", "rightCuffEdge", "rightSleeveMouth", "wear",
  ...TORSO.stations.map((_, i) => `button${i}`),
];

function cut(params: AutoMovieArchetypeCoat.IParams): ReturnType<typeof cutGarment> {
  return cutGarment(AutoMovieArchetypeCoat.draft(undefined, params));
}

function sites(params: AutoMovieArchetypeCoat.IParams): string[] {
  const result = cut(params);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result));
  return result.value.sites.map(({ id }) => id).sort();
}

describe("AutoMovieArchetypeCoat", (): void => {
  it("joins a pocketless belted coat at the waist without closing the front", (): void => {
    const top = AutoMovieArchetypeCoat.block({
      ...KINDS[0]!, pocket: undefined, belt: BELT,
    }, { id: "jacket", attachedWaist: true });
    const tails = QUARTERS.flatMap((quarter) => {
      const tail = AutoMovieArchetypeGarmentPiece.strip({
        id: quarter, width: 0.27, length: 0.14, allowance: 0.01,
        free: { left: "slit", right: "slit", bottom: "hem" },
      });
      return [tail, AutoMovieArchetypeGarmentSeam.join({ id: quarter, a: top.ports[`waist.${quarter}`]!, b: tail.ports.top! })];
    });
    const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "tails", density: TORSO.density, parts: [top, ...tails] }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { sites, topology, overlays, closures } = result.value;
    assert.ok(sites.every(({ id }) => !/Pocket|Hem|\.wear/.test(id)));
    assert.deepEqual(overlays.map(({ panel }) => panel), ["jacket.left.back", "jacket.right.back"]);
    assert.deepEqual(closures.map(({ id }) => id), [
      "jacket.placket.0", "jacket.placket.1", "jacket.placket.2", "jacket.placket.3",
      "jacket.belt", "jacket.belt.lower",
    ]);
    const openings = new Set(topology!.rims.flatMap(({ names }) => names));
    assert.ok(openings.has("hem") && openings.has("jacket.left.placket") && openings.has("jacket.right.placket"));
    assert.ok(!openings.has("jacket.hem"));
  });

  it("keeps the pocket slits and zipper stops local to each coat block", (): void => {
    const params = { ...KINDS[3]!, zip: true, hemBand: 0.04 };
    const coat = AutoMovieArchetypeCoat.block(params, { id: "rain" });
    const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "outer", density: TORSO.density, parts: [coat] }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { topology, sites } = result.value;
    const slider = sites.find(({ id }) => id === "rain.zipPull")!;
    assert.deepEqual(slider.stops!.map(({ closure }) => closure),
      topology!.closures!.map(({ id }) => id));
    for (const side of ["left", "right"]) {
      const mouth = `rain.${side}Pocket`;
      assert.equal(topology!.rims.filter(({ names }) => names.includes(mouth)).length, 1);
      assert.ok(sites.some(({ id }) => id === mouth));
    }
    const broken = AutoMovieArchetypeCoat.block({ ...params, pocket: undefined, stations: [] }, { id: "rain" });
    const refused = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "bad", density: TORSO.density, parts: [broken] }));
    assert.ok(!refused.success && refused.errors.some(({ path }) => path === "$.rain.stations"));
  });

  it.each(KINDS.map((params) => [params.kind, params] as const))(
    "cuts a %s and names where hands take it",
    (kind, params): void => {
      const lapels = kind === "casualJacket" ? ["topButton"] : ["leftLapel", "rightLapel"];
      assert.deepEqual(sites(params), [...SITES, ...lapels].sort());
    },
  );

  it("gives a zipped front one pull that climbs the teeth as they shut", (): void => {
    const result = cut({ ...KINDS[3]!, zip: true });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const pull = result.value.sites.find(({ id }) => id === "zipPull")!;
    assert.equal(result.value.sites.filter(({ id }) => id === "zipPull").length, 1);
    assert.deepEqual(
      pull.stops!.map(({ closure }) => closure),
      TORSO.stations.map((_, i) => `placket.${i}`),
    );
    // Each stop climbs higher along the left front than the open pull below the first tooth.
    const ys: number[] = [
      pull.place.type === "line" ? pull.place.points[0]!.y / 2 : 0,
      ...pull.stops!.map(({ place }) => place.type === "mark" ? place.point.y : 0),
    ];
    assert.deepEqual(ys.slice(1), TORSO.stations);
    for (let i: number = 1; i < ys.length; ++i)
      assert.ok(ys[i]! > ys[i - 1]!, `${ys}`);
    // A slider in place of the buttons.
    assert.deepEqual(result.value.solids!.map(({ id }) => id), ["zipPull"]);
  });

  it("turns every collar down along one line from front to front", (): void => {
    for (const params of KINDS) {
      const result = cut(params);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      const { particles, folds } = result.value.topology!;
      assert.ok(folds!.every(({ degrees, edges }) => degrees === 180 && edges.length > 0));
      const uses: Map<number, number> = new Map();
      for (const corner of folds!.flatMap(({ edges }) => edges.flat()).map((v) => particles[v]!))
        uses.set(corner, (uses.get(corner) ?? 0) + 1);
      // Every particle joins two edges of the line but the two at its ends.
      assert.deepEqual([...uses.values()].filter((count) => count !== 2), [1, 1], params.kind);
    }
  });

  it("bulges the edge of a shawl where and as far as the author states", (): void => {
    for (const bulge of [undefined, { along: 0.45, out: 0.1 }]) {
      const result = cut({ ...TORSO, kind: "cardigan", collar: { ...COLLARS.shawl, bulge } });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      const { points } = result.value.pattern.panels.find(({ id }) => id === "left.lapel")!.edges.find(({ id }) => id === "outer")!;
      assert.equal(points.length, TORSO.segments + 1);
      const [from, middle, to] = [points[0]!, points[TORSO.segments / 2]!, points.at(-1)!];
      // The middle of a curve with one handle lies a quarter of each end and half of the handle out.
      const [x, y] = (["x", "y"] as const).map((axis) => 2 * middle[axis] - (from[axis] + to[axis]) / 2 - from[axis]);
      const [dx, dy] = [to.x - from.x, to.y - from.y];
      const square: number = dx * dx + dy * dy;
      const { along, out } = bulge ?? { along: 0.3, out: 0.2 };
      assert.ok(Math.abs((x! * dx + y! * dy) / square - along) < 1e-9);
      assert.ok(Math.abs((x! * dy - y! * dx) / square - out) < 1e-9);
    }
  });

  it("opens a pocket as wide and turns its lip as often as the author states", (): void => {
    for (const [own, gap, plies] of [[{}, 0.02, 2], [{ gap: 0.05, plies: 3 }, 0.05, 3]] as const) {
      const result = cut({ ...KINDS[0]!, pocket: { ...TORSO.pocket, ...own } });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      const { pattern, topology } = result.value;
      for (const side of ["left", "right"]) {
        const { lips } = pattern.panels.find(({ id }) => id === `${side}.front`)!.openings![0]!;
        const lower = lips.find(({ opening }) => opening === `${side}Pocket`)!;
        assert.equal(lower.points.length, 3);
        // The slit is as wide in its middle as this share of its length.
        assert.ok(Math.abs(TORSO.pocket.level - lower.points[1]!.y - gap * TORSO.pocket.width) < 1e-12, side);
        assert.equal(topology!.finishes!.find(({ opening }) => opening === `${side}Pocket`)!.plies, plies);
      }
    }
  });

  it.each([undefined, 60])("opens the collar and the lapel by one length and the stated angle at the notch, %s", (notchAngle): void => {
    const result = cut({ ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, notchAngle } });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const { panels } = result.value.pattern;
    const run = (panel: string, id: string) => panels.find((one) => one.id === panel)!.edges.find((edge) => edge.id === id)!.points;
    // Both charts have the seam on the way from the neckline to the notch.
    const turned = (from: { x: number; y: number }, to: { x: number; y: number }): number =>
      AutoMovieGeometryMath.atan2(to.y - from.y, to.x - from.x);
    for (const [seam, end, degrees] of [
      [run("left.lapel", "gorge"), run("left.lapel", "notch"), 0],
      [[...run("collar", "left")].reverse(), [...run("collar", "left.notch")].reverse(), notchAngle ?? 45],
    ] as const) {
      const [a, b, c] = [seam[0]!, seam.at(-1)!, end.at(-1)!];
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(c.x - b.x, c.y - b.y) - COLLARS.tailored.notch) < 1e-12);
      assert.ok(Math.abs((turned(a, b) - turned(b, c)) * 180 / Math.PI - degrees) < 1e-9);
    }
    // The lapel's point lies its whole width from where the roll line crosses the seam.
    const roll = result.value.folds.find(({ id }) => id === "left.roll")!.points.at(-1)!;
    const point = run("left.lapel", "outer")[0]!;
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(point.x - roll.x, point.y - roll.y) - COLLARS.tailored.lapel) < 1e-9);
  });

  it("holds a belt at a loop on each back and closes it in front", (): void => {
    const params: AutoMovieArchetypeCoat.IParams = { ...KINDS[2]!, belt: BELT };
    assert.deepEqual(sites(params), [...SITES, "leftLapel", "rightLapel", "leftBelt", "rightBelt"].sort());
    const result = cut(params);
    assert.ok(result.success);
    const { closures, topology, pattern: { panels } } = result.value;
    const overlays = result.value.overlays.filter(({ id }) => id.endsWith(".loop"));
    assert.deepEqual(closures.map(({ id }) => id).filter((id) => id.startsWith("belt")), ["belt", "belt.lower"]);
    const buckle = { shape: { type: "box", width: 0.05, height: 0.04, depth: 0.004 }, mass: 0.03 } as const;
    const tied = cut({ ...params, belt: { ...BELT, buckle: null } });
    const buckled = cut({ ...params, belt: { ...BELT, buckle } });
    assert.ok(tied.success && buckled.success, JSON.stringify([tied, buckled]));
    const beltOf = ({ solids }: typeof result.value) => solids!.filter(({ id }) => id.endsWith("Belt")).map(({ id, mass }) => [id, mass]);
    // Absent: default metal buckle frame; null: tied belt without buckle; stated: author's buckle.
    assert.equal(beltOf(result.value).length, 1);
    assert.equal(beltOf(result.value)[0]![0], "leftBelt");
    // The 40 by 24 mm opening removes the centre of a 50 by 34 mm frame.
    const frameMass = (0.05 * 0.034 - 0.04 * 0.024) * 0.004 * 7000;
    assert.ok(Math.abs(Number(beltOf(result.value)[0]![1]) - frameMass) < 1e-10);
    assert.deepEqual([beltOf(tied.value), beltOf(buckled.value)], [[], [["leftBelt", 0.03]]]);
    assert.deepEqual(overlays.map(({ id, panel, side }) => [id, panel, side]),
      [["left.loop", "left.back", "outer"], ["right.loop", "right.back", "outer"]]);
    for (const { points } of overlays) {
      assert.ok(points.every(({ y }) => Math.abs(y - BELT.level) < 1e-12));
      assert.ok(Math.abs(Math.abs(points[0]!.x - points[1]!.x) - BELT.width) < 1e-12);
    }
    // The strips are as long together as the belt goes round.
    const strips = panels.filter(({ id }) => id === "belt" || id.endsWith(".belt")).map(({ id }) => id);
    const { flat, panels: owners } = topology!;
    const length: number = strips.reduce((sum, id) => {
      const xs: number[] = flat.flatMap(({ x }, i) => owners[i] === id ? [x] : []);
      return sum + Math.max(...xs) - Math.min(...xs);
    }, 0);
    assert.ok(Math.abs(length - BELT.girth) < 1e-9, `${length}`);
  });

  it("refuses a measure its own collar, pocket, belt or zipper cannot have", (): void => {
    const refused: readonly (readonly [string, AutoMovieArchetypeCoat.IParams])[] = [
      ["$.collar.notch", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, notch: 0.09 } }],
      // Halfway down the facing begins: 0.2 (0.08 - 0.02) / (0.08 + 0.02).
      ["$.collar.gorge", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, gorge: 0.12 } }],
      ["$.collar.width", { ...TORSO, kind: "cardigan", collar: { ...COLLARS.shawl, width: 0 } }],
      ["$.collar.standHeight", { ...TORSO, kind: "cardigan", collar: { ...COLLARS.shawl, standHeight: 0 } }],
      ["$.collar.standHeight", { ...TORSO, kind: "blazer", collar: { ...COLLARS.tailored, standHeight: 0.08 } }],
      ["$.belt.level", { ...KINDS[0]!, belt: { ...BELT, level: 0.6 } }],
      ["$.belt.width", { ...KINDS[0]!, belt: { ...BELT, width: 0 } }],
      ["$.belt.girth", { ...KINDS[0]!, belt: { ...BELT, girth: 0.3 } }],
      ["$.pocket.level", { ...KINDS[0]!, pocket: { ...TORSO.pocket, level: 0.1 } }],
      ["$.pocket.level", { ...KINDS[0]!, pocket: { ...TORSO.pocket, level: TORSO.pocket.depth } }],
      ["$.pocket.centre", { ...KINDS[0]!, pocket: { ...TORSO.pocket, centre: 0.05 } }],
      ["$.pocket.depth", { ...KINDS[0]!, pocket: { ...TORSO.pocket, depth: 0 } }],
      ["$.stations", { ...KINDS[0]!, zip: true, stations: [] }],
    ];
    for (const [path, params] of refused) {
      const result = cut(params);
      assert.ok(!result.success, path);
      assert.ok(result.errors.some((error) => error.path === path), JSON.stringify(result.errors));
    }
  });

  it("sews the belt's loops where the author states them", (): void => {
    const loops = (loop?: number) => cut({ ...KINDS[2]!, belt: { ...BELT, loop } });
    const [half, wide, past] = [loops(), loops(0.7), loops(0.99)];
    assert.ok(half.success && wide.success, JSON.stringify([half, wide]));
    const middle = ({ overlays }: typeof half.value): number => {
      const { points } = overlays.find(({ id }) => id === "left.loop")!;
      return points.reduce((sum, { x }) => sum + Math.abs(x), 0) / points.length;
    };
    assert.ok(Math.abs(middle(wide.value) / middle(half.value) - 0.7 / 0.5) < 1e-9);
    assert.ok(!past.success);
    assert.ok(past.errors.some(({ path }) => path === "$.belt.loop"), JSON.stringify(past.errors));
  });

  it("cuts ribbed cuffs and a ribbed hem band in their own fabric", (): void => {
    const rib = { id: "rib-knit", density: 0.32, thickness: 0.0014, warp: 400, weft: 120, shear: 30, bending: 0.00004, damping: 0.02, friction: 0.5 } as const;
    const result = cut({ ...KINDS[3]!, cuffFabric: rib, hemFabric: rib, hemBand: 0.06 });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const ribbed = result.value.pattern.panels.filter(({ fabric }) => fabric?.id === "rib-knit").map(({ id }) => id).sort();
    assert.deepEqual(ribbed, [
      "left.back.cuff", "left.back.hem", "left.front.cuff", "left.front.hem",
      "right.back.cuff", "right.back.hem", "right.front.cuff", "right.front.hem",
    ]);
  });

  it("preserves symbolic belt, torso, frontDrop and zip rest station formulas", (): void => {
    const M = AutoMovieArchetypeGarmentMeasure;
    const torso = M.sum([0.5, M.wearerJoint("neck", "y")]);
    const station = M.product([0.2, torso]);
    const beltLevel = M.difference(torso, 0.35);
    const frontDrop = M.product([0.3, torso]);
    const declaration = AutoMovieArchetypeCoat.draft(undefined, {
      ...TORSO,
      kind: "trench",
      zip: true,
      torso,
      frontDrop,
      stations: [station],
      collar: { width: 0.08, standHeight: 0.03, gorge: 0.08, lapel: 0.08, notch: 0.03 },
      belt: { level: beltLevel, width: 0.04, girth: 1.0 },
    });
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "belt.level")?.value, beltLevel);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "zip.rest")?.value, { type: "product", values: [station, 0.5] });
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "station.0")?.value, station);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "frontDrop")?.value, frontDrop);
  });
});
