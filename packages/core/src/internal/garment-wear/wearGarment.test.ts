import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../garment-cut/cutGarment";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { levelGarment } from "./levelGarment";
import { openGarmentSeams } from "./openGarmentSeams";
import { placeGarment } from "./placeGarment";
import { wearGarment } from "./wearGarment";

const WIDTH: number = 0.3;
const HEIGHT: number = 0.2;

/** Synthetic moduli of a light woven sheet. */
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};

/** A tube of two panels, its waist along `Y = 0`. */
const declaration: IAutoMovieGarmentDeclaration = {
  name: "tube",
  density: fabric.density,
  spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "waist", from: { x: WIDTH / 2, y: 0 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: -WIDTH / 2, y: 0 }, allowance: 0 },
      { id: "hem", from: { x: -WIDTH / 2, y: -HEIGHT }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: WIDTH / 2, y: -HEIGHT }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
  holds: [{ opening: "waist" }],
};

function cut(input: IAutoMovieGarmentDeclaration = declaration): IAutoMovieGarmentCut {
  const result = cutGarment(input);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

/** An oval section of a limb: its centre, its half width and its depths before and behind. */
type Section = readonly [x: number, y: number, across: number, front: number, back: number];

/** Closed upright limbs through the given sections, from the lowest up. */
function body(sides: number, ...limbs: readonly (readonly Section[])[]): IAutoMovieGarmentSupport["wearer"] {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const limb of limbs) {
    const base: number = positions.length / 3;
    for (const [x, y, across, front, back] of limb)
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = 2 * Math.PI * i / sides;
        const depth: number = -Math.sin(angle);
        positions.push(x + across * Math.cos(angle), y, depth * (depth > 0 ? front : back));
      }
    const bottom: number = positions.length / 3;
    for (const [x, y] of [limb[0]!, limb[limb.length - 1]!]) positions.push(x, y, 0);
    const top: number = base + sides * (limb.length - 1);
    for (let i: number = 0; i < sides; ++i) {
      const next: number = (i + 1) % sides;
      for (let row: number = base; row < top; row += sides)
        indices.push(row + i, row + next, row + next + sides, row + i, row + next + sides, row + i + sides);
      indices.push(bottom, base + next, base + i, bottom + 1, top + i, top + next);
    }
  }
  return { positions, indices, joints: {} };
}

/** A closed upright prism of the given radius around the garment. */
function post(radius: number): IAutoMovieGarmentSupport["wearer"] {
  return body(12, [0.7, 1.2].map((y) => [0, y, radius, radius, radius]));
}

/** Whether a rim has particles in each quarter around an upright axis at the given X. */
function surrounds(cut: IAutoMovieGarmentCut, positions: Float64Array, opening: string, x: number): boolean {
  const quarters: Set<number> = new Set();
  for (const { particles, names } of cut.topology!.rims)
    for (const [i, particle] of particles.entries())
      if (names[i] === opening)
        quarters.add(Math.floor(
          (Math.atan2(positions[3 * particle + 2]!, positions[3 * particle]! - x) / Math.PI + 1) * 2) % 4);
  return quarters.size === 4;
}

const support: IAutoMovieGarmentSupport = {
  wearer: post(0.06), at: { x: 0, y: 1, z: 0 }, fabric, clearance: 0.002, stretch: 0.05,
};

/** From the middle of the body to the axis of a leg. */
const LEG: number = 0.09;

/**
 * A trunk 0.76 around the waist and 0.92 around the seat, on two legs 0.5 around
 * below the fork, made wider and deeper by a factor.
 *
 * @param parts Into how many each face is divided around and along the limbs.
 * @param leg From the middle of the body to the axis of a leg.
 */
function standing(scale: number, parts: number = 1, leg: number = LEG): IAutoMovieGarmentSupport["wearer"] {
  const sections = (list: readonly Section[]): Section[] =>
    list.map(([x, y, ...half]): Section => [scale * x, y, ...half.map((one) => scale * one) as [number, number, number]])
      .flatMap((section, i, all): Section[] => i === 0 ? [section]
        : Array.from({ length: parts }, (_, k): Section => section.map((value, at) =>
          all[i - 1]![at]! + (value - all[i - 1]![at]!) * (k + 1) / parts) as unknown as Section));
  return body(24 * parts,
    sections([
      [0, 0.75, 0.17, 0.03, 0.03], [0, 0.83, 0.164, 0.114, 0.139],
      [0, 1, 0.133, 0.1, 0.11], [0, 1.03, 0.133, 0.1, 0.11],
    ]),
    ...[leg, -leg].map((x) => sections([
      [x, 0.2, 0.05, 0.05, 0.05], [x, 0.4, 0.06, 0.06, 0.06],
      [x, 0.68, 0.08, 0.08, 0.08], [x, 0.8, 0.08, 0.08, 0.08],
    ])));
}

