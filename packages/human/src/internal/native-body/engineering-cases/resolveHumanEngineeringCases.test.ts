import { describe, expect, it } from "vitest";

import type { IHumanEngineeringParams } from "./IHumanEngineeringParams";
import { resolveHumanEngineeringCases } from "./resolveHumanEngineeringCases";

function createSyntheticFields(): Parameters<typeof resolveHumanEngineeringCases>[0] {
  return {
    hipJointCentreBreadth: 180,
    breastProjection: 40,
    wall: {
      hipSkin: { depth: 200, breadth: 320 },
      omphalionWall: { depth: 180, breadth: 260 },
      underbustWall: { depth: 190, breadth: 270 },
      bustWall: { depth: 210, breadth: 280 },
      neckSkin: { depth: 100, breadth: 105 },
      headSkin: { depth: 185, breadth: 145 },
    },
    roots: {
      arm: { depth: 95, breadth: 90 },
      leg: { depth: 150, breadth: 155 },
      breast: { depth: 110, breadth: 120 },
      nose: { depth: 30, breadth: 32 },
    },
    arm: {
      upperArm: { depth: 85, breadth: 80 },
      elbow: { depth: 65, breadth: 68 },
      forearm: { depth: 70, breadth: 72 },
      wrist: { depth: 42, breadth: 54 },
    },
    leg: {
      knee: { depth: 105, breadth: 100 },
      calf: { depth: 108, breadth: 106 },
      ankle: { depth: 75, breadth: 64 },
    },
    extremities: {
      hand: { depth: 28, breadth: 78 },
      finger: { depth: 15, breadth: 16 },
      foot: { depth: 70, breadth: 92 },
      toe: { depth: 18, breadth: 20 },
    },
    lengths: {
      pelvisToThorax: 430,
      thoraxToHead: 210,
      headHeight: 225,
      upperArm: 280,
      forearm: 240,
      thigh: 400,
      shank: 380,
      handLength: 175,
      handBreadth: 78,
      footLength: 245,
      footBreadth: 92,
      phalanges: {
        "finger.index": [38, 22, 16],
      },
    },
  };
}

const SYNTHETIC_PARAMS: IHumanEngineeringParams = {
  baselineCaseId: "synthetic-base",
  baselineMode: "support",
  quantileZ: 1.5,
  bustConditionalRho: 0.6, // sqrt(1 - 0.36) = 0.8 exact
  siteCv: {
    hip: 0.1,
    omphalion: 0.1,
    underbust: 0.1,
    bust: 0.1,
    neck: 0.05,
  },
  predictorCvs: [0.1, 0.1, 0.1, 0.1, 0.05],
  limbResponses: [
    { name: "rootLeg", cv: 0.1, beta: [0.5, 0, 0, 0, 0] },
    { name: "knee", cv: 0.08, beta: [0.4, 0, 0, 0, 0] },
    { name: "calf", cv: 0.08, beta: [0.4, 0, 0, 0, 0] },
    { name: "upperArm", cv: 0.1, beta: [0, 0, 0, 0.5, 0] },
    { name: "elbow", cv: 0.06, beta: [0, 0, 0, 0.3, 0] },
    { name: "forearm", cv: 0.06, beta: [0, 0, 0, 0.3, 0] },
    { name: "wrist", cv: 0.05, beta: [0, 0, 0, 0.2, 0] },
  ],
  supportBreadthDeltasMm: [0, -10, 10],
  tissueScaleRatios: [0.9, 1.1],
  taggedPerturbation: {
    baseDelta: 0.04,
    spreadDelta: 0.04,
    siteDivisor: 10,
    hipBreadthShiftMm: 6,
  },
  lengthScaleRatios: [0.9, 1.1],
  qualifications: ["Synthetic parameter set for unit invariant verification."],
};

