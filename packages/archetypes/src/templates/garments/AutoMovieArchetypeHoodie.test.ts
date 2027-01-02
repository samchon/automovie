import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { strayFromCubic } from "../../internal/test/archetypes/strayFromCubic";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentMeasure } from "../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeHoodie } from "./AutoMovieArchetypeHoodie";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

const QUARTERS = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

/** A wide-necked hoodie over a 1.0 m chest, for a head 0.57 m round. */
const TORSO = {
  left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.24, passage: 0.22, lowered: 0, forward: 0 },
  chest: quarters(0.25),
  chestEase: quarters(0.03),
  hip: quarters(0.23),
  hipEase: quarters(0.04),
  levels: [],
  allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
  density: 0.3,
  torso: 0.7,
  depth: 0.22,
  slope: { front: 13, back: 13 },
  halfNeck: 0.1,
  frontDrop: 0.155,
  backDrop: 0.045,
  placket: 0.02,
  band: 0.05,
  segments: 8,
  head: 0.57,
  pocket: { level: 0.08, height: 0.2, width: 0.3, top: 0.2 },
  hoodUp: false,
} satisfies AutoMovieArchetypeHoodie.IBase;

const PULLOVER: AutoMovieArchetypeHoodie.IPullover = { ...TORSO, kind: "pullover" };
const ZIP_UP: AutoMovieArchetypeHoodie.IZipUp = {
  ...TORSO,
  kind: "zipUp",
  stations: [0.05, 0.2, 0.35, 0.5],
};

const SITES: readonly string[] = [
  "hoodCrown", "frontHoodEdge",
  "leftKangarooPocket", "rightKangarooPocket", "leftCuffEdge", "rightCuffEdge",
  "wear",
];

function cut(params: AutoMovieArchetypeHoodie.IParams): ReturnType<typeof cutGarment> {
  return cutGarment(AutoMovieArchetypeHoodie.draft(undefined, params));
}

function closures(params: AutoMovieArchetypeHoodie.IParams, sites: readonly string[]): number {
  const result = cut(params);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result));
  assert.deepEqual(result.value.sites.map(({ id }) => id).sort(), [...sites].sort());
  assert.deepEqual((result.value.solids ?? []).map(({ id }) => id), sites.filter((id) => id === "zip"));
  return result.value.closures.length;
}

