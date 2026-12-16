import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeUnderwear } from "../../garment";
import type { IUnderwearShell } from "../underwear/IUnderwearShell";
import type { IGarmentCoverageReport } from "./IGarmentCoverageReport";
import type { IGarmentCoverageRequirement } from "./IGarmentCoverageRequirement";
import type { IGarmentCoverageSpecification } from "./IGarmentCoverageSpecification";
import type { IGarmentOpening } from "./IGarmentOpening";
import type { IGarmentRegionReport } from "./IGarmentRegionReport";
import { prepareGarmentCoverage } from "./prepareGarmentCoverage";
import { prepareUnderwearCoverage } from "./prepareUnderwearCoverage";

const both: IAutoMovieHumanUnderwear = { top: "bra", bottom: "boxerBriefs", color: "#336699" };

test("a twisted chest turns the coverage strip and straps independently of the hips", () => {
  const straight: IAutoMovieGarmentWearer = tube();
  const turned: IAutoMovieGarmentWearer = tube(true);
  const twisted: IAutoMovieGarmentWearer = {
    ...straight,
    joints: {
      ...straight.joints,
      leftUpperArm: turned.joints.leftUpperArm!,
      rightUpperArm: turned.joints.rightUpperArm!,
    },
  };
  const a = prepareUnderwearCoverage(straight, both).requirements;
  const b = prepareUnderwearCoverage(twisted, both).requirements;
  assert.deepEqual(b[1]!.inside, a[1]!.inside);
  // A quarter turn moves the point at column 8 to column 0 on the same tube.
  for (let column: number = 0; column < 32; ++column)
    assert.ok(nclose(b[0]!.inside[at(88, column)]!, a[0]!.inside[at(88, column + 8)]!, 1e-12));
  const bra = AutoMovieArchetypeUnderwear.prepare(twisted, both).find((shell) => shell.name === "bra")!;
  // At shoulder height a strap crosses the side of the tube, leaving
  // the midline inside the neckline. Here the side lies on the Z axis.
  assert.ok(bra.sources.includes(at(105, 8)));
  assert.ok(!bra.sources.includes(at(105, 0)));
});

function at(row: number, column: number): number {
  return row * 32 + column % 32;
}

/**
 * Torso-sized tube with 1 cm rows from 0.40 m to 1.60 m, wound outward, hip
 * joints 0.18 m apart at 0.90 m, knees at 0.45 m and shoulders 0.36 m apart at
 * 1.45 m, optionally turned a quarter turn about +Y.
 */
function tube(turned: boolean = false): IAutoMovieGarmentWearer {
  function point(x: number, y: number, z: number = 0): IAutoMovieVector3 {
    return turned ? { x: z, y, z: -x } : { x, y, z };
  }
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 120; ++row)
    for (let column: number = 0; column < 32; ++column) {
      const angle: number = (Math.PI * column) / 16;
      const { x, y, z }: IAutoMovieVector3 = point(0.135 * Math.cos(angle), (40 + row) / 100, 0.135 * Math.sin(angle));
      positions.push(x, y, z);
      if (row === 120) continue;
      const a: number = at(row, column);
      const b: number = at(row, column + 1);
      indices.push(a, a + 32, b, b, a + 32, b + 32);
    }
  return {
    positions,
    indices,
    joints: {
      leftUpperLeg: point(0.09, 0.9),
      rightUpperLeg: point(-0.09, 0.9),
      leftLowerLeg: point(0.09, 0.45),
      rightLowerLeg: point(-0.09, 0.45),
      leftUpperArm: point(0.18, 1.45),
      rightUpperArm: point(-0.18, 1.45),
    },
  };
}

/**
 * Close the tube's last quad column on render copies of column 0 at
 * `3872 + row`, declared as one physical seam or left undeclared.
 */
