import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { assertGarmentFields } from "../../internal/test/archetypes/assertGarmentFields";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { strayFromCubic } from "../../internal/test/archetypes/strayFromCubic";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentMeasure } from "../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";
import { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

const QUARTERS = ["frontLeft", "frontRight", "backLeft", "backRight"] as const;

function even(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

const leg: AutoMovieArchetypeTrousers.ILeg = {
  thigh: 0.5,
  ease: 0.04,
  knee: 0.34,
  kneeGirth: 0.38,
  hem: 0.4,
  passage: 0.33,
  inseam: 0.72,
};

/** A plain pair of trousers cut for a 0.76 m waist and a 0.92 m seat. */
const params: AutoMovieArchetypeTrousers.IParams = {
  density: 0.2,
  pockets: { front: true, back: true },
  waist: even(0.19),
  waistEase: even(0),
  seat: even(0.23),
  seatEase: even(0.01),
  crotch: { front: 0.335, back: 0.355 },
  crotchEase: { front: 0, back: 0.01 },
  centre: { front: 0.01, back: 0.03 },
  rise: 0.32,
  depth: 0.17,
  band: 0.035,
  left: leg,
  right: leg,
  segments: 12,
  levels: [],
  darts: [
    { quarter: "backLeft", intake: 0.02, depth: 0.1, centre: 0.08 },
    { quarter: "backRight", intake: 0.02, depth: 0.1, centre: 0.08 },
  ],
  allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
};

/** Join all four waist quarters without a second held opening. */
function jumpsuit(
  torso: number,
  pockets: AutoMovieArchetypeTrousers.IParams["pockets"],
  waistY?: AutoMovieArchetypeTrousers.IBlockOptions["waistY"],
): ReturnType<typeof cutGarment> {
  const top: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeShirt.block({
    sleeveless: true, closed: true, left: { shoulder: 0.19 },
    chest: even(0.23), chestEase: even(0.02), hip: params.waist, hipEase: params.waistEase,
    levels: [], torso, depth: 0.19, slope: { front: 13, back: 13 }, halfNeck: 0.075,
    frontDrop: 0.09, backDrop: 0.025, placket: 0.015,
    density: params.density, segments: 8, allowance: { seam: 0.01, neck: 0.01, hem: 0.01 },
  }, { id: "top", attachedWaist: true });
  const legs: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeTrousers.block({
    ...params, pockets, fly: [0.3, 0.65],
  }, { id: "legs", attachedWaist: true, waistY });
  return cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "jumpsuit", density: params.density,
    parts: [top, legs, ...QUARTERS.map((q: keyof AutoMovieArchetypeTrousers.IQuarters): AutoMovieArchetypeGarmentPiece.IPart => AutoMovieArchetypeGarmentSeam.join({
      id: q, a: top.ports[`waist.${q}`]!, b: legs.ports[`waist.${q}`]!,
    }))],
  }));
}

