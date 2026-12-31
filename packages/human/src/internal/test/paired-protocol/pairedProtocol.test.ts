import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanParameterExample } from "../people/createHumanParameterExample";
import { evaluateSectionSegments } from "../stage-witness/evaluateSectionSegments";
import type { IPairedBodyReferenceRecord } from "./IPairedBodyReferenceRecord";
import { alignPairedLandmarksRigid } from "./alignPairedLandmarksRigid";
import { comparePairedBodyTrials } from "./comparePairedBodyTrials";
import { evaluatePairedBodyProtocol } from "./evaluatePairedBodyProtocol";
import { measureBidirectionalDistanceMm } from "./measureBidirectionalDistanceMm";

function syntheticReference(
  overrides?: Partial<IPairedBodyReferenceRecord>,
): IPairedBodyReferenceRecord {
  const contourPoints: AutoMovieVector3Tuple[] = Array.from({ length: 24 }, (_, i) => {
    const a: number = (2 * Math.PI * i) / 24;
    // Waist ellipse in cm: radius 14 cm x 11 cm at y = 105 cm.
    return [11 * AutoMovieGeometryMath.cos(a), 105, 14 * AutoMovieGeometryMath.sin(a)];
  });
  return {
    provenance: {
      engine: "synthetic-control",
      engineVersion: "1.0.0",
      rigVersion: "control-rig-v1",
      identityVersion: "control-adult-v1",
      detailLevel: "lod0",
      authorized: true,
      licensedReferencePresent: false,
      achievedContoursPresent: true,
      comparisonKind: "targetDriven",
      syntheticControl: true,
    },
    frame: {
      posture: "T",
      unit: "cm",
      unitToMmScale: 10,
      handedness: "rightHanded",
      upAxis: "Y",
      forwardAxis: "X",
      rootTransform: [
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ],
    },
    sex: "male",
    statureMm: 1756,
    massKg: 78,
    ageYears: 30,
    constraints: [
      {
        name: "chest",
        siteDefinition: "chestCircumference",
        side: "midline",
        active: true,
        target: 99.0,
        readbackTarget: 99.0,
        achieved: 99.2,
        min: 75,
        max: 140,
        unit: "cm",
      },
      {
        name: "waist",
        siteDefinition: "naturalWaist",
        side: "midline",
        active: true,
        target: 84.0,
        readbackTarget: 84.0,
        achieved: 84.3,
        min: 60,
        max: 130,
        unit: "cm",
      },
      {
        name: "hip",
        siteDefinition: "hipCircumference",
        side: "midline",
        active: true,
        target: 98.0,
        readbackTarget: 98.0,
        achieved: 98.1,
        min: 75,
        max: 140,
        unit: "cm",
      },
      {
        name: "biacromialBreadth",
        siteDefinition: "biacromial",
        side: "midline",
        active: true,
        target: 39.7,
        readbackTarget: 39.7,
        achieved: 39.7,
        min: 30,
        max: 52,
        unit: "cm",
      },
    ],
    landmarks: {
      suprasternale: [8.0, 143.8, 0.0],
      leftAcromion: [0.0, 144.1, -19.85],
      rightAcromion: [0.0, 144.1, 19.85],
      umbilicus: [11.0, 105.0, 0.0],
    },
    scaleChecks: [
      { between: ["leftAcromion", "rightAcromion"], lengthMm: 397, toleranceMm: 0.5 },
      { between: ["suprasternale", "umbilicus"], lengthMm: 389, toleranceMm: 0.5 },
    ],
    contours: [
      {
        feature: "naturalWaist",
        side: "midline",
        points: contourPoints,
      },
    ],
    unmatchedSemantics: ["head", "joints", "weights", "expressions"],
    ...overrides,
  };
}