/**
 * Quarters for that trunk as GarmentCode's `PantPanel` lays them: the fork along
 * `Y = 0` reaches past the centre line, and a dart shapes each back quarter.
 */
const trousers: IAutoMovieGarmentDeclaration = {
  name: "trousers",
  density: fabric.density,
  spacing: 0.06,
  pieces: (["left", "right"] as const).flatMap((side) => (["front", "back"] as const).map((face) => {
    const front: boolean = face === "front";
    const fork: number = front ? -0.05 : -0.11;
    return {
      id: `${side}.${face}`,
      grain: { x: 0, y: 1 },
      mirror: (side === "left") !== front,
      placement: {
        pivot: { x: fork, y: 0 },
        translation: { x: side === "left" ? 0.005 : -0.005, y: -0.32, z: front ? 0.25 : -0.2 },
        turn: { y: front ? 0 : 180 },
      },
      runs: [
        { id: "waist", from: { x: 0.22, y: 0.32 }, allowance: 0, opening: "waist" },
        { id: "rise", from: { x: front ? 0 : 0.02, y: 0.32 }, allowance: 0 },
        { id: "crotch", from: { x: 0, y: 0.12 }, bend: { x: 0, y: 0 }, segments: 6, allowance: 0 },
        { id: "inseam", from: { x: fork, y: 0 }, allowance: 0 },
        { id: "hem", from: { x: fork + 0.07, y: -0.4 }, allowance: 0, opening: `${side}.cuff` },
        { id: "outseam", from: { x: 0.2, y: -0.4 }, through: [{ x: 0.245, y: 0.15 }], allowance: 0 },
      ],
      darts: front ? [] : [{ run: "waist", at: 0.08, from: "end" as const, intake: 0.02, depth: 0.1 }],
    };
  })),
  seams: [
    ...["inseam", "outseam"].flatMap((run) => [
      sew(`left.${run}`, "left.front", "left.back", [run]),
      sew(`right.${run}`, "right.back", "right.front", [run]),
    ]),
    sew("front", "left.front", "right.front", ["rise", "crotch"]),
    sew("back", "right.back", "left.back", ["rise", "crotch"]),
  ],
  holds: [{ opening: "waist", depth: 0.035 }],
};

/** A sleeveless top of two pieces, drawn down from the high point of the shoulder. */
const top: IAutoMovieGarmentDeclaration = {
  name: "top",
  density: fabric.density,
  spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: 0, z: id === "front" ? 0.3 : -0.25 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "hem", from: { x: -0.235, y: -0.4 }, allowance: 0, opening: "hem" },
      { id: "side.a", from: { x: 0.235, y: -0.4 }, allowance: 0 },
      { id: "arm.a", from: { x: 0.235, y: -0.2 }, bend: { x: 0.15, y: -0.2 }, segments: 6, allowance: 0, opening: "a" },
      { id: "shoulder.a", from: { x: 0.15, y: -0.05 }, allowance: 0 },
      {
        id: "neck", from: { x: 0.08, y: 0 }, bend: [{ x: 0.06, y: -0.1 }, { x: -0.06, y: -0.1 }] as const,
        segments: 8, allowance: 0, opening: "neck",
      },
      { id: "shoulder.b", from: { x: -0.08, y: 0 }, allowance: 0 },
      { id: "arm.b", from: { x: -0.15, y: -0.05 }, bend: { x: -0.15, y: -0.2 }, segments: 6, allowance: 0, opening: "b" },
      { id: "side.b", from: { x: -0.235, y: -0.2 }, allowance: 0 },
    ],
  })),
  seams: ["side", "shoulder"].flatMap((run) => [
    sew(`${run}.left`, "front", "back", [`${run}.a`], [`${run}.b`]),
    sew(`${run}.right`, "front", "back", [`${run}.b`], [`${run}.a`]),
  ]),
};