function seam(wearer: IAutoMovieGarmentWearer, declared: boolean): IAutoMovieGarmentWearer {
  const positions: number[] = Array.from(wearer.positions);
  const indices: number[] = Array.from(wearer.indices);
  const first: number = positions.length / 3;
  const references: (number | null)[] = new Array<number | null>(first + 121).fill(null);
  for (let row: number = 0; row <= 120; ++row) {
    const v: number = 3 * at(row, 0);
    positions.push(positions[v]!, positions[v + 1]!, positions[v + 2]!);
    references[at(row, 0)] = row;
    references[first + row] = row;
    if (row === 120) continue;
    // The closing quad's lower triangle (a, a + 32, b) and upper (b, a + 32, b + 32).
    const t: number = 6 * at(row, 31);
    indices[t + 2] = first + row;
    indices[t + 3] = first + row;
    indices[t + 5] = first + row + 1;
  }
  const sources: IAutoMovieMeshPhysicalSource[] = Array.from(
    { length: 121 },
    (_: unknown, id: number): IAutoMovieMeshPhysicalSource => ({ domain: "tube", id }),
  );
  return declared
    ? { ...wearer, positions, indices, physicalVertices: { sources, vertices: references } }
    : { ...wearer, positions, indices };
}

function verify(
  wearer: IAutoMovieGarmentWearer,
  shells: readonly IUnderwearShell[],
  specification: IGarmentCoverageSpecification,
): IGarmentCoverageReport {
  return prepareGarmentCoverage(wearer, shells, specification)(
    wearer.positions,
    shells.map((shell: IUnderwearShell): number[] => shell.positions),
  );
}

function region(report: IGarmentCoverageReport, name: string): IGarmentRegionReport {
  const found: IGarmentRegionReport | undefined = report.regions.find(
    (part: IGarmentRegionReport): boolean => part.name === name);
  assert.ok(found);
  return found;
}

test("the public pose check keeps the bound topology and reads the actual drawing buffers", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const shells: AutoMovieArchetypeUnderwear.IShell[] =
    AutoMovieArchetypeUnderwear.prepare(wearer, both);
  const check: AutoMovieArchetypeUnderwear.CheckCoverage =
    AutoMovieArchetypeUnderwear.prepareCoverage(wearer, both, shells);
  const skin: Float32Array = Float32Array.from(wearer.positions);
  const layers: Float32Array[] = shells.map(
    (panel: AutoMovieArchetypeUnderwear.IShell): Float32Array => Float32Array.from(panel.positions),
  );
  // A host may release the neutral records once the draw buffers are ready.
  shells.length = 0;
  const first: AutoMovieArchetypeUnderwear.ICoverageReport = check(skin, layers);
  assert.ok(first.success);
  assert.throws(() => check(skin, []), /per prepared shell/);
  const drawn: Float32Array = layers[0]!;
  const saved: number = drawn[0]!;
  drawn[0] = saved + 0.01;
  const changed: AutoMovieArchetypeUnderwear.ICoverageReport = check(skin, layers);
  assert.equal(changed.success, false);
  assert.deepEqual(changed.shells[0]!.detached, [0]);
  assert.equal(region(changed, "pelvis").success, false);
  assert.equal(region(changed, "chest").success, true);
  drawn[0] = saved;
  assert.ok(check(skin, layers).success);
  assert.deepEqual(first.shells[0]!.detached, []);
});

test("the current underwear cut certifies on the tube and a hole in its chest does not", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  for (const bottom of ["briefs", "boxerBriefs"] as const) {
    const choices: IAutoMovieHumanUnderwear = { ...both, bottom };
    const report: IGarmentCoverageReport = verify(
      wearer, AutoMovieArchetypeUnderwear.prepare(wearer, choices), prepareUnderwearCoverage(wearer, choices));
    assert.equal(report.success, true, bottom);
    for (const part of report.regions) {
      assert.ok(part.requiredArea > 0);
      assert.ok(part.witnesses.count > 0);
      assert.equal(part.witnesses.covered, part.witnesses.count);
    }
  }
  const shells: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(wearer, both);
  const bra: IUnderwearShell | undefined = shells.find(
    (shell: IUnderwearShell): boolean => shell.name === "bra");
  assert.ok(bra);
  // The front triangle at 1.30 m, 73% of the hip-to-shoulder height.
  const corners: number[] = [at(90, 8), at(91, 8), at(90, 9)];
  let face: number = -1;
  for (let f: number = 0; f < bra.indices.length / 3 && face < 0; ++f)
    if (corners.every((skin: number, j: number): boolean => {
      const k: number = bra.indices[3 * f + j]!;
      return bra.sources[k] === skin && bra.partners[k] === skin;
    }))
      face = f;
  assert.ok(face >= 0);
  const holed: IUnderwearShell = {
    ...bra,
    indices: bra.indices.filter((_: number, i: number): boolean => Math.floor(i / 3) !== face),
  };
  const report: IGarmentCoverageReport = verify(
    wearer,
    shells.map((shell: IUnderwearShell): IUnderwearShell => shell === bra ? holed : shell),
    prepareUnderwearCoverage(wearer, both),
  );
  const chest: IGarmentRegionReport = region(report, "chest");
  assert.equal(report.success, false);
  assert.equal(chest.openings.length, 3);
  assert.deepEqual(chest.witnesses.failures, [
    { triangle: 2 * at(90, 8), type: "uncovered", distance: null },
  ]);
  assert.equal(region(report, "pelvis").success, true);
});