test("paired body-control protocol verifies cm-to-mm conversion, rigid alignment, separate measurement buckets, control response and #9073 section comparison while keeping missing external references unverified", (): void => {
  const head = createHumanParameterExample().head;
  const base = syntheticReference();
  // Rotate base landmarks and contours by +25 deg around Y and translate by [40, -15, 22] mm
  // to prove rigid-only alignment (det(R) = +1, scale = 1) recovers exact zero error.
  const angle: number = (25 * Math.PI) / 180;
  const ca: number = AutoMovieGeometryMath.cos(angle);
  const sa: number = AutoMovieGeometryMath.sin(angle);
  const moveToHumanMm = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const mx: number = x * 10;
    const my: number = y * 10;
    const mz: number = z * 10;
    return [
      ca * mx + sa * mz + 40,
      my - 15,
      -sa * mx + ca * mz + 22,
    ];
  };
  const humanLandmarksMm: Record<string, AutoMovieVector3Tuple> = {};
  for (const [k, v] of Object.entries(base.landmarks)) {
    humanLandmarksMm[k] = moveToHumanMm(v);
  }
  const humanContourMm: AutoMovieVector3Tuple[] = base.contours[0]!.points.map(moveToHumanMm);

  const report = evaluatePairedBodyProtocol(base, head, {
    landmarksMm: humanLandmarksMm,
    contoursMm: [{ ...base.contours[0]!, points: humanContourMm }],
    posture: "T",
    comparisonKind: "targetDriven",
  }, { expectedPosture: "T", expectedComparisonKind: "targetDriven" });

  // Without a licensed external asset on disk, `verified` MUST stay false even when synthetic controls pass!
  assert.equal(report.verified, false);
  assert.equal(report.syntheticControlPassed, true);
  assert.ok(report.rejections.some((r) => r.code === "missingReference"));

  // Rigid alignment recovers exact zero RMS with proper rotation det(R) = +1 and scale = 1.
  assert.ok(report.rigidAlignment);
  assert.equal(report.rigidAlignment.scaleFactor, 1);
  assert.ok(Math.abs(report.rigidAlignment.rotationDeterminant - 1) <= 1e-9);
  assert.ok(report.rigidAlignment.rmsErrorMm <= 1e-6);
  assert.ok(report.bidirectionalDistanceMm);
  assert.ok(report.bidirectionalDistanceMm.refToHumanMax <= 1e-6);
  assert.ok(report.bidirectionalDistanceMm.humanToRefMax <= 1e-6);

  // Separate observed, inferred, defaulted, missing and corrected buckets + separate target vs achieved runs.
  assert.equal(report.measurementBuckets.observed.waistCircumference, 840);
  assert.equal(report.targetDrivenHumanMeasures.waistCircumference, 840);
  assert.equal(report.achievedDrivenHumanMeasures.waistCircumference, 843);
  assert.ok(Object.keys(report.measurementBuckets.inferred).length > 0);
  assert.ok(report.measurementBuckets.missing.includes("highHipCircumference"));
  assert.deepEqual(report.unmatchedSemantics, ["head", "joints", "weights", "expressions"]);

  // Single-control perturbation (+3 cm waist = +30 mm) moves Human target-driven waist by exactly +30 mm.
  const perturbed = syntheticReference({
    constraints: base.constraints.map((c) =>
      c.name === "waist" ? { ...c, target: 87.0, readbackTarget: 87.0, achieved: 87.2 } : c,
    ),
  });
  const perturbedReport = evaluatePairedBodyProtocol(perturbed, head);
  assert.equal(
    perturbedReport.targetDrivenHumanMeasures.waistCircumference! -
      report.targetDrivenHumanMeasures.waistCircumference!,
    30,
  );

  // #9073 physical section comparison on aligned contour segments (metres).
  const fit = alignPairedLandmarksRigid(
    Object.values(base.landmarks).map(([x, y, z]): AutoMovieVector3Tuple => [x * 10, y * 10, z * 10]),
    Object.values(humanLandmarksMm),
  );
  const alignedM: AutoMovieVector3Tuple[] = base.contours[0]!.points.map((p) => {
    const mm = fit.transformPoint([p[0] * 10, p[1] * 10, p[2] * 10]);
    return [mm[0] * 0.001, mm[1] * 0.001, mm[2] * 0.001];
  });
  const segs: [number, number, number, number][] = alignedM.map((p0, i) => {
    const p1 = alignedM[(i + 1) % alignedM.length]!;
    return [p0[0] - 0.04, p0[2] - 0.022, p1[0] - 0.04, p1[2] - 0.022];
  });
  const sectionFindings = evaluateSectionSegments(
    "packedRest",
    segs,
    {
      feature: "naturalWaist",
      side: "midline",
      origin: [0.04, 1.035, 0.022],
      normal: [0, 1, 0],
      uAxis: [1, 0, 0],
      vAxis: [0, 0, 1],
      positionTolerance: 0.002,
      slopeTolerance: 0.15,
    },
    [12, 24],
  );
  assert.deepEqual(sectionFindings, []);
});