/** Sew runs of one piece to runs that the other walks backward. */
function sew(
  id: string, a: string, b: string, runs: readonly string[], others: readonly string[] = runs,
): IAutoMovieGarmentDeclaration["seams"][number] {
  return {
    id,
    a: runs.map((edge) => ({ panel: a, edge, from: 0, to: 1 })),
    b: others.map((edge) => ({ panel: b, edge, from: 1, to: 0 })),
  };
}

describe("wearGarment", () => {
  it("stands each piece at its place and joins both sides midway", () => {
    const { topology, placements } = cut();
    const positions = placeGarment(topology!, placements, support.at, { x: 1, y: 0, z: 0 });
    // A wearer facing +X has the left along -Z.
    const turned = placeGarment(topology!, placements, { x: 2, y: 1, z: 3 }, { x: 0, y: 0, z: -1 });
    for (let i: number = 0; i < positions.length; i += 3) {
      assert.ok(nclose(turned[i]!, 2 + positions[i + 2]!, 1e-15));
      assert.ok(nclose(turned[i + 1]!, positions[i + 1]!, 1e-15));
      assert.ok(nclose(turned[i + 2]!, 3 - positions[i]!, 1e-15));
    }
    const { stitches, topology: open } = openGarmentSeams(topology!, fabric.density);
    const joined = closeGarmentSeams(topology!, positions);
    for (const [i, { x, y }] of topology!.flat.entries()) {
      const front: boolean = topology!.panels[i] === "front";
      const side: boolean = Math.abs(x) === WIDTH / 2;
      for (const [p, z] of [
        [positions.subarray(3 * i, 3 * i + 3), front ? 0.2 : -0.2],
        [joined.subarray(3 * topology!.particles[i]!, 3 * topology!.particles[i]! + 3), side ? 0 : front ? 0.2 : -0.2],
      ] as const) {
        assert.ok(nclose(p[0]!, front ? x : -x, 1e-15));
        assert.ok(nclose(p[1]!, 1 + y, 1e-15));
        assert.ok(nclose(p[2]!, z, 1e-15));
      }
    }
    // Each of the two sides is one seam, and opening them moves no cloth.
    assert.equal(stitches.length, topology!.flat.length - topology!.masses.length);
    const total = (masses: readonly number[]): number => masses.reduce((sum, m) => sum + m, 0);
    assert.ok(nclose(total(open.masses), 2 * WIDTH * HEIGHT * fabric.density, 1e-12));
  });

  it("holds a rim at its level and a band at its depth below", () => {
    const sewn = cut();
    const rim = levelGarment(sewn, sewn.topology!, 1);
    const waist = sewn.topology!.rims.find(({ names }) => names.includes("waist"))!;
    assert.deepEqual(rim.map(({ particle }) => particle).sort(), [...waist.particles].sort());
    assert.ok(rim.every(({ height }) => height === 1));
    const band = levelGarment(
      { ...sewn, holds: [{ opening: "waist", depth: HEIGHT }] }, sewn.topology!, 1);
    assert.equal(band.length, sewn.topology!.masses.length);
    for (const { particle, height } of band) {
      const { y } = sewn.topology!.flat[sewn.topology!.particles.indexOf(particle)]!;
      assert.ok(nclose(height, 1 + y, 1e-15));
    }
  });

  it("rests a held tube around a post with its weight on the waist", () => {
    const sewn = cut();
    const fit = wearGarment(sewn, support);
    assert.ok(fit.success, JSON.stringify(fit));
    const { positions, extension } = fit.value;
    const { topology } = sewn;
    assert.ok(extension < 0.01);
    for (const { particles, names } of topology!.rims)
      for (const i of particles) {
        const height: number = positions[3 * i + 1]!;
        if (names.includes("waist")) assert.ok(nclose(height, 1, 1e-3), `${height}`);
        else assert.ok(nclose(height, 1 - HEIGHT, 5e-3), `${height}`);
      }
    // The cloth goes round the post instead of lying beside it.
    const faces = [0, 1, 2, 3].map((quarter) => positions.some((_, i) =>
      i % 3 === 0 && Math.floor((Math.atan2(positions[i + 2]!, positions[i]!) / Math.PI + 1) * 2) % 4 === quarter));
    assert.deepEqual(faces, [true, true, true, true]);
  });

  it("refuses another cloth, an unplaced piece and a start inside the body", () => {
    const refused = (
      input: IAutoMovieGarmentCut,
      changes: Partial<IAutoMovieGarmentSupport>,
    ): string[] => {
      const result = wearGarment(input, { ...support, ...changes });
      assert.ok(!result.success);
      return result.errors.map(({ axis }) => axis);
    };
    const sewn = cut();
    assert.deepEqual(refused({ ...sewn, placements: {} }, {
      fabric: { ...fabric, density: 0.3 }, clearance: NaN,
    }), ["fabric.density", "pieces[front].placement", "pieces[back].placement", "clearance"]);
    assert.deepEqual(refused(cut({ ...declaration, density: null }), {}), ["density"]);
    // Both pieces stand in one plane.
    const { front, back } = sewn.placements;
    const flat = wearGarment({ ...sewn, placements: { front: front!, back: front! } }, support);
    assert.ok(!flat.success && back);
    assert.deepEqual(flat.errors.map(({ axis, reason }) => [axis, reason]),
      [["pieces[front].placement", 'the piece starts against "back"']]);
    // The post reaches through the front, or holds the whole garment.
    assert.deepEqual(refused(sewn, { wearer: post(0.2) }), ["pieces[front].placement"]);
    assert.deepEqual(refused(sewn, { wearer: post(0.25) }), ["at"]);
    // One hip alone does not tell which way the wearer faces.
    assert.deepEqual(refused(sewn, {
      wearer: { ...support.wearer, joints: { leftUpperLeg: { x: 0.05, y: 0.9, z: 0 } } },
    }), ["joints"]);
    // A tube 0.6 around cannot close about a post 0.69 around without stretching.
    assert.deepEqual(refused(sewn, { wearer: post(0.11) }), ["stretch"]);
  });

  it("needs less stretch at the sides of a waist drawn square to them", () => {
    // FreeSewing 8a8de5a271 (MIT), `designs/penelope/src/shape.mjs` `BuildMainShape`:
    // the side of the waist lies 0.0615 of the seat's depth higher than the middle
    // and the curve leaves it square to the side seam.
    const [waist, hip, depth]: readonly number[] = [0.17, 0.225, 0.2];
    const extension = (rise: number): number => {
      const lean: number = Math.atan2(hip! - waist!, depth! + rise);
      const handle: number = waist! / 4;
      const inner = { x: waist! - handle * Math.cos(lean), y: rise - handle * Math.sin(lean) };
      const fit = wearGarment(cut({
        ...declaration,
        pieces: declaration.pieces.map((piece) => ({
          ...piece,
          runs: [
            {
              id: "waist", from: { x: waist!, y: rise }, allowance: 0, opening: "waist",
              ...(rise ? { bend: [inner, { x: hip! / 3, y: 0 }] as const, segments: 8 } : {}),
            },
            ...(rise ? [{
              id: "waist.other", from: { x: 0, y: 0 }, allowance: 0, opening: "waist",
              bend: [{ x: -hip! / 3, y: 0 }, { x: -inner.x, y: inner.y }] as const, segments: 8,
            }] : []),
            { id: "left", from: { x: -waist!, y: rise }, allowance: 0 },
            { id: "hem", from: { x: -hip!, y: -depth! }, allowance: 0, opening: "hem" },
            { id: "right", from: { x: hip!, y: -depth! }, allowance: 0 },
          ],
        })),
      }), {
        ...support, stretch: 1,
        wearer: body(24, [[0, 0.75, 0.15, 0.15, 0.15], [0, 1, 0.1, 0.1, 0.1], [0, 1.1, 0.1, 0.1, 0.1]]),
      });
      assert.ok(fit.success, JSON.stringify(fit));
      return fit.value.extension;
    };
    const [straight, curved] = [extension(0), extension(0.0615 * depth!)];
    assert.ok(curved! < straight!, `${curved} of ${straight}`);
  });

  it("needs less stretch beside a dart that the waist leaves square", () => {
    // FreeSewing 8a8de5a271 (MIT), `designs/charlie/src/back.mjs`, "Shape waist":
    // the waist leaves each leg of the back dart square to it, by a handle a third
    // as long as from the side's corner to the dart's middle, and the centre's
    // corner square to the centre seam.
    const [half, intake, deep, hip, depth]: readonly number[] = [0.19, 0.04, 0.1, 0.225, 0.2];
    const length: number = Math.hypot(intake! / 2, deep!);
    const handle: number = half! / 3;
    const pieces = (runs: (side: "out" | "in") => IAutoMovieGarmentDeclaration.IRun[] | null) =>
      declaration.pieces.map((piece) => ({
        ...piece,
        runs: [
          ...(runs("out") ?? [{ id: "waist", from: { x: half!, y: 0 }, allowance: 0, opening: "waist" }]),
          ...(runs("in") ?? []),
          { id: "left", from: { x: -half!, y: 0 }, allowance: 0 },
          { id: "hem", from: { x: -hip!, y: -depth! }, allowance: 0, opening: "hem" },
          { id: "right", from: { x: hip!, y: -depth! }, allowance: 0 },
        ],
      }));
    const seams = [
      ...declaration.seams,
      ...declaration.pieces.map(({ id }) => ({
        id: `${id}.dart`,
        a: [{ panel: id, edge: "dart.out", from: 0, to: 1 }],
        b: [{ panel: id, edge: "dart.in", from: 1, to: 0 }],
      })),
    ];
    /** The waist out to the dart's outer leg, then both legs, then on to the side. */
    const legs = (square: boolean) => (side: "out" | "in"): IAutoMovieGarmentDeclaration.IRun[] => side === "out"
      ? [
        {
          id: "waist.out", from: { x: half!, y: 0 }, allowance: 0, opening: "waist",
          ...(square ? {
            bend: [{ x: half!, y: 0 }, { x: intake! / 2 + handle * deep! / length, y: -handle * intake! / 2 / length }] as const,
            segments: 8,
          } : {}),
        },
        { id: "dart.out", from: { x: intake! / 2, y: 0 }, allowance: 0 },
      ]
      : [
        { id: "dart.in", from: { x: 0, y: -deep! }, allowance: 0 },
        {
          id: "waist.in", from: { x: -intake! / 2, y: 0 }, allowance: 0, opening: "waist",
          ...(square ? {
            bend: [{ x: -intake! / 2 - handle * deep! / length, y: -handle * intake! / 2 / length }, { x: -half! + handle, y: 0 }] as const,
            segments: 8,
          } : {}),
        },
      ];
    /**
     * The same waist with the dart folded over a run of its own across the mouth,
     * as Charlie's cut line runs straight across it (`saBase`).
     */
    const mouth = (allowance: number) => (side: "out" | "in"): IAutoMovieGarmentDeclaration.IRun[] =>
      legs(true)(side).flatMap((run): IAutoMovieGarmentDeclaration.IRun[] =>
        run.id === "dart.in" ? []
        : run.id === "dart.out" ? [{ id: "mouth", from: run.from, allowance, opening: "waist" }]
        : [{ ...run, allowance }]);
    const folding = (allowance: number): IAutoMovieGarmentDeclaration => ({
      ...declaration,
      pieces: pieces(mouth(allowance)).map((piece) => ({
        ...piece,
        runs: piece.runs.map((run) => run.opening === "waist" ? run : { ...run, allowance }),
        darts: [{ run: "mouth", at: intake! / 2, intake: intake!, depth: deep! }],
      })),
    });
    // The cut line crosses the mouth, so the waist may have an allowance.
    assert.ok(cutGarment(folding(0.01)).success);
    const extension = (input: IAutoMovieGarmentDeclaration, waist: number = 0.1): number => {
      const fit = wearGarment(cut({ ...input, spacing: 0.03 }), {
        ...support, stretch: 1,
        wearer: body(24, [[0, 0.75, 0.15, 0.15, 0.15], [0, 1, waist, waist, waist], [0, 1.1, waist, waist, waist]]),
      });
      assert.ok(fit.success, JSON.stringify(fit));
      return fit.value.extension;
    };
    const shapes: IAutoMovieGarmentDeclaration[] = [
      {
        ...declaration,
        pieces: pieces(() => null).map((piece) => ({ ...piece, darts: [{ run: "waist", at: half!, intake: intake!, depth: deep! }] })),
      },
      { ...declaration, pieces: pieces(legs(false)), seams },
      { ...declaration, pieces: pieces(legs(true)), seams },
      folding(0),
    ];
    // A straight waist kinks where the closed dart meets it, whether the compiler
    // folds the dart or its legs are a seam, and the strain gathers there.
    const [folded, sewn, square, across] = shapes.map((shape) => extension(shape));
    assert.ok(Math.max(square!, across!) < Math.min(folded!, sewn!), `${square} and ${across} of ${folded} and ${sewn}`);
    // FreeSewing penelope `shape.mjs` and titan `back.mjs` admit no waist ease
    // (`waistEase` min 0): the closed waist then meets the body clear of it.
    const sides: number = 24 * 2 * Math.sin(Math.PI / 24);
    const tight: number = 4 * (half! - intake! / 2) / sides - support.clearance;
    const close = extension(shapes[2]!, tight);
    assert.ok(close <= 0.08, `${close} on a waist of ${tight} against ${square} with ease`);
  });

  it("rests trousers of four quarters on a trunk with two legs", () => {
    const sewn = cut(trousers);
    const fit = wearGarment(sewn, { ...support, wearer: standing(1), stretch: 0.08 });
    assert.ok(fit.success, JSON.stringify(fit));
    const { positions, extension } = fit.value;
    assert.ok(extension <= 0.08);
    for (const { particles, names } of sewn.topology!.rims)
      for (const [i, particle] of particles.entries())
        if (names[i] === "waist") assert.ok(nclose(positions[3 * particle + 1]!, 1, 5e-3));
    for (const side of [1, -1])
      assert.ok(surrounds(sewn, positions, side > 0 ? "left.cuff" : "right.cuff", side * LEG));
  });

  it("rests finely meshed trousers on a finely meshed trunk as coarse ones on a coarse one", () => {
    const [coarse, fine] = ([[0.06, 1], [0.045, 3]] as const).map(([spacing, parts]) => {
      const fit = wearGarment(cut({ ...trousers, spacing }), {
        ...support, wearer: standing(1, parts), stretch: 0.08,
      });
      assert.ok(fit.success, JSON.stringify(fit));
      return fit.value.extension;
    });
    assert.ok(nclose(coarse!, fine!, 0.01), `${coarse} and ${fine}`);
  });

  it("rests trousers of a limp twill on a trunk with two legs", () => {
    // Mahnić Naglić, Petrak and Tomljenović, Polymers 17(15) 2013, 2025, tables 1 and 4:
    // the cotton trouser twill, whose bending is a thirtieth of the light sheet's.
    const twill: IAutoMovieGarmentFabric = {
      id: "twill", density: 0.22658, thickness: 0.00052, warp: 691.472, weft: 425.985, shear: 89.21,
      bending: 3.6145e-6, damping: 0,
    };
    const fit = wearGarment(cut({ ...trousers, density: twill.density }), {
      ...support, wearer: standing(1), fabric: twill, stretch: 0.08,
    });
    assert.ok(fit.success, JSON.stringify(fit));
  });

  it("refuses legs that leave no room for the cloth between them", () => {
    // The cloth's middle keeps 2 mm off each thigh, and the thighs stand 1 mm apart.
    const result = wearGarment(cut({ ...trousers, spacing: 0.1 }), {
      ...support, wearer: standing(1, 1, 0.0805), stretch: 0.08,
    });
    assert.ok(!result.success);
    assert.doesNotMatch(result.errors[0]!.reason, /come to rest/, JSON.stringify(result));
  });

  it("refuses a wearer wider than the trousers for their stretch alone", () => {
    const result = wearGarment(cut(trousers), { ...support, wearer: standing(1.15), stretch: 0.08 });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ axis }) => axis), ["stretch"]);
    // The refusal names the piece and the place to cut wider.
    assert.match(result.errors[0]!.reason, /^"(left|right)\.(front|back)" at \(-?\d+\.\d{3}, -?\d+\.\d{3}\) must stretch by 0\.\d+/);
  });

  it("rests a top on the shoulders without a support that holds it", () => {
    const sewn = cut(top);
    const fit = wearGarment(sewn, {
      ...support, at: { x: 0, y: 1.5, z: 0 }, stretch: 0.08,
      wearer: body(24, [
        [0, 0.9, 0.13, 0.1, 0.1], [0, 1.1, 0.13, 0.1, 0.1], [0, 1.3, 0.16, 0.115, 0.105],
        [0, 1.42, 0.18, 0.07, 0.07], [0, 1.5, 0.07, 0.06, 0.06], [0, 1.6, 0.06, 0.06, 0.06],
      ]),
    });
    assert.ok(fit.success, JSON.stringify(fit));
    const { positions } = fit.value;
    for (const opening of ["neck", "hem"]) assert.ok(surrounds(sewn, positions, opening, 0), opening);
    const heights: number[] = [...positions].filter((_, i) => i % 3 === 1);
    // The shoulders rise to the neck at 1.5, and the cloth is 0.4 long.
    assert.ok(Math.max(...heights) > 1.45 && Math.min(...heights) > 1.05, `${Math.max(...heights)}`);
  });
});
