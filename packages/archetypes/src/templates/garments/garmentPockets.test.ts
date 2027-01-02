import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentDeclaration, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeCoat } from "./AutoMovieArchetypeCoat";
import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";
import { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

const even = (value: number): AutoMovieArchetypeTrousers.IQuarters => (
  { frontLeft: value, frontRight: value, backLeft: value, backRight: value }
);
const far = (a: IAutoMovieVector2, b: IAutoMovieVector2): number => AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);

function coat(): IAutoMovieGarmentDeclaration {
  return AutoMovieArchetypeCoat.draft(undefined, {
    kind: "cardigan",
    collar: { width: 0.07, standHeight: 0.03 },
    left: { shoulder: 0.21, arm: 0.3, ease: 0.08, length: 0.62, cuff: 0.28, passage: 0.22, lowered: 0, forward: 0 },
    chest: even(0.25), chestEase: even(0.03), hip: even(0.23), hipEase: even(0.04), levels: [],
    allowance: { seam: 0.01, neck: 0.01, hem: 0.04, cuff: 0.03 },
    density: 0.3, torso: 0.75, depth: 0.22, slope: { front: 13, back: 13 }, halfNeck: 0.08, frontDrop: 0.2, backDrop: 0.02,
    placket: 0.02, band: 0.04, stations: [0.1, 0.25, 0.4, 0.55], segments: 8,
    pocket: { level: 0.25, centre: 0.13, width: 0.14, depth: 0.16 },
  });
}

function skirt(
  hip: number, centre: number = 0.07, seam: number = 0.01, mouths?: AutoMovieArchetypeTrousers.IParams["mouths"],
): IAutoMovieGarmentDeclaration {
  const quarter = { waist: 0.19, hip, centre, depth: 0.09 };
  return AutoMovieArchetypeSkirt.draft(undefined, {
    frontLeft: quarter, frontRight: quarter, backLeft: quarter, backRight: quarter,
    length: 0.5, hipDrop: 0.17, inclination: 6, flare: 1.1, lowAngle: 0, density: 0.2, spacing: 0.06,
    allowances: { seam, hem: 0.03, waist: seam },
    pockets: { front: 0.15, back: 0.12 }, mouths,
  });
}

function trousers(
  quarters: readonly (keyof AutoMovieArchetypeTrousers.IQuarters)[], centre: number = 0.08,
  seam: number = 0.01, mouths?: AutoMovieArchetypeTrousers.IParams["mouths"],
): IAutoMovieGarmentDeclaration {
  const leg: AutoMovieArchetypeTrousers.ILeg = { thigh: 0.5, ease: 0.04, knee: 0.34, kneeGirth: 0.38, hem: 0.4, passage: 0.33, inseam: 0.72 };
  return AutoMovieArchetypeTrousers.draft(undefined, {
    pockets: { front: true, back: true }, mouths, density: 0.2,
    waist: even(0.19), waistEase: even(0), seat: even(0.23), seatEase: even(0.01),
    crotch: { front: 0.335, back: 0.355 }, crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
    rise: 0.32, depth: 0.17, band: 0.035, left: leg, right: leg, levels: [], segments: 12,
    darts: quarters.map((quarter) => ({ quarter, intake: 0.02, depth: 0.1, centre })),
    allowance: { seam, waist: 0.01, hem: 0.03 },
  });
}

const PAIRS: readonly string[] = ["frontLeftPocket", "frontRightPocket", "backLeftPocket", "backRightPocket"];