test("the six-adult protocol separates target response from achieved response and rejects mixed trials", () => {
  const head = createHumanParameterExample().head;
  const base = syntheticReference();
  const mm = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [10 * x, 10 * y, 10 * z];
  const humanSurface = {
    posture: base.frame.posture, comparisonKind: base.provenance.comparisonKind,
    landmarksMm: Object.fromEntries(Object.entries(base.landmarks).map(([k, value]) => [k, mm(value)])),
    contoursMm: base.contours.map((c) => ({ ...c, points: c.points.map(mm) })),
  };
  const pairs = (["male", "female"] as const).flatMap((sex) =>
    (["lean", "average", "highBMI"] as const).map((population, index) => {
      const reference = syntheticReference({
        sex, massKg: [60, 75, 105][index]!,
        provenance: { ...base.provenance, identityVersion: `${sex}/${population}` },
      });
      const original = { population, reference, head, humanSurface };
      const edited = { ...original, reference: {
        ...reference, constraints: reference.constraints.map((c) =>
          c.name === "waist" ? { ...c, target: 87, readbackTarget: 87, achieved: 87.2 } : c),
      } };
      return { original, edited, control: "waist" };
    }));
  const comparison = comparePairedBodyTrials(pairs);
  assert.deepEqual(comparison.errors, []);
  assert.equal(comparison.verified, false);
  for (const { responses } of comparison.results) {
    const waist = responses.find(({ field }) => field === "waistCircumference");
    assert.ok(waist);
    assert.equal(waist.target, 30);
    assert.equal(waist.achieved, 29);
  }
  assert.ok(comparePairedBodyTrials(pairs.slice(1)).errors.some((e) => e.includes("Missing")));
  assert.ok(comparePairedBodyTrials(pairs.map((p) => ({ ...p, control: "hip" })))
    .errors.some((e) => e.includes("waist")));
});

test("a matching contour distance does not hide inward offsets or a reversed normal", () => {
  const measured = measureBidirectionalDistanceMm(
    [[0, 0, 0], [0, 10, 0]], [[-2, 10, 0], [2, 0, 0]],
    [[1, 0, 0], [1, 0, 0]], [[-1, 0, 0], [1, 0, 0]],
  );
  assert.equal(measured.symmetricMean, 2);
  assert.deepEqual(measured.signedProfileMm, [2, -2]);
  assert.equal(measured.minimumNormalDot, -1);
});

test("metadata alone cannot verify a paired surface and opposite contours never substitute for each other", () => {
  const head = createHumanParameterExample().head;
  const base = syntheticReference();
  const record = syntheticReference({
    provenance: {
      ...base.provenance, licensedReferencePresent: true, syntheticControl: false,
      pluginVersion: "control", heightScaling: false, conformedToTargetMesh: false,
    },
    contours: [
      { feature: "arm", side: "left", points: [[0, 0, -2], [1, 0, -2], [0, 1, -2]] },
      { feature: "arm", side: "right", points: [[0, 0, 2], [1, 0, 2], [0, 1, 2]] },
    ],
  });
  const absent = evaluatePairedBodyProtocol(record, head);
  assert.equal(absent.verified, false);
  assert.ok(absent.rejections.some((r) => r.code === "missingSurface"));
  const human = {
    posture: "T", comparisonKind: "targetDriven",
    landmarksMm: Object.fromEntries(Object.entries(base.landmarks).map(([name, [x, y, z]]) =>
      [name, [10 * x, 10 * y, 10 * z] as AutoMovieVector3Tuple])),
    contoursMm: [
      { feature: "arm", side: "right", points: [[0, 0, -20], [10, 0, -20], [0, 10, -20]] as AutoMovieVector3Tuple[] },
      { feature: "arm", side: "left", points: [[0, 0, 20], [10, 0, 20], [0, 10, 20]] as AutoMovieVector3Tuple[] },
    ],
  } as const;
  const swapped = evaluatePairedBodyProtocol(record, head, human);
  assert.deepEqual(swapped.contourDistancesMm.map((row) => row.side), ["left", "right"]);
  assert.ok(Math.abs(swapped.bidirectionalDistanceMm!.symmetricMean - 40) <= 1e-6);
  const missing = evaluatePairedBodyProtocol(record, head, { ...human, contoursMm: human.contoursMm.slice(1) });
  assert.equal(missing.verified, false);
  assert.equal(missing.bidirectionalDistanceMm, null);
  const sheared = [...base.frame.rootTransform];
  sheared[4] = 1;
  const bad = evaluatePairedBodyProtocol({ ...record, frame: { ...base.frame, rootTransform: sheared } }, head, {
    ...human, landmarksMm: { leftAcromion: [0, 0, -1], rightAcromion: [0, 0, 1], umbilicus: [0, 0, 0] },
  });
  assert.equal(bad.verified, false);
  assert.ok(bad.rejections.some((r) => r.code === "nonRigidFrame"));
  assert.ok(bad.rejections.some((r) => r.code === "missingLandmarks"));
  const mislabeled = evaluatePairedBodyProtocol({
    ...record, frame: { ...record.frame, unit: "mm", unitToMmScale: 1 },
  }, head, human);
  assert.ok(mislabeled.rejections.some((r) => r.code === "unitConversionMismatch"));
  const repeated = evaluatePairedBodyProtocol({
    ...record, scaleChecks: [record.scaleChecks[0]!, record.scaleChecks[0]!],
  }, head, human);
  assert.ok(repeated.rejections.some((r) => r.field === "scaleChecks"));
});