test("the cut certifies across a declared seam and opens along an undeclared one", (): void => {
  for (const bottom of ["briefs", "boxerBriefs"] as const) {
    const choices: IAutoMovieHumanUnderwear = { ...both, bottom };
    const wearer: IAutoMovieGarmentWearer = seam(tube(), true);
    const report: IGarmentCoverageReport = verify(
      wearer, AutoMovieArchetypeUnderwear.prepare(wearer, choices), prepareUnderwearCoverage(wearer, choices));
    assert.equal(report.success, true, bottom);
  }
  // Without a declaration the producer keeps the copies apart, so the bottom
  // ends on both sides of the closing column through the pelvis band, from
  // 0.90 m to 0.96 m, where each copy has only its own side of skin.
  const wearer: IAutoMovieGarmentWearer = seam(tube(), false);
  const report: IGarmentCoverageReport = verify(
    wearer, AutoMovieArchetypeUnderwear.prepare(wearer, both), prepareUnderwearCoverage(wearer, both));
  const pelvis: IGarmentRegionReport = region(report, "pelvis");
  assert.equal(report.success, false);
  assert.deepEqual(pelvis.uncovered, []);
  assert.deepEqual(pelvis.witnesses.failures, []);
  assert.equal(pelvis.openings.length, 12);
  assert.ok(pelvis.openings.every((opening: IGarmentOpening): boolean => opening.border));
});

test("an omitted garment is a missing panel, not an exemption", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const choices: IAutoMovieHumanUnderwear = { ...both, top: "none", bottom: "briefs" };
  const report: IGarmentCoverageReport = verify(
    wearer, AutoMovieArchetypeUnderwear.prepare(wearer, choices), prepareUnderwearCoverage(wearer, choices));
  const chest: IGarmentRegionReport = region(report, "chest");
  assert.equal(chest.missing, true);
  assert.equal(chest.success, false);
  assert.ok(chest.uncovered.length > 0);
  assert.equal(region(report, "pelvis").success, true);
  assert.equal(report.success, false);
});

test("regions follow the wearer's own frame and exclude rejected skin", (): void => {
  const straight: IGarmentCoverageSpecification = prepareUnderwearCoverage(tube(), both);
  const turned: IGarmentCoverageSpecification = prepareUnderwearCoverage(tube(true), both);
  straight.requirements.forEach((requirement: IGarmentCoverageRequirement, r: number): void => {
    const other: ArrayLike<number> = turned.requirements[r]!.inside;
    for (let v: number = 0; v < requirement.inside.length; ++v)
      assert.ok(nclose(other[v]!, requirement.inside[v]!, 1e-12));
  });
  // 3 cm below the hip joints the medial strip continues at the front and back
  // columns while the sides end at hip height.
  const pelvis: ArrayLike<number> = straight.requirements[1]!.inside;
  assert.ok(pelvis[at(47, 8)]! > 0 && pelvis[at(47, 24)]! > 0);
  assert.ok(pelvis[at(47, 0)]! < 0 && pelvis[at(47, 16)]! < 0);

  const wearer: IAutoMovieGarmentWearer = tube();
  const excluded: IGarmentCoverageSpecification = prepareUnderwearCoverage({
    ...wearer,
    accepts: (v: number): boolean => wearer.positions[3 * v + 1]! < 1.1,
  }, both);
  const report: IGarmentCoverageReport = verify(wearer, AutoMovieArchetypeUnderwear.prepare(wearer, both), excluded);
  const chest: IGarmentRegionReport = region(report, "chest");
  assert.equal(chest.requiredArea, 0);
  assert.equal(chest.witnesses.count, 0);
  assert.equal(chest.success, false);
  assert.equal(region(report, "pelvis").success, true);
});
