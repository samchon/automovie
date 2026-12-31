import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGarmentSection,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";

const QUARTER: AutoMovieArchetypeSkirt.IQuarter = {
  waist: 0.19,
  hip: 0.24,
  centre: 0.07,
  depth: 0.09,
};

/** A skirt for a 0.76 m waist and a 0.96 m hip. */
function draft(
  change: Partial<AutoMovieArchetypeSkirt.IDraft> = {},
): AutoMovieArchetypeSkirt.IDraft {
  return {
    frontLeft: QUARTER,
    frontRight: QUARTER,
    backLeft: QUARTER,
    backRight: QUARTER,
    length: 0.5,
    hipDrop: 0.17,
    inclination: 6,
    flare: 1.1,
    lowAngle: 0,
    density: 0.2,
    spacing: 0.06,
    allowances: { seam: 0, hem: 0, waist: 0 },
    ...change,
  };
}

function section(y: number, arc: number): IAutoMovieGarmentSection {
  return {
    center: { x: 0, y, z: 0 },
    frontLeft: arc,
    frontRight: arc,
    backLeft: arc,
    backRight: arc,
  };
}

const SHAPING: AutoMovieArchetypeSkirt.IShaping = {
  waistEase: 0,
  hipEase: 0.01,
  centre: 0.07,
  depth: 0.09,
};

const STYLE: AutoMovieArchetypeSkirt.IStyle = {
  frontLeft: SHAPING,
  frontRight: SHAPING,
  backLeft: SHAPING,
  backRight: SHAPING,
  length: 0.5,
  inclination: 6,
  flare: 1.1,
  lowAngle: 0,
  density: 0.2,
  spacing: 0.06,
  allowances: { seam: 0, hem: 0, waist: 0 },
};

/** The fields a refusal names, in the order it names them. */
function refused(
  cut: ReturnType<typeof cutGarment>,
): readonly IAutoMovieCompilerFinding[] {
  assert.ok(!cut.success, "the measures were accepted");
  return cut.errors;
}

function fields(errors: readonly IAutoMovieCompilerFinding[]): string[] {
  return errors.map((error) => error.path);
}