describe("AutoMovieArchetypeTrousers", (): void => {
  it("places both forks and the pocket bags one rise below the attached shirt hem", (): void => {
    for (const torso of [0.42, 0.46]) {
      const cut: ReturnType<typeof cutGarment> = jumpsuit(torso, params.pockets, "top.hemLevel");
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { placements, holds }: IAutoMovieGarmentCut = cut.value;
      assert.deepEqual(holds, []);
      const hem: number = placements["top.left.front"]!.translation.y;
      assert.ok(nclose(hem, -torso, 1e-9));
      const lower: [string, IAutoMovieGarmentCut.IPlacement][] = Object.entries(placements)
        .filter(([id]: [string, IAutoMovieGarmentCut.IPlacement]): boolean => id.startsWith("legs."));
      assert.equal(lower.length, 8);
      for (const [id, { translation }] of lower)
        assert.ok(nclose(translation.y + params.rise, hem, 1e-9),
          JSON.stringify({ id, hem, fork: translation.y, rise: params.rise }));
    }
  });

  it("joins mirrored trouser darts to a sleeveless top and retains the fly below the seam", (): void => {
    const cut: ReturnType<typeof cutGarment> = jumpsuit(0.42, { front: false, back: false });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.deepEqual(cut.value.holds, []);
    assert.deepEqual(cut.value.topology!.rims.map((r) => r.names[0]).sort(), [
      "legs.fly", "legs.left.cuff", "legs.right.cuff", "top.left.armhole", "top.neck", "top.right.armhole",
    ]);
    assert.deepEqual(cut.value.solids!.map((s) => s.id), ["legs.zipPull"]);
    assert.deepEqual(cut.value.closures.map((c) => c.id), ["legs.fly.0", "legs.fly.1"]);
    assert.ok(cut.value.sites.every((s) => s.id !== "legs.frontWaistband"));
  });

  it("cuts a pair from a wearer's measures", (): void => {
    assert.equal(cutGarment(AutoMovieArchetypeTrousers.draft(undefined, params)).success, true);
  });

  it("cuts the same pair whichever leg is longer, one quarter changed apart", (): void => {
    const longer = { ...leg, inseam: 0.78 };
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, left: longer })).success,
      true,
    );
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, right: longer })).success,
      true,
    );
  });

  it("cuts the outseam above the seat as long as the wearer's side", (): void => {
    for (const side of [0.175, 0.185]) {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, side }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      for (const id of ["leftBack", "rightBack"]) {
        const { points } = cut.value.pattern.panels.find((panel) => panel.id === id)!.edges.find((edge) => edge.id === "outseam.hip")!;
        const length: number = points.slice(1).reduce((sum, b, i) =>
          sum + AutoMovieGeometryMath.hypot(b.x - points[i]!.x, b.y - points[i]!.y), 0);
        assert.ok(Math.abs(length - side) < 1e-9, `${id}: ${length} for ${side}`);
      }
    }
  });

  it("refuses a leg whose inseam is shorter than the rise below the fork", (): void => {
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft(undefined, {
        ...params,
        left: { ...leg, inseam: -0.1 },
      })).success,
      false,
    );
  });

  it("reports the public limits of the waist, seat, darts and legs", (): void => {
    function check(change: Partial<AutoMovieArchetypeTrousers.IParams>, fields: readonly string[]): void {
      assertGarmentFields(cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, ...change })), fields);
    }
    // Each waist and seat arc has to stay positive both before and after ease.
    check({ waist: even(0), seat: even(0), waistEase: even(0.01) }, [
      "$.seat.backLeft", "$.seat.backRight", "$.seat.frontLeft", "$.seat.frontRight",
      "$.waist.backLeft", "$.waist.backRight", "$.waist.frontLeft", "$.waist.frontRight",
    ]);
    check({ waistEase: even(-0.19), seatEase: even(-0.23) }, [
      "$.seatEase.backLeft", "$.seatEase.backRight", "$.seatEase.frontLeft", "$.seatEase.frontRight",
      "$.waistEase.backLeft", "$.waistEase.backRight", "$.waistEase.frontLeft", "$.waistEase.frontRight",
    ]);
    // The controlling level and both dart tips must be above the seat.
    check({
      levels: [{ drop: params.depth, arcs: even(0), ease: even(-0.01) }],
      darts: [
        { quarter: "backLeft", intake: 0, depth: params.depth, centre: 0 },
        { quarter: "backRight", intake: 0, depth: params.depth, centre: 0 },
      ],
      allowance: { seam: -0.01, waist: -0.01, hem: -0.03 },
    }, [
      "$.allowance.hem", "$.allowance.seam", "$.allowance.waist",
      "$.darts[0].centre", "$.darts[0].depth", "$.darts[0].intake",
      "$.darts[1].centre", "$.darts[1].depth", "$.darts[1].intake",
      "$.levels[0].arcs.backLeft", "$.levels[0].arcs.backRight",
      "$.levels[0].arcs.frontLeft", "$.levels[0].arcs.frontRight", "$.levels[0].drop",
      "$.levels[0].ease.backLeft", "$.levels[0].ease.backRight",
      "$.levels[0].ease.frontLeft", "$.levels[0].ease.frontRight",
    ]);
    check({
      rise: 0, band: 0, segments: 1, density: 0, spacing: 0,
      crotch: { front: 0, back: 0 }, centre: { front: -0.01, back: -0.01 },
    }, [
      "$.band", "$.centre.back", "$.centre.front", "$.crotch.back", "$.crotch.front",
      "$.density", "$.depth", "$.rise", "$.segments", "$.spacing",
    ]);
    // Missing thigh girth also leaves no fork. Check that independently on either leg.
    const absent: AutoMovieArchetypeTrousers.ILeg = {
      thigh: 0, ease: 0, knee: 0, kneeGirth: 0, hem: 0, passage: 0, inseam: 0,
    };
    for (const side of ["left", "right"] as const)
      check({ [side]: absent }, [
        `$.${side}.ease`, `$.${side}.hem`, `$.${side}.inseam`, `$.${side}.knee`,
        `$.${side}.kneeGirth`, `$.${side}.passage`, `$.${side}.thigh`, `$.${side}.thigh`,
      ]);
  });

  it("keeps the same finished measurements when the wearer supplies signed ease", (): void => {
    const first: ReturnType<typeof cutGarment> = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, params));
    const second: ReturnType<typeof cutGarment> = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, {
      ...params,
      waist: even(0.2), waistEase: even(-0.01),
      seat: even(0.25), seatEase: even(-0.01),
      crotch: { front: 0.345, back: 0.375 }, crotchEase: { front: -0.01, back: -0.01 },
      levels: [{ drop: 0.1, arcs: even(0.21), ease: even(-0.01) }],
    }));
    assert.ok(first.success && second.success);
    for (const id of ["left.front.waistArc", "right.back.seatArc", "crotch.front", "crotch.back"])
      assert.ok(nclose(first.value.solution[id]!, second.value.solution[id]!, 1e-12), id);
  });

  it("refuses a dart below the full seat with the depth it was given", (): void => {
    const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, {
      ...params,
      darts: [{ quarter: "backLeft", intake: 0.02, depth: 0.2, centre: 0.08 }],
    }));
    assert.ok(!cut.success);
    assert.deepEqual(
      cut.errors.map((error) => [error.path, error.value]),
      [["$.darts[0].depth", 0.2]],
    );
  });

  it("refuses a seat ease that takes the seat narrower than the waist", (): void => {
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, seatEase: even(-0.2) }))
        .success,
      false,
    );
  });

  it("opens the front's centre seam by a fly whose teeth meet", (): void => {
    const draft = (fly?: readonly number[]) => cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, fly }));
    const [sewn, cut] = [draft(), draft([0.3, 0.65])];
    assert.ok(sewn.success && cut.success, JSON.stringify([sewn, cut]));
    const { closures, seams, topology } = cut.value;
    assert.deepEqual(closures.map(({ id }) => id), ["fly.0", "fly.1", "fly.waist"]);
    for (const { left, right } of closures) {
      assert.ok(Math.abs(left.point.x + right.point.x) < 1e-9 && Math.abs(left.point.y - right.point.y) < 1e-9);
    }
    const heights = closures.map(({ left }) => left.point.y);
    assert.ok(heights[0]! < heights[1]! && heights[1]! < heights[2]!, `${heights}`);
    assert.deepEqual(seams.find(({ id }) => id === "FrontRise")!.a.map(({ edge }) => edge), ["crotch"]);
    // The fly and the waist bound one opening, and each hem its own.
    assert.deepEqual(topology!.rims.map(({ names }) => [...new Set(names)].sort()).filter(([name]) => !name!.endsWith("Pocket")).sort(),
      [["fly", "waist"], ["left.cuff"], ["right.cuff"]]);
    // A button on the band and a slider under the teeth, or a button in place of each tooth.
    assert.deepEqual([sewn.value.solids, cut.value.solids!.map(({ id }) => id)], [undefined, ["waistButton", "zipPull"]]);
    assert.deepEqual(
      cut.value.sites.find(({ id }) => id === "zipPull")!.stops!.map(({ closure }) => closure),
      ["fly.0", "fly.1"],
    );
    const buttoned = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, fly: [0.3, 0.65], slider: null }));
    assert.ok(buttoned.success, buttoned.success ? "" : JSON.stringify(buttoned));
    assert.deepEqual(buttoned.value.solids!.map(({ id }) => id), ["waistButton", "flyButton0", "flyButton1"]);
    // It takes nothing from the cut.
    assert.equal(cut.value.solution["left.front.turn"], sewn.value.solution["left.front.turn"]);
    const refused = draft([0.5, 0.5]);
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["$.fly[1]"]);
  });

  it("names where hands take the waistband, the hems and the pockets it has", (): void => {
    const plain: string[] = ["frontWaistband", "leftHem", "rightHem"];
    const sites = (pockets: AutoMovieArchetypeTrousers.IPockets): string[] => {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, pockets }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      return cut.value.sites.map(({ id }) => id).sort();
    };
    assert.deepEqual(sites({ front: true, back: true }), [...plain, "backLeftPocket", "backRightPocket", "frontLeftPocket", "frontRightPocket"].sort());
    assert.deepEqual(sites({ front: false, back: true }), [...plain, "backLeftPocket", "backRightPocket"].sort());
    assert.deepEqual(sites({ front: false, back: false }), plain);
  });

  it("hangs bags as long as the author states", (): void => {
    const depths = (pockets: AutoMovieArchetypeTrousers.IPockets): (number | null)[] => {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, pockets }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      return ["frontLeftPocket", "backLeftPocket"].map((id) => cut.value.sites.find((site) => site.id === id)!.depth);
    };
    assert.deepEqual(depths({ front: 0.15, back: 0.12 }), [0.15, 0.12]);
    // From half the way between the waistband and the seat down to the fork, and from the waistband to the seat.
    const [front, back] = depths({ front: true, back: true });
    assert.ok(Math.abs(front! - 0.2175) < 1e-12 && Math.abs(back! - 0.135) < 1e-12);
    const refused = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, pockets: { front: 0, back: false } }));
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["$.pockets.front"]);
  });

  it("draws the quarters by the author's own shares", (): void => {
    const { BLOCK } = AutoMovieArchetypeTrousers;
    const cut = (block?: Partial<AutoMovieArchetypeTrousers.IBlock>) => {
      const result = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, block }));
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      return result.value;
    };
    const hem = ({ pattern }: ReturnType<typeof cut>, id: string): number => {
      const { points } = pattern.panels.find((panel) => panel.id === id)!.edges.find((edge) => edge.id === "hem")!;
      return Math.abs(points.at(-1)!.x - points[0]!.x);
    };
    const [usual, own] = [cut(), cut({ leg: 0.45, raise: 0.08 })];
    assert.ok(Math.abs(usual.solution.corner! - 0.17 * BLOCK.raise) < 1e-12);
    assert.ok(Math.abs(own.solution.corner! - 0.17 * 0.08) < 1e-12);
    // Both faces share the hem of 0.4 m as they share the leg.
    assert.ok(Math.abs(hem(usual, "leftFront") - 0.4 * BLOCK.leg) < 1e-9);
    assert.ok(Math.abs(hem(own, "leftFront") - 0.4 * 0.45) < 1e-9);
    assert.ok(Math.abs(hem(own, "leftBack") - 0.4 * 0.55) < 1e-9);
  });

  it.each([0.5, 0.6])("places the leg, hip and centre seams by the author's shares for a %s m thigh", (thigh): void => {
    const { BLOCK } = AutoMovieArchetypeTrousers;
    const { cos, sin, radians, hypot } = AutoMovieGeometryMath;
    type Point = { readonly x: number; readonly y: number };
    const measured: AutoMovieArchetypeTrousers.ILeg = { ...leg, thigh };
    for (const own of [{}, {
      fork: 0.3, grainline: 0.48, hips: 0.4,
      centre: { front: { start: 0.75, bend: 0.7, angle: 20 }, back: { start: 0.8, bend: 0.6, angle: 15 } },
    }]) {
      const block: AutoMovieArchetypeTrousers.IBlock = { ...BLOCK, ...own };
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, { ...params, left: measured, right: measured, block: own }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      const { solution, pattern } = cut.value;
      // The left back's chart is mirrored, which also turns its outline round.
      const run = (face: "front" | "back", id: string): readonly Point[] => {
        const { points } = pattern.panels.find((panel) => panel.id === (face === "front" ? "leftFront" : "leftBack"))!
          .edges.find((edge) => edge.id === id)!;
        return face === "front" ? points : points.map(({ x, y }) => ({ x: -x, y })).reverse();
      };
      for (const face of ["front", "back"] as const) {
        // The leg hangs about an axis across the finished seat of 0.24 m.
        const hem = run(face, "hem");
        assert.ok(nclose((hem[0]!.x + hem.at(-1)!.x) / 2, 0.24 * (1 - block.grainline * (1 + block.fork)), 1e-9), face);

        // The front's top turned to meet the back's leg. Its fork line lies level again after the way back.
        const turned: number = face === "front" ? radians(solution["left.out"]! + solution["left.in"]!) : 0;
        const crotch = run(face, "crotch");
        const fork = crotch.at(-1)!;
        const level = ({ x, y }: Point): Point => ({
          x: (x - fork.x) * cos(turned) + (y - fork.y) * sin(turned),
          y: (y - fork.y) * cos(turned) - (x - fork.x) * sin(turned),
        });
        const [waist, start] = [level(run(face, "rise")[0]!), level(crotch[0]!)];
        const { start: straight, bend, angle } = block.centre[face];
        // The full seat lies 0.15 m over the fork.
        assert.ok(nclose((waist.y - start.y) / (waist.y - 0.15), straight, 1e-9), face);
        const corner: number = waist.x + (start.x - waist.x) * waist.y / (waist.y - start.y);
        const reach: number = bend * Math.abs(corner);
        // The back's centre line crosses beyond the shorter fork. The seam still rises from it.
        if (face === "back") assert.equal(corner < 0, thigh === 0.5);
        // The front's seam stands nearly upright, so only its height runs one way.
        const flip = ({ x, y }: Point): Point => ({ x: y, y: x });
        const stray: number = strayFromCubic([
          flip(start),
          { x: start.y * (1 - bend), y: start.x + bend * (corner - start.x) },
          { x: reach * sin(radians(angle)), y: reach * cos(radians(angle)) },
          { x: 0, y: 0 },
        ], crotch.map(level).map(flip));
        assert.ok(stray < 1e-7, `${face} ${stray}`);
      }
      // The middle of the front's upper side takes three eighths of the handle at the hip bone.
      const side = run("front", "outseam.hip");
      const [low, middle, high] = [side[0]!, side[params.segments / 2]!, side.at(-1)!];
      const [x, y] = (["x", "y"] as const).map((axis) => (8 * middle[axis] - low[axis] - 4 * high[axis]) / 3);
      assert.ok(hypot(x! - 0.24, y! - (0.15 + 0.17 * block.hips)) < 1e-9, `${x} ${y}`);
    }
  });

  it("keeps only the selected pair of pockets and its mouth limits", () => {
    for (const face of ["front", "back"] as const) {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, {
        ...params, pockets: { front: face === "front", back: face === "back" },
        mouths: face === "front" ? { back: { width: 0 } } : { front: { side: -1, bag: 0 } },
      }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const mouths = cut.value.pattern.panels.flatMap(({ openings }) => openings?.map(({ id }) => id) ?? []);
      assert.deepEqual(mouths.sort(), [`${face}LeftPocket`, `${face}RightPocket`]);
    }
  });

  it("reports impossible leg shares and pocket mouths in public path order", (): void => {
    const { BLOCK, MOUTHS }: typeof AutoMovieArchetypeTrousers = AutoMovieArchetypeTrousers;
    const cut: ReturnType<typeof cutGarment> = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, {
      ...params,
      block: { ...BLOCK, leg: 1 },
      mouths: {
        front: { side: -0.01, bag: 1 }, back: { ...MOUTHS.back, width: 0 },
        clear: 0, gap: 0, plies: 0,
      },
    }));
    assertGarmentFields(cut, [
      "$.block.leg", "$.mouths.back.width", "$.mouths.clear", "$.mouths.front.bag",
      "$.mouths.front.side", "$.mouths.gap", "$.mouths.plies",
    ]);
  });

  it("turns the waist, the fly and the hems over as many cloths as the author states", (): void => {
    const plies = (own?: Partial<AutoMovieArchetypeTrousers.IPlies>) =>
      AutoMovieArchetypeTrousers.draft(undefined, { ...params, fly: [0.5], plies: own }).finishes!.filter(({ opening }) => !opening.endsWith("Pocket")).map(({ plies: count }) => count);
    assert.deepEqual(plies(), [2, 2, 3, 3]);
    assert.deepEqual(plies({ waist: 3, hem: 2 }), [3, 2, 2, 2]);
  });

  it("carries the author's fabric and custom fly buttons onto the cut", (): void => {
    const fabric: NonNullable<AutoMovieArchetypeTrousers.IParams["fabric"]> = {
      id: "cotton-twill",
      thickness: 0.0009,
      warp: 650,
      weft: 480,
      shear: 85,
      bending: 0.00005,
      damping: 0.015,
      friction: 0.5,
    };
    const button = { shape: { type: "sphere", radius: 0.008 }, mass: 0.005 } as const;
    const plain = cutGarment(AutoMovieArchetypeTrousers.draft(undefined, params));
    const zipped = cutGarment(
      AutoMovieArchetypeTrousers.draft(undefined, { ...params, fabric, fly: [0.3, 0.65], button }),
    );
    const buttoned = cutGarment(
      AutoMovieArchetypeTrousers.draft(undefined, {
        ...params,
        fly: [0.3, 0.65],
        slider: null,
        button,
      }),
    );
    assert.ok(plain.success && zipped.success && buttoned.success, JSON.stringify([plain, zipped, buttoned]));
    assert.equal(plain.value.fabric, undefined);
    assert.deepEqual(zipped.value.fabric, fabric);
    assert.equal(zipped.value.solids!.find(({ id }) => id === "waistButton")!.mass, 0.005);
    assert.deepEqual(
      buttoned.value.solids!.map(({ id, mass }) => [id, mass]),
      [["waistButton", 0.005], ["flyButton0", 0.005], ["flyButton1", 0.005]],
    );
  });

  it("preserves symbolic leg formulas and gates optional darts without clobbering sideHandle conditions", (): void => {
    const M = AutoMovieArchetypeGarmentMeasure;
    const knee = M.difference(0.75, M.wearerJoint("leftLowerLeg", "y"));
    const inseam = M.difference(0.75, M.wearerJoint("leftFoot", "y"));
    const intakeFront = M.difference(0.20, 0.22);
    const intakeBack = M.difference(0.24, 0.20);
    const declaration = AutoMovieArchetypeTrousers.draft(undefined, {
      pockets: { front: true, back: true },
      density: 0.22658,
      waist: even(0.19),
      waistEase: even(0),
      seat: even(0.23),
      seatEase: even(0.01),
      crotch: { front: 0.335, back: 0.355 },
      crotchEase: { front: 0, back: 0.01 },
      centre: { front: 0.01, back: 0.03 },
      rise: 0.32,
      depth: 0.17,
      band: 0.035,
      left: { ...leg, knee, inseam },
      right: { ...leg, knee, inseam },
      levels: [],
      darts: [
        { quarter: "frontLeft", intake: intakeFront, depth: 0.08, centre: 0.08, optional: true },
        { quarter: "backLeft", intake: intakeBack, depth: 0.09, centre: 0.08, optional: true },
      ],
      allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
      segments: 8,
    });
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "left.legKnee")?.value, knee);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "left.legInseam")?.value, inseam);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "left.front.intake")?.value, intakeFront);
    assert.deepEqual(declaration.figures?.find(({ id }) => id === "left.back.intake")?.value, intakeBack);
    const leftFront = declaration.pieces.find(({ id }) => id === "leftFront")!;
    assert.ok(leftFront.runs.some(({ id, when }) => id === "waistband" && when?.figure === "left.front.intake" && when.positive === false));
    assert.ok(leftFront.runs.some(({ id, when }) => id === "waistband.in" && when?.figure === "left.front.intake" && when.positive === true));
    assert.ok(leftFront.points?.some((p) => p.id === "sideRef.fit" && p.when?.figure === "left.front.wide" && p.when.positive === true));
    assert.ok(leftFront.points?.some((p) => p.id === "sideRef.fit" && p.when?.figure === "left.front.wide" && p.when.positive === false));
    const frontWaistSites = declaration.sites?.filter(({ id }) => id === "frontWaistband") ?? [];
    assert.equal(frontWaistSites.length, 2);
    assert.ok(declaration.limits?.filter(({ path }) => path.startsWith("darts[0].") && !path.endsWith(".quarter")).every(({ when }) => when?.figure === "left.front.intake" && when.positive === true));
  });
});