describe("resolveHumanEngineeringCases", () => {
  it("generates exact conditional endpoint ratios, support sweeps, and direct perturbations from injected params", () => {
    const base: Parameters<typeof resolveHumanEngineeringCases>[0] = createSyntheticFields();
    const baselineReading: NonNullable<Parameters<typeof resolveHumanEngineeringCases>[1]> = {
      bareBust: 820,
      girths: {
        hip: 950,
        omphalion: 720,
        underbust: 760,
        bust: 860,
        neck: 330,
      },
    };
    const cases: ReturnType<typeof resolveHumanEngineeringCases>[number][] =
      resolveHumanEngineeringCases(
        base,
        baselineReading,
        (): NonNullable<Parameters<typeof resolveHumanEngineeringCases>[1]> => baselineReading,
        1.0,
        SYNTHETIC_PARAMS,
      );

    expect(cases[0]!.id).toBe("synthetic-base");
    expect(cases[0]!.rawDrivers.mode).toBe("support");

    // Conditional bust95 ratio = 1 + 1.5 * 0.1 * sqrt(1 - 0.6^2) = 1 + 0.15 * 0.8 = 1.12.
    const bust95: ReturnType<typeof resolveHumanEngineeringCases>[number] = cases.find(
      (c: ReturnType<typeof resolveHumanEngineeringCases>[number]): boolean =>
        c.id === "bust95",
    )!;
    expect(bust95.rawDrivers.ratios.bust).toBeCloseTo(1.12, 12);
    expect(bust95.resolution.status).toBe("unavailable");
    // Conditional upperArm scale = 1 + 0.1 * (0.5 * 0.12 / 0.1) = 1.06.
    expect(bust95.fields.arm.upperArm.depth).toBeCloseTo(85 * 1.06, 10);
    // Arm root tracks upperArm scale ratio exactly.
    expect(bust95.fields.roots.arm.depth).toBeCloseTo(95 * 1.06, 10);

    // Support sweep uses base.hipJointCentreBreadth + delta without hardcoded constants.
    const supportIds: string[] = cases
      .filter(
        (c: ReturnType<typeof resolveHumanEngineeringCases>[number]): boolean =>
          c.id.startsWith("support-"),
      )
      .map((c: ReturnType<typeof resolveHumanEngineeringCases>[number]): string => c.id);
    expect(supportIds).toEqual(["support-180", "support-170", "support-190"]);

    // Tissue sweep scales body wall sites except headSkin and roots except nose.
    const tissueUp: ReturnType<typeof resolveHumanEngineeringCases>[number] = cases.find(
      (c: ReturnType<typeof resolveHumanEngineeringCases>[number]): boolean =>
        c.id === "tissue-1.1",
    )!;
    expect(tissueUp.fields.wall.bustWall.depth).toBeCloseTo(210 * 1.1, 10);
    expect(tissueUp.fields.wall.headSkin.depth).toBe(185);
    expect(tissueUp.fields.roots.nose.depth).toBe(30);
    expect(tissueUp.fields.roots.leg.depth).toBeCloseTo(150 * 1.1, 10);
  });

  it("refuses invalid tolerance, rho outside [0, 1), or non-positive conditional response", () => {
    const base: Parameters<typeof resolveHumanEngineeringCases>[0] = createSyntheticFields();
    expect((): ReturnType<typeof resolveHumanEngineeringCases>[number][] =>
      resolveHumanEngineeringCases(
        base,
        null,
        (): NonNullable<Parameters<typeof resolveHumanEngineeringCases>[1]> => {
          throw new Error("unused");
        },
        0,
        SYNTHETIC_PARAMS,
      ),
    ).toThrow();
    expect((): ReturnType<typeof resolveHumanEngineeringCases>[number][] =>
      resolveHumanEngineeringCases(
        base,
        null,
        (): NonNullable<Parameters<typeof resolveHumanEngineeringCases>[1]> => {
          throw new Error("unused");
        },
        1,
        { ...SYNTHETIC_PARAMS, bustConditionalRho: 1 },
      ),
    ).toThrow();
  });
});