test("paired body-control protocol rejects mismatched shoulder definitions, clamped targets, inactive pins, duplicate tapes, unit/handedness mismatches and mixed presets", (): void => {
  const head = createHumanParameterExample().head;
  const base = syntheticReference();

  // 1. Mismatched shoulder definition (biacromial vs bideltoid or acrossShoulder).
  const badShoulder = evaluatePairedBodyProtocol(
    syntheticReference({
      constraints: [
        ...base.constraints.filter((c) => c.name !== "biacromialBreadth"),
        {
          name: "biacromialBreadth",
          siteDefinition: "bideltoid",
          side: "midline",
          active: true,
          target: 49.0,
          readbackTarget: 49.0,
          achieved: 49.0,
          min: 35,
          max: 60,
          unit: "cm",
        },
      ],
    }),
    head,
  );
  assert.ok(badShoulder.rejections.some((r) => r.code === "mismatchedShoulderDefinition"));
  assert.equal(badShoulder.syntheticControlPassed, false);

  // 2. Silently clamped target (`readbackTarget !== target`).
  const clamped = evaluatePairedBodyProtocol(
    syntheticReference({
      constraints: base.constraints.map((c) =>
        c.name === "waist" ? { ...c, target: 135.0, readbackTarget: 130.0 } : c,
      ),
    }),
    head,
  );
  assert.ok(clamped.rejections.some((r) => r.code === "clampedTarget"));

  // 3. Disabled / inactive pin.
  const inactive = evaluatePairedBodyProtocol(
    syntheticReference({
      constraints: base.constraints.map((c) =>
        c.name === "hip" ? { ...c, active: false } : c,
      ),
    }),
    head,
  );
  assert.ok(inactive.rejections.some((r) => r.code === "inactivePin"));

  // 4. Duplicate tape entering twice (`waist` and `waistCircumference`).
  const dup = evaluatePairedBodyProtocol(
    syntheticReference({
      constraints: [
        ...base.constraints,
        {
          name: "waistCircumference",
          siteDefinition: "naturalWaist",
          side: "midline",
          active: true,
          target: 840,
          readbackTarget: 840,
          achieved: 840,
          min: 600,
          max: 1300,
          unit: "mm",
        },
      ],
    }),
    head,
  );
  assert.ok(dup.rejections.some((r) => r.code === "duplicateTape"));

  // 5. Unit conversion and handedness mismatches.
  const badFrame = evaluatePairedBodyProtocol(
    syntheticReference({
      frame: {
        ...base.frame,
        unitToMmScale: 1,
        handedness: "leftHanded",
      },
    }),
    head,
  );
  assert.ok(badFrame.rejections.some((r) => r.code === "unitConversionMismatch"));
  assert.ok(badFrame.rejections.some((r) => r.code === "handednessMismatch"));

  // 6. Preset remeasurement cannot be mixed into a target-driven comparison.
  const mixedPreset = evaluatePairedBodyProtocol(
    syntheticReference({
      provenance: {
        ...base.provenance,
        comparisonKind: "presetRemeasured",
      },
    }),
    head,
    undefined,
    { expectedComparisonKind: "targetDriven" },
  );
  assert.ok(mixedPreset.rejections.some((r) => r.code === "presetMixedWithTargetDriven"));
});