describe("AutoMovieArchetypeHoodie", (): void => {
  it("keeps the hood, drawstrings and zipper independent of the pocket and hem band", (): void => {
    for (const params of [PULLOVER, ZIP_UP]) {
      const upper = AutoMovieArchetypeHoodie.block({
        ...params, pocket: undefined, strings: { length: 0.2, width: 0.01 }, hemBand: 0.04,
      }, { id: "warm" });
      const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "shell", density: TORSO.density, parts: [upper] }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { sites, topology, overlays, pattern } = cut.value;
      assert.equal(overlays.length, 0);
      assert.ok(sites.every(({ id }) => !id.endsWith("KangarooPocket")));
      assert.equal(topology!.folds!.length, 2);
      const openings = new Set(topology!.rims.flatMap(({ names }) => names));
      assert.ok(openings.has("warm.hood") && openings.has("warm.hem"));
      assert.equal(openings.has("warm.left.placket"), params === ZIP_UP);
      for (const quarter of QUARTERS) {
        const port = upper.ports[`hem.${quarter}`]!;
        const width = port.runs.reduce((sum, run) => {
          const panel = pattern.panels.find(({ id }) => id === run.piece)!;
          const { points } = panel.edges.find(({ id }) => id === run.run)!;
          return sum + Math.abs(points.at(-1)!.x - points[0]!.x);
        }, 0);
        assert.ok(Math.abs(width - 0.27) < 1e-12);
      }
      const slider = sites.find(({ id }) => id === "warm.zip");
      if (params === ZIP_UP)
        assert.deepEqual(slider!.stops!.map(({ closure }) => closure),
          ["warm.placket.0", "warm.placket.1", "warm.placket.2", "warm.placket.3", "warm.hood"]);
      else assert.equal(slider, undefined);
    }
  });

  it("sews the pullover to four panels without losing either pocket mouth", (): void => {
    const top = AutoMovieArchetypeHoodie.block(PULLOVER, { id: "hooded", attachedWaist: true });
    const panels = QUARTERS.flatMap((quarter) => {
      const strip = AutoMovieArchetypeGarmentPiece.strip({
        id: quarter, width: 0.27, length: 0.15, allowance: 0.01,
        free: { left: "slit", right: "slit", bottom: "hem" },
      });
      return [strip, AutoMovieArchetypeGarmentSeam.join({ id: quarter, a: top.ports[`waist.${quarter}`]!, b: strip.ports.top! })];
    });
    const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "long", density: TORSO.density, parts: [top, ...panels] }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { sites, topology } = cut.value;
    assert.ok(sites.every(({ id }) => id !== "hooded.wear"));
    const openings = new Set(topology!.rims.flatMap(({ names }) => names));
    assert.ok(openings.has("hem") && !openings.has("hooded.hem"));
    assert.ok(openings.has("hooded.left.pocket") && openings.has("hooded.right.pocket"));
  });

  it("sews the front of a pullover shut", (): void => {
    assert.equal(closures(PULLOVER, SITES), 0);
  });

  it("closes a zip-up at every tooth and at the corner of its hood, carrying the slider up", (): void => {
    assert.equal(closures(ZIP_UP, [...SITES, "zip"]), ZIP_UP.stations.length + 1);
    const result = cut(ZIP_UP);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const zip = result.value.sites.find(({ id }) => id === "zip")!;
    assert.deepEqual(
      zip.stops!.map(({ closure }) => closure),
      [...ZIP_UP.stations.map((_, i) => `placket.${i}`), "hood"],
    );
  });

  it("sews the pocket onto every piece it lies on and leaves both mouths open", (): void => {
    const { level, height, width, top } = TORSO.pocket;
    const area: number = (width + top) / 2 * height;
    for (const [params, below] of [
      [PULLOVER, ["left.front", "left.placket", "right.front", "right.placket"]],
      [ZIP_UP, ["left.front", "right.front"]],
    ] as const) {
      const result = cut(params);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      const { overlays, outlines, topology } = result.value;
      assert.deepEqual([...new Set(overlays.map(({ panel }) => panel))].sort(), below);
      assert.ok(overlays.every(({ side, points }) => side === "outer" &&
        points.every(({ y }) => y > level - 1e-12 && y < level + height + 1e-12)));
      const sewn: number = outlines.reduce((sum, { panel, grossArea }) => panel.endsWith("pocket") ? sum + grossArea : sum, 0);
      const facing: number = params.kind === "zipUp" ? 2 * TORSO.placket * height : 0;
      assert.ok(Math.abs(sewn - area + facing) < 1e-12, `${sewn}`);
      for (const mouth of ["left.pocket", "right.pocket"])
        assert.equal(topology!.rims.filter(({ names }) => names.includes(mouth)).length, 1, mouth);
    }
  });

  it("hangs a drawstring from each end of the rim", (): void => {
    const strings: AutoMovieArchetypeHoodie.IStrings = { length: 0.2, width: 0.01 };
    for (const params of [{ ...PULLOVER, strings }, { ...ZIP_UP, strings }]) {
      const expected = [...SITES, "leftDrawstring", "rightDrawstring"];
      closures(params, params.kind === "zipUp" ? [...expected, "zip"] : expected);
      const result = cut(params);
      assert.ok(result.success);
      const { sites, topology, folds } = result.value;
      assert.deepEqual(sites.flatMap(({ id, side, place }) => id.endsWith("Drawstring") && place.type === "line"
        ? [[side, place.panel]] : []), [["inner", "left.string"], ["inner", "right.string"]]);
      assert.deepEqual(folds.map(({ panel, degrees }) => [panel, degrees]), [["left.string", 180], ["right.string", 180]]);
      // The string and the hood share the particles of the seam at which it folds.
      const { particles, panels } = topology!;
      for (const [i, side] of ["left", "right"].entries()) {
        const string = result.value.pattern.panels.find(({ id }) => id === `${side}.string`)!;
        const end = string.edges.find(({ id }) => id === "end")!;
        const top = string.edges.find(({ id }) => id === "top")!;
        assert.ok(end.points.every(({ y }) => nclose(y, -0.2, 1e-12)));
        assert.ok(top.points.every(({ y }) => nclose(y, 0, 1e-12)));
        assert.ok(nclose(Math.abs(end.points.at(-1)!.x - end.points[0]!.x), 0.01, 1e-12));
        const hood = new Set(particles.filter((_, v) => panels[v] === `${side}.hood`));
        assert.ok(topology!.folds![i]!.edges.flat().every((v) => hood.has(particles[v]!)), side);
      }
    }
    for (const field of ["length", "width"] as const) {
      const refused = cut({ ...PULLOVER, strings: { ...strings, [field]: 0 } });
      assert.ok(!refused.success);
      assert.ok(refused.errors.some(({ path }) => path === `$.strings.${field}`), JSON.stringify(refused.errors));
    }
  });

  it("cuts the same hood whether it is put on up or down", (): void => {
    const down = cut(PULLOVER);
    const up = cut({ ...PULLOVER, hoodUp: true });
    assert.ok(down.success && up.success);
    assert.deepEqual(up.value.outlines, down.value.outlines);
    assert.notDeepEqual(up.value.placements, down.value.placements);
  });

  it("refuses a neck the head cannot pass, but not on a zip-up", (): void => {
    const narrow = { halfNeck: 0.08, frontDrop: 0.09 };
    assert.ok(!cut({ ...PULLOVER, ...narrow }).success);
    assert.ok(cut({ ...ZIP_UP, ...narrow }).success);
  });

  it("refuses a pocket that cannot lie on the front", (): void => {
    const refused: readonly (readonly [string, Partial<AutoMovieArchetypeHoodie.IPocket>])[] = [
      ["$.pocket.top", { top: 0.31 }],
      ["$.pocket.top", { top: 0.03 }],
      ["$.pocket.level", { level: -0.01 }],
      ["$.pocket.height", { height: 0.5 }],
      ["$.pocket.width", { width: 0.6 }],
    ];
    for (const [path, change] of refused) {
      const result = cut({ ...PULLOVER, pocket: { ...TORSO.pocket, ...change } });
      assert.ok(!result.success, path);
      assert.ok(result.errors.some((error) => error.path === path), JSON.stringify(result.errors));
    }
  });

  it("draws the hood by the author's own shares", (): void => {
    const closure = (hood?: Partial<AutoMovieArchetypeHoodie.IHood>): number => {
      const result = cut({ ...PULLOVER, hood });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      const { points } = result.value.pattern.panels.find(({ id }) => id === "left.hood")!.edges.find(({ id }) => id === "closure")!;
      const [a, b] = [points[0]!, points.at(-1)!];
      return AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);
    };
    assert.ok(Math.abs(closure() - TORSO.head * AutoMovieArchetypeHoodie.HOOD.closure) < 1e-9);
    assert.ok(Math.abs(closure({ closure: 0.12 }) - TORSO.head * 0.12) < 1e-9);
    const flat = cut({ ...PULLOVER, hood: { height: 0 } });
    assert.ok(!flat.success);
    assert.ok(flat.errors.some(({ path }) => path === "$.hood.height"), JSON.stringify(flat.errors));
  });

  it("draws the back, the crown and the rim of the hood through the stated shares of the head", (): void => {
    for (const own of [{}, { angle: 8, height: 0.62, cutback: 0.12, closure: 0.15, depth: 0.1, pitch: 0.55, handle: 0.12 }]) {
      const hood: AutoMovieArchetypeHoodie.IHood = { ...AutoMovieArchetypeHoodie.HOOD, ...own };
      const result = cut({ ...PULLOVER, hood: own });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      const { edges } = result.value.pattern.panels.find(({ id }) => id === "left.hood")!;
      const run = (id: string) => edges.find((edge) => edge.id === id)!.points;
      const head = (share: number): number => TORSO.head * share;
      const turn: number = AutoMovieGeometryMath.radians(hood.angle);
      const [cos, sin] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
      // The hood's base takes the unknown length of the neck, along the stated angle.
      const nape = run("bottom").at(-1)!;
      const base: number = AutoMovieGeometryMath.hypot(nape.x, nape.y);
      assert.ok(nclose(nape.y, base * sin, 1e-12));
      const chin = { x: -head(hood.closure) * sin, y: head(hood.closure) * cos };
      const brow = { x: head(hood.cutback), y: head(hood.height) };
      const corner = { x: base, y: brow.y };
      const widest = { x: nape.x + head(hood.depth), y: brow.y * hood.pitch };
      const beside = (sign: number) => ({ x: widest.x, y: widest.y + sign * head(hood.handle) });
      for (const [id, control] of [
        ["back", [nape, nape, beside(-1), widest]],
        ["crown", [widest, beside(1), corner, brow]],
        ["face", [brow, { x: brow.x, y: chin.y }, chin, chin]],
      ] as const) {
        const points = run(id);
        assert.equal(points.length, TORSO.segments + 1);
        for (const [end, stated] of [[points[0]!, control[0]], [points.at(-1)!, control[3]]] as const)
          assert.ok(AutoMovieGeometryMath.hypot(end.x - stated.x, end.y - stated.y) < 1e-9, id);
        assert.ok(strayFromCubic(control, points) < 1e-7, id);
      }
    }
  });

  it("cuts ribbed cuffs and hem bands in their own fabric for both pullover and zip-up hoodies", (): void => {
    const rib = { id: "rib-knit", density: 0.34, thickness: 0.0015, warp: 420, weft: 110, shear: 28, bending: 0.00004, damping: 0.02, friction: 0.5 } as const;
    const pull = cut({ ...PULLOVER, cuffFabric: rib, hemFabric: rib });
    const zip = cut({ ...ZIP_UP, cuffFabric: rib, hemFabric: rib });
    assert.ok(pull.success && zip.success, JSON.stringify([pull, zip]));
    const ofRib = (value: typeof pull.value) => value.pattern.panels.filter(({ fabric }) => fabric?.id === "rib-knit").map(({ id }) => id).sort();
    assert.deepEqual(ofRib(pull.value), [
      "left.back.cuff", "left.back.hem", "left.front.cuff", "left.front.hem", "left.placket.hem",
      "right.back.cuff", "right.back.hem", "right.front.cuff", "right.front.hem", "right.placket.hem",
    ]);
    assert.deepEqual(ofRib(zip.value), [
      "left.back.cuff", "left.back.hem", "left.front.cuff", "left.front.hem",
      "right.back.cuff", "right.back.hem", "right.front.cuff", "right.front.hem",
    ]);
  });

  it("preserves symbolic torso, frontDrop and zip rest station formulas", (): void => {
    const M = AutoMovieArchetypeGarmentMeasure;
    const torso = M.sum([0.4, M.wearerJoint("neck", "y")]);
    const station = M.product([0.15, torso]);
    const frontDrop = M.product([0.2, torso]);
    const declaration = AutoMovieArchetypeHoodie.draft(undefined, {
      ...TORSO,
      kind: "zipUp",
      head: 0.57,
      hoodUp: false,
      torso,
      frontDrop,
      stations: [station],
    });
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "zip.rest")?.value, { type: "product", values: [station, 0.5] });
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "station.0")?.value, station);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "frontDrop")?.value, frontDrop);
  });
});