describe("the pockets of a coat, a skirt and trousers", (): void => {
  it.each([
    ["a coat", coat(), ["leftPocket", "rightPocket"]],
    ["a skirt with darts", skirt(0.24), PAIRS],
    ["a skirt without darts", skirt(0.2), PAIRS],
    ["trousers with darts behind", trousers(["backLeft", "backRight"]), PAIRS],
    ["trousers with darts in front", trousers(["frontLeft", "frontRight"]), PAIRS],
    ["a skirt whose darts stand where the slanted mouths would begin", skirt(0.24, 0.145), PAIRS],
    ["trousers whose darts stand where the slanted mouths would begin", trousers(["frontLeft", "frontRight"], 0.155), PAIRS],
    ["a skirt without seam allowance", skirt(0.24, 0.07, 0), PAIRS],
    ["a skirt without seam allowance beside such darts", skirt(0.24, 0.145, 0), PAIRS],
    ["trousers without seam allowance", trousers(["backLeft", "backRight"], 0.08, 0), PAIRS],
    ["trousers without seam allowance beside such darts", trousers(["frontLeft", "frontRight"], 0.155, 0), PAIRS],
  ] as const)("open into a bag on %s", (_name, declaration, ids): void => {
    const result = cutGarment(declaration);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    // A mouth that met a seam or a dart would be left out with a warning.
    assert.equal(result.warnings, undefined, JSON.stringify(result.warnings));
    const { overlays, pattern: { panels }, seams, sites, topology } = result.value;
    for (const id of ids) {
      const panel = panels.find(({ openings }) => openings?.some((one) => one.id === id))!;
      const { lips } = panel.openings!.find((one) => one.id === id)!;
      const upper = lips.find((lip) => lip.id === `${id}.upper`)!.points;
      const lower = lips.find((lip) => lip.id === `${id}.lower`)!.points;
      const first: IAutoMovieVector2 = upper[0]!;
      const last: IAutoMovieVector2 = upper.at(-1)!;
      // The midpoint lies perpendicular to the upper lip by 2% of its length.
      assert.equal(lower.length, 3);
      const [mx, my] = [lower[1]!.x - (first.x + last.x) / 2, lower[1]!.y - (first.y + last.y) / 2];
      const [dx, dy] = [last.x - first.x, last.y - first.y];
      assert.ok(Math.abs(mx * dx + my * dy) < 1e-9, id);
      assert.ok(Math.abs(Math.hypot(mx, my) - 0.02 * Math.hypot(dx, dy)) < 1e-9, id);
      const bag = panels.find((one) => one.id === `${id}.bag`)!;
      const sewn = bag.edges.find((edge) => edge.id === "mouth")!.points;
      // The bag hangs from the upper lip, whose whole length its own edge has.
      assert.equal(seams.find((seam) => seam.id === `${id}.hang`)!.a[0]!.panel, panel.id);
      assert.ok(
        (far(upper[0]!, sewn.at(-1)!) < 1e-9 && far(upper.at(-1)!, sewn[0]!) < 1e-9)
          || (far(upper[0]!, sewn[0]!) < 1e-9 && far(upper.at(-1)!, sewn.at(-1)!) < 1e-9),
        id,
      );
      const overlay = overlays.find((one) => one.id === bag.id)!;
      assert.deepEqual([overlay.panel, overlay.side], [panel.id, "inner"]);
      // It is as long as a hand goes in.
      const site = sites.find((one) => one.id === id)!;
      const middle: number = (upper[0]!.y + upper.at(-1)!.y) / 2;
      const depth: number = id.startsWith("back")
        ? far(...(bag.edges.find((edge) => edge.id === "edge.0")!.points as [IAutoMovieVector2, IAutoMovieVector2]))
        : middle - Math.min(...bag.edges.flatMap(({ points }) => points.map(({ y }) => y)));
      assert.ok(Math.abs(depth - site.depth!) < 1e-9, `${id}: ${depth} for ${site.depth}`);
      // The lower lip and the edges of the bag bound one opening, so a hand comes between both cloths.
      const rim = topology!.rims.find(({ names }) => names.includes(id))!;
      assert.deepEqual([...new Set(rim.names)].sort(), [id, bag.id]);
      assert.ok(topology!.finishes!.some(({ opening }) => opening === id), id);
    }
  });

  it.each([
    ["a skirt", skirt(0.24, 0.145, 0, { clear: 0.05 })],
    ["trousers", trousers(["frontLeft", "frontRight"], 0.155, 0, { clear: 0.05 })],
  ] as const)("leaves the slanted mouths out of %s where the darts leave them no cloth, with a warning", (_name, declaration): void => {
    const result = cutGarment(declaration);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    for (const id of ["frontLeftPocket", "frontRightPocket"]) {
      assert.ok(result.warnings?.some((one) => JSON.stringify(one).includes(`Opening ${id} of piece`)), JSON.stringify(result.warnings));
      assert.ok(!result.value.pattern.panels.some(({ openings }) => openings?.some((one) => one.id === id)), id);
      assert.ok(!result.value.overlays.some((one) => one.id === `${id}.bag`), id);
    }
  });

  it("ends the front mouth of a skirt one allowance before the side seam", (): void => {
    const result = cutGarment(skirt(0.24));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
    const { edges, openings } = result.value.pattern.panels.find(({ id }) => id === "front")!;
    const seat: IAutoMovieVector2 = edges.find(({ id }) => id === "left.hip")!.points[0]!;
    const ends = openings!.find(({ id }) => id === "frontLeftPocket")!.lips[0].points;
    assert.ok(Math.abs(Math.min(...ends.map((point) => far(point, seat))) - 0.01) < 1e-9);
  });

  it("sews up a skirt's bag that would hang out of the hem, with a warning", (): void => {
    const declaration = (pockets: AutoMovieArchetypeSkirt.IPockets) => {
      const quarter = { waist: 0.19, hip: 0.24, centre: 0.07, depth: 0.09 };
      return AutoMovieArchetypeSkirt.draft(undefined, {
        frontLeft: quarter, frontRight: quarter, backLeft: quarter, backRight: quarter,
        length: 0.3, hipDrop: 0.17, inclination: 6, flare: 1.1, lowAngle: 0, density: 0.2, spacing: 0.06,
        allowances: { seam: 0.01, hem: 0.03, waist: 0.01 }, pockets,
      });
    };
    for (const face of ["front", "back"] as const) {
      const result = cutGarment(declaration({ [face]: 0.25 }));
      assert.ok(result.success, result.success ? "" : JSON.stringify(result));
      assert.ok(result.warnings?.length);
      assert.ok(result.warnings.every(({ path }) => path === `$.pockets.${face}`), JSON.stringify(result.warnings));
      const { overlays, sites, pattern: { panels } } = result.value;
      assert.equal(overlays.length, 2);
      for (const { id, points } of overlays) {
        // The bag keeps its length and is sewn one allowance above the hem.
        assert.ok(Math.abs(Math.min(...points.map(({ y }) => y)) - (0.01 - 0.3)) < 1e-9, id);
        assert.ok(Math.min(...panels.find((one) => one.id === id)!.edges.flatMap((edge) => edge.points.map(({ y }) => y))) < -0.3, id);
        assert.equal(sites.find((site) => `${site.id}.bag` === id)!.depth, 0.25);
      }
    }
  });
});
