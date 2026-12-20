import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanHeadLandmarks,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanHeadCanonicalOf } from "../head-canonical/humanHeadCanonicalOf";
import { humanHeadMassPartHalfWidth } from "../head-mass-part/humanHeadMassPartHalfWidth";
import { humanHeadMassPartOf } from "../head-mass-part/humanHeadMassPartOf";
import { humanHeadMassPartSideAt } from "../head-mass-part/humanHeadMassPartSideAt";
import { humanHeadMedianProfileProfileAt } from "../head-median-profile/humanHeadMedianProfileProfileAt";
import { humanHeadLandmarksAtTragion } from "./humanHeadLandmarksAtTragion";
import { humanHeadLandmarksCompile } from "./humanHeadLandmarksCompile";
import { humanHeadLandmarksLayout } from "./humanHeadLandmarksLayout";

describe("Measured sagittal landmarks", () => {
  function layout(
    changes: Partial<IAutoMovieHumanHeadIdentity>,
    scale: number = 1,
  ): IAutoMovieHumanHeadLayout {
    const eye: IAutoMovieHumanHeadIdentity["face"]["eyePair"]["left"] = { palpebralFissureLength: 29, palpebralFissureHeight: 10 };
    const ear: IAutoMovieHumanHeadIdentity["earPair"]["left"] = { length: 60, breadth: 30, protrusion: 14 };
    const head: IAutoMovieHumanHeadIdentity = {
      length: 190, height: 225, cephalicIndex: 78, circumference: 550,
      faceHeight: 120, faceWidth: 140, minimumFrontalWidth: 105,
      mandibularWidth: 100, mouthOpening: 45, mandibularLaterotrusion: 8,
      earPair: { left: ear, right: ear },
      face: {
        eyePair: { left: eye, right: eye },
        intercanthalWidth: 32,
        nose: { height: 50, width: 34, protrusion: 20 },
        mouth: { width: 46, upperVermilionHeight: 7, lowerVermilionHeight: 9 },
      },
      ...changes,
    };
    return humanHeadLandmarksLayout(
      humanHeadLandmarksCompile(),
      { head, height: 1700, sex: 0, fat: 0 },
      { x: 0, level: 1400 * scale, radius: 50 * scale, back: -50 * scale,
        backLevel: 1400 * scale, backSlope: 0 },
      scale,
    );
  }

  // Allow subtraction of translated coordinates at metre-scale stature in mm.
  const tolerance: number = 1e-9;
  function chord(a: [number, number], b: [number, number]): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }

  test("keeps the bilateral ear sites on the original section across height changes", () => {
    for (const scale of [0.75, 1.2]) {
      const base: IAutoMovieHumanHeadLayout = layout({
        bitragionBreadth: 132,
        tragionNasionDepth: 125,
        tragionTopOfHead: 125,
      }, scale);
      assert.ok(nclose(base.vertex - base.landmarks.tragion[1], 125 * scale, tolerance));
      for (const plan of [base, humanHeadLandmarksAtTragion(base, base.vertex - 118 * scale)]) {
        const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
        const [x, y]: [number, number] = m.tragion;
        const part: IAutoMovieViewPart = humanHeadMassPartOf(plan);
        const left: number = humanHeadMassPartSideAt(part, y, x, 1)[2];
        const right: number = humanHeadMassPartSideAt(part, y, x, -1)[2];
        assert.ok(nclose(left - right, 132 * scale, tolerance));
        assert.ok(nclose(left + right, 0, tolerance));
        assert.ok(nclose(Math.hypot(chord(m.nasion, m.tragion), left), 125 * scale, tolerance));
        assert.ok(nclose(humanHeadMassPartHalfWidth(plan, y), left, tolerance));
        // At a 0.1 nm station displacement, permit 1 nm of lateral motion.
        for (const sign of [-1, 1])
          assert.ok(nclose(humanHeadMassPartHalfWidth(plan, y + sign * 1e-7), left, 1e-6));
        for (const [site, half] of [[m.zygion, plan.faceWidth], [m.gonion, plan.mandibularWidth]] as const)
          assert.ok(nclose(humanHeadMassPartSideAt(part, site[1], site[0], 1)[2], half, tolerance));
      }
    }
  });

  test("closes the brow tape above measured bilateral ear sites", () => {
    const plan: IAutoMovieHumanHeadLayout = layout({
      glabellaAboveNasion: 26,
      glabellaAheadOfNasion: 5,
      bitragionBreadth: 144,
      tragionNasionDepth: 125,
      tragionTopOfHead: 129,
      faceWidth: 131,
    });
    const ear: IAutoMovieHumanHeadIdentity["earPair"]["left"] = {
      length: 60, breadth: 30, protrusion: 14,
    };
    const result = humanHeadCanonicalOf(plan, undefined, { left: ear, right: ear });
    assert.ok(result.success);
    const { tape } = result.value;
    // Public tape allowance in calibration millimetres.
    assert.ok(nclose(tape.path.lengthMm, plan.tape, 1e-8));
    const [x, y] = plan.landmarks.tragion;
    const left: number = humanHeadMassPartSideAt(tape.part, y, x, 1)[2];
    const right: number = humanHeadMassPartSideAt(tape.part, y, x, -1)[2];
    assert.ok(nclose(left - right, 144, tolerance));
    // The wider ear plane continues up to the equally broad vault.
    // A narrower anterior arch must not pinch the entire temporal wall.
    const zy: [number, number] = tape.plan.landmarks.zygion;
    assert.ok(nclose(humanHeadMassPartSideAt(tape.part, zy[1], zy[0], 1)[2], 65.5, tolerance));
    const width: number = tape.part.side.positive.knots.find((k) => k.station === zy[1])!.value;
    assert.ok(width >= left - tolerance, `Temporal wall narrowed to ${width} mm`);
  });

  test("refuses nonphysical tragion constraints without clamping the forward depth", () => {
    for (const breadth of [NaN, Infinity, 0, -100, 160])
      assert.throws(() => layout({ bitragionBreadth: breadth, tragionNasionDepth: 75 }), /tragion/i);
    const plan: IAutoMovieHumanHeadLayout = layout({ bitragionBreadth: 120, tragionNasionDepth: 100 });
    for (const height of [NaN, Infinity, plan.nasion - 81])
      assert.throws(() => humanHeadLandmarksAtTragion(plan, height), /tragion/i);
  });

  test("refuses competing co-level calipers and unsupported shoulder bands", () => {
    const plan: IAutoMovieHumanHeadLayout = layout({
      bitragionBreadth: 120,
      tragionNasionDepth: 115,
    });
    assert.throws(
      () => humanHeadMassPartOf(humanHeadLandmarksAtTragion(plan, plan.landmarks.zygion[1])),
      /co-level/,
    );
    assert.throws(
      () => humanHeadMassPartOf(humanHeadLandmarksAtTragion(plan, plan.nasion + 1)),
      /fixed facial section band/,
    );
  });

  test("closes facial and nasal chords with independent measured offsets", () => {
    for (const scale of [0.75, 1.6]) {
      const plan: IAutoMovieHumanHeadLayout = layout({
        glabellaAheadOfNasion: 5,
        glabellaAboveNasion: 19,
        subnasaleAheadOfGlabella: -3,
        pogonionAheadOfGlabella: -10,
        pogonionAboveMenton: 18,
        nasalBridgeLength: 47,
      }, scale);
      const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
      assert.ok(nclose(m.glabella[0] - m.nasion[0], 5 * scale, tolerance));
      assert.ok(nclose(m.glabella[1] - m.nasion[1], 19 * scale, tolerance));
      assert.ok(nclose(m.subnasale[0] - m.glabella[0], -3 * scale, tolerance));
      assert.ok(nclose(m.pogonion[0] - m.glabella[0], -10 * scale, tolerance));
      assert.ok(nclose(m.pogonion[1] - m.menton[1], 18 * scale, tolerance));
      assert.ok(nclose(chord(m.nasion, m.gnathion), 120 * scale, tolerance));
      assert.ok(nclose(chord(m.nasion, m.subnasale), 50 * scale, tolerance));
      assert.ok(nclose(chord(m.nasion, m.pronasale), 47 * scale, tolerance));
      assert.ok(nclose(chord(m.subnasale, m.pronasale), 20 * scale, tolerance));
      assert.ok(m.pronasale[0] > m.subnasale[0]);
    }
  });

  test("preserves signed lip distances and vermilion chords on a tilted profile", () => {
    const plan: IAutoMovieHumanHeadLayout = layout({
      upperLipProtrusion: -2, lowerLipProtrusion: 4,
    }, 1.3);
    const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
    const a: [number, number] = m.pogonion;
    const b: [number, number] = m.subnasale;
    function offset(p: [number, number]): number {
      return ((p[0] - a[0]) * (b[1] - a[1]) -
        (p[1] - a[1]) * (b[0] - a[0])) / chord(a, b);
    }
    assert.ok(nclose(offset(m.labraleSuperius), -2.6, tolerance));
    assert.ok(nclose(offset(m.labraleInferius), 5.2, tolerance));
    assert.ok(nclose(chord(m.labraleSuperius, m.stomion), 9.1, tolerance));
    assert.ok(nclose(chord(m.labraleInferius, m.stomion), 11.7, tolerance));
    for (const point of [m.labraleSuperius, m.stomion, m.labraleInferius])
      assert.ok(nclose(humanHeadMedianProfileProfileAt(plan, point[1]), point[0], tolerance));
  });

  test("keeps an unmeasured lip contact on the chord through the supplied borders", () => {
    const { landmarks: m } = layout({ upperLipProtrusion: 3, lowerLipProtrusion: 4 });
    assert.ok(nclose(chord(m.labraleSuperius, m.labraleInferius), 16, tolerance));
  });

  test("locates stomion on the anterior intersection, retaining the chin chord", () => {
    // N is directly above Sn. Sto sits 5 mm forward and 20 mm below Sn.
    const plan: IAutoMovieHumanHeadLayout = layout({
      glabellaAheadOfNasion: 4,
      subnasaleAheadOfGlabella: -4,
      pogonionAheadOfGlabella: -4,
      upperFacialHeight: Math.hypot(70, 5),
      upperLipHeight: Math.hypot(20, 5),
      upperLipProtrusion: 3,
      lowerLipProtrusion: 2,
    }, 1.2);
    const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
    assert.ok(nclose(m.stomion[0] - m.subnasale[0], 6, tolerance));
    assert.ok(nclose(m.subnasale[1] - m.stomion[1], 24, tolerance));
    assert.ok(nclose(m.labraleSuperius[0] - m.subnasale[0], 3.6, tolerance));
    assert.ok(nclose(m.labraleInferius[0] - m.subnasale[0], 2.4, tolerance));
    assert.ok(nclose(chord(m.nasion, m.gnathion), 144, tolerance));
    assert.ok(nclose(chord(m.labraleSuperius, m.stomion), 8.4, tolerance));
    assert.ok(nclose(chord(m.labraleInferius, m.stomion), 10.8, tolerance));
    assert.throws(() => layout({ upperFacialHeight: 75, upperLipHeight: 20 }), /stomion/);
  });

  test("rejects contradictory bridge and lip constraints before making a spline", () => {
    assert.throws(() => layout({ nasalBridgeLength: 25 }), /bridge/);
    assert.throws(() => layout({ upperLipProtrusion: 8 }), /vermilion/);
    assert.throws(() => layout({ lowerLipProtrusion: -10 }), /vermilion/);
  });
});