describe("AutoMovieArchetypeSkirt refusals", (): void => {
  it("joins a scoped skirt to a separate waistband while leaving its side zip free", () => {
    const input = draft({ zip: [0.25, 0.75], frontRight: { ...QUARTER, hip: 0.19 } });
    const skirt = AutoMovieArchetypeSkirt.block(input, { id: "shell", attachedWaist: true });
    const order = ["frontLeft", "backLeft", "backRight", "frontRight"] as const;
    const band = order.map((id) => AutoMovieArchetypeGarmentPiece.strip({
      id, width: 0.19, length: 0.04, allowance: 0.005, free: { top: "waist" },
    }));
    const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id: "banded", density: input.density, spacing: input.spacing,
      parts: [
        skirt, ...band,
        ...order.flatMap((q, i) => [
          AutoMovieArchetypeGarmentSeam.join({ id: q, a: band[i]!.ports.bottom!, b: skirt.ports[`waist.${q}`]! }),
          AutoMovieArchetypeGarmentSeam.join({ id: `side.${q}`, a: band[i]!.ports.right!, b: band[(i + 1) % order.length]!.ports.left! }),
        ]),
      ],
      holds: [{ opening: "waist" }],
    }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.deepEqual(cut.value.holds.map((h) => h.opening), ["waist"]);
    assert.deepEqual(cut.value.topology!.rims.map((r) => r.names[0]).sort(), ["shell.hem", "shell.zip", "waist"]);
    assert.deepEqual(cut.value.closures.map((c) => c.id), ["shell.zip.0", "shell.zip.1"]);
    const pull = cut.value.sites.find((s) => s.id === "shell.zipPull")!;
    assert.deepEqual(pull.stops!.map((s) => s.closure), ["shell.zip.0", "shell.zip.1"]);
  });

  it("cuts the measures the refusals below change", (): void => {
    assert.equal(cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft())).success, true);
    assert.equal(
      cutGarment(AutoMovieArchetypeSkirt.fromSections(undefined,
        section(1, 0.19),
        section(0.83, 0.23),
        STYLE,
      )).success,
      true,
    );
  });

  it("names where hands take the waistband, the hem and the pockets it has", (): void => {
    const plain: string[] = ["frontWaistband", "leftHem", "rightHem"];
    const sites = (pockets?: AutoMovieArchetypeSkirt.IPockets): string[] => {
      const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ pockets, allowances: { seam: 0.01, hem: 0, waist: 0.01 } })));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      return cut.value.sites.map(({ id }) => id).sort();
    };
    assert.deepEqual(sites(), plain);
    assert.deepEqual(
      sites({ front: 0.15, back: 0.12 }),
      [...plain, "backLeftPocket", "backRightPocket", "frontLeftPocket", "frontRightPocket"].sort(),
    );
  });

  it("opens the left side by a zip whose teeth meet, and leaves the right one sewn", (): void => {
    const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ zip: [0.25, 0.5, 0.75] })));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    const { closures, seams, sites, topology } = cut.value;
    assert.deepEqual(closures.map(({ id }) => id), ["zip.0", "zip.1", "zip.2", "zip.waist"]);
    // The teeth climb along both lips, on the side of each chart that the wearer's left has.
    for (const [lip, sign] of [["left", 1], ["right", -1]] as const) {
      const points = closures.map((closure) => closure[lip].point);
      assert.ok(points.every(({ x, y }, i) => sign * x > 0 && (i === 0 || y > points[i - 1]!.y)), JSON.stringify(points));
    }
    assert.deepEqual(seams.map(({ id, a }) => [id, a.map(({ edge }) => edge)]), [["left", ["left"]], ["right", ["right.hip", "right"]]]);
    // The zip and the waist bound one opening, and the hem the other.
    assert.deepEqual(topology!.rims.map(({ names }) => [...new Set(names)].sort()).sort(), [["hem"], ["waist", "zip"]]);
    assert.ok(sites.some(({ id }) => id === "zipPull"));
    assert.deepEqual(
      sites.find(({ id }) => id === "zipPull")!.stops!.map(({ closure }) => closure),
      ["zip.0", "zip.1", "zip.2", "zip.waist"],
    );
    assert.deepEqual(cut.value.solids!.map(({ id }) => id), ["zipPull"]);
    for (const [zip, path] of [[[0.5, 0.4], "$.zip[1]"], [[1], "$.zip[0]"]] as const)
      assert.deepEqual(fields(refused(cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ zip }))))), [path]);
  });

  it("lets a wider section below the waist govern the hip", (): void => {
    const width = (profile?: AutoMovieArchetypeSkirt.IStyle["profile"]): number => {
      const cut = cutGarment(AutoMovieArchetypeSkirt.fromSections(
        undefined,
        section(1, 0.19), section(0.83, 0.23), { ...STYLE, profile },
      ));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      // The side's run from the hip to the waist starts at the hip's width.
      const { edges } = cut.value.pattern.panels.find(({ id }) => id === "front")!;
      return edges.find(({ id }) => id === "left.hip")!.points[0]!.x;
    };
    const ease = { frontLeft: 0.01, frontRight: 0.01, backLeft: 0.01, backRight: 0.01 };
    assert.ok(Math.abs(width() - 0.24) < 1e-12);
    assert.ok(Math.abs(width([{ section: section(0.7, 0.24), ease }]) - 0.25) < 1e-12);
    // A narrower one changes nothing.
    assert.ok(Math.abs(width([{ section: section(0.7, 0.2), ease }]) - 0.24) < 1e-12);
  });

  it("names bad measures in the order the draft states them", (): void => {
    assert.deepEqual(
      fields(
        refused(
          cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ density: 0, spacing: 0 }))),
        ),
      ),
      ["$.density", "$.spacing"],
    );
  });

  it("runs the side out to a waist that is wider than the hip, without a dart", (): void => {
    const own = { ...QUARTER, hip: 0.18 };
    const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ frontLeft: own, frontRight: own, backLeft: own, backRight: own })));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    assert.equal(cut.value.solution["front.left.intake"], 0);
    const { darts, edges } = cut.value.pattern.panels.find(({ id }) => id === "front")!;
    assert.equal(darts?.length ?? 0, 0);
    const [hip, waist] = [0, -1].map((i) => edges.find(({ id }) => id === "left.hip")!.points.at(i)!);
    assert.ok(waist!.x > hip!.x, `${waist!.x} over ${hip!.x}`);
  });

  it("refuses a dart below the hip with the depth it was given", (): void => {
    const errors = refused(
      cutGarment(AutoMovieArchetypeSkirt.draft(undefined,
        draft({ backRight: { ...QUARTER, depth: 0.2 } }),
      )),
    );
    assert.deepEqual(fields(errors), ["$.backRight.depth"]);
    assert.equal("value" in errors[0]! && errors[0].value, 0.2);
  });

  it("reports a hip at the hem or a waist at the hip by the public drop", (): void => {
    for (const [waist, hip, expected] of [
      [section(1, 0.19), section(1 - STYLE.length, 0.23), ["$.hipDrop"]],
      // All four dart tips would reach below the hip at this waist level.
      [section(0.83, 0.19), section(0.83, 0.23), [
        "$.backLeft.depth", "$.backRight.depth", "$.frontLeft.depth", "$.frontRight.depth", "$.hipDrop",
      ]],
    ] as const) {
      const names: string[] = fields(
        refused(cutGarment(AutoMovieArchetypeSkirt.fromSections(undefined, waist, hip, STYLE))),
      );
      assert.deepEqual(names, expected);
    }
  });

  it("names the quarter whose negative ease consumes its entire profile arc", (): void => {
    const names: string[] = fields(
      refused(
        cutGarment(AutoMovieArchetypeSkirt.fromSections(undefined,
          section(1, 0.19),
          section(0.83, 0.23),
          {
            ...STYLE,
            profile: [
              {
                section: section(0.7, 0.24),
                ease: {
                  frontLeft: -0.24,
                  frontRight: 0.01,
                  backLeft: 0.01,
                  backRight: 0.01,
                },
              },
            ],
          },
        )),
      ),
    );
    assert.deepEqual(names, ["$.profile[0].ease.frontLeft"]);
  });

  it("draws the panels by the author's own proportions", (): void => {
    const { BLOCK } = AutoMovieArchetypeSkirt;
    const solved = (block?: Partial<AutoMovieArchetypeSkirt.IBlock>) => {
      const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ block })));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      return cut.value.solution;
    };
    assert.ok(Math.abs(solved()["back.rise"]! - 0.17 * (BLOCK.back - 1)) < 1e-12);
    const own = solved({ back: 1.1, raise: 0.08 });
    assert.ok(Math.abs(own["back.rise"]! - 0.17 * 0.1) < 1e-12);
    assert.ok(Math.abs(own.raise! - 0.17 * 0.08) < 1e-12);
    assert.deepEqual(
      fields(refused(cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ block: { side: { above: 0.5, below: 1 } } }))))),
      ["$.block.side.below"],
    );
  });

  it("lowers the hem at the wearer's left on both panels and widens it by the flare", (): void => {
    const { tan, radians } = AutoMovieGeometryMath;
    for (const [lowAngle, flare] of [[0, 1.1], [4, 1.1], [-3, 1.3]] as const) {
      const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ lowAngle, flare })));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      // A quarter of the hip's 0.96 m, and its share of what the flare adds.
      const half = 0.24 + 0.96 * (flare - 1) / 4;
      const lowered = tan(radians(lowAngle)) * half;
      const sides = (["front", "back"] as const).map((face) => {
        const { edges } = cut.value.pattern.panels.find(({ id }) => id === face)!;
        const hem = edges.find(({ id }) => id === "hem")!.points;
        // The back's chart is seen from behind.
        const left = face === "front" ? 1 : -1;
        const end = (sign: number) => [hem[0]!, hem.at(-1)!].find(({ x }) => x * sign > 0)!;
        for (const [side, way] of [[left, -1], [-left, 1]] as const) {
          assert.ok(nclose(Math.abs(end(side).x), half, 1e-12));
          assert.ok(nclose(end(side).y, -0.5 + way * lowered, 1e-12), `${face} ${lowAngle} ${end(side).y}`);
        }
        return ["left", "right"].map((id) => {
          const { points } = edges.find((edge) => edge.id === id)!;
          return points.slice(1).reduce((sum, b, i) =>
            sum + AutoMovieGeometryMath.hypot(b.x - points[i]!.x, b.y - points[i]!.y), 0);
        });
      });
      // Equal quarters have equal sides below the hip, so sewing eases nothing in there.
      for (const i of [0, 1]) assert.ok(nclose(sides[0]![i]!, sides[1]![i]!, 1e-9), JSON.stringify(sides));
    }
  });

  it("runs each side in by its inclination and leaves the rest to the dart", (): void => {
    const { tan, radians } = AutoMovieGeometryMath;
    for (const inclination of [6, 10, 20]) {
      const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ inclination })));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      // The hip has 50 mm over the waist, and the side takes no more.
      const run = Math.min(0.05, tan(radians(inclination)) * 0.17);
      assert.ok(nclose(cut.value.solution["front.left.run"]!, run, 1e-12));
      assert.ok(nclose(cut.value.solution["front.left.intake"]!, 0.05 - run, 1e-12));
      const { darts } = cut.value.pattern.panels.find(({ id }) => id === "front")!;
      assert.equal(darts?.length ?? 0, run < 0.05 ? 2 : 0);
    }
  });

  it("cuts the same skirt from two sections as from their measures", (): void => {
    const slider = { shape: { type: "sphere", radius: 0.004 }, mass: 0.003 } as const;
    const shared = {
      lowAngle: 4, inclination: 8, flare: 1.2, segments: 6, zip: [0.25, 0.75], slider,
      pockets: { front: 0.14, back: 0.12 }, mouths: { back: { width: 0.4 } }, block: { back: 1.05, raise: 0.07 },
      allowances: { seam: 0.01, hem: 0.02, waist: 0.01 },
    } satisfies Partial<AutoMovieArchetypeSkirt.IDraft>;
    const measured = cutGarment(AutoMovieArchetypeSkirt.fromSections(
      undefined, section(1, 0.19), section(0.83, 0.23), { ...STYLE, ...shared },
    ));
    const own = { ...QUARTER, hip: 0.23 + SHAPING.hipEase };
    const stated = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({
      ...shared, hipDrop: 1 - 0.83, frontLeft: own, frontRight: own, backLeft: own, backRight: own,
    })));
    assert.ok(measured.success && stated.success, JSON.stringify([measured, stated]));
    for (const key of ["pattern", "placements", "closures", "sites", "solids", "overlays"] as const)
      assert.deepEqual(measured.value[key], stated.value[key], key);
    assert.deepEqual(measured.value.solids!.map(({ id, mass }) => [id, mass]), [["zipPull", 0.003]]);
  });

  it("opens the pockets where the author states them", (): void => {
    const width = (mouths?: AutoMovieArchetypeSkirt.IDraft["mouths"]): number => {
      const cut = cutGarment(AutoMovieArchetypeSkirt.draft(undefined, draft({ pockets: { back: 0.12 }, mouths })));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      const back = cut.value.pattern.panels.find(({ id }) => id === "back")!;
      const waist = back.edges.find(({ id }) => id === "waist.right.out" || id === "waist.right")!;
      const span = Math.abs(waist.points[0]!.x);
      assert.ok(span > 0);
      const opening = back.openings!.find(({ id }) => id === "backRightPocket")!;
      const lip = opening.lips.find(({ id }) => id === "backRightPocket.upper")!.points;
      return Math.abs(lip.at(-1)!.x - lip[0]!.x) / span;
    };
    assert.ok(Math.abs(width() - AutoMovieArchetypeSkirt.MOUTHS.back.width) < 1e-12);
    assert.ok(Math.abs(width({ back: { width: 0.4 } }) - 0.4) < 1e-12);
    assert.ok(Math.abs(width({ front: { side: -1, bag: 0 }, back: { width: 0.4 } }) - 0.4) < 1e-12);
  });
});
