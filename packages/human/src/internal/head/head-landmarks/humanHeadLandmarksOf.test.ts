import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanEye,
  IAutoMovieHumanHeadEyeOpening,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanHeadLandmarks,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanHeadMathCrownShare } from "../head-math/humanHeadMathCrownShare";
import { humanHeadLandmarksOf } from "./humanHeadLandmarksOf";

const STATURE: number = 1700;
const TRAGION: number = 1575;
const PUPIL: number = 1590;

// Allow subtraction of translated coordinates at metre-scale stature in mm.
const TOLERANCE: number = 1e-9;

type Point = [number, number];

interface IFixture {
  /** Measures that replace the fixture's own, mm at scale one. */
  head?: Partial<IAutoMovieHumanHeadIdentity>;
  sex?: AutoMovieHumanSex;

  /** Tragion height, mm at scale one. */
  tragion?: number;

  /** Size of the whole person. */
  scale?: number;
}

function place(input: IFixture): IAutoMovieHumanHeadLayout {
  const k: number = input.scale ?? 1;
  const ear: IAutoMovieHumanHeadIdentity["earPair"]["left"] =
    { length: 60 * k, breadth: 30 * k, protrusion: 14 * k };
  const eye: IAutoMovieHumanEye =
    { palpebralFissureLength: 29 * k, palpebralFissureHeight: 10 * k };
  const lengths: Partial<IAutoMovieHumanHeadIdentity> = Object.fromEntries(
    Object.entries({
      length: 190, height: 225, circumference: 550,
      faceHeight: 120, faceWidth: 140, minimumFrontalWidth: 105,
      mandibularWidth: 100, mouthOpening: 45, mandibularLaterotrusion: 8,
      ...input.head,
    }).map(([key, value]): [string, number] => [key, Number(value) * k]),
  );
  function globe(side: 1 | -1): IAutoMovieHumanSkeletonLaw.IEye {
    const centre: AutoMovieVector3Tuple = [65 * k, PUPIL * k, side * 30 * k];
    return { centre, front: [77 * k, centre[1], centre[2]] };
  }
  return humanHeadLandmarksOf(
    { sex: input.sex ?? "female", stature: STATURE * k },
    {
      ...lengths,
      cephalicIndex: 78,
      earPair: { left: ear, right: ear },
      face: {
        eyePair: { left: eye, right: eye },
        intercanthalWidth: 32 * k,
        nose: { height: 50 * k, width: 34 * k, protrusion: 20 * k },
        mouth: { width: 46 * k, upperVermilionHeight: 7 * k, lowerVermilionHeight: 9 * k },
      },
    } as IAutoMovieHumanHeadIdentity,
    {
      tragion: [0, (input.tragion ?? TRAGION) * k, 0],
      eyes: { left: globe(1), right: globe(-1) },
    },
  );
}

function chord(a: Readonly<Point>, b: Readonly<Point>): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(nclose(actual, expected, TOLERANCE), `${label}: ${actual} vs ${expected}`);
}

/** The midline's forward place at a height: the ellipse of the vault with the spline of the landmarks. */
function profileAt(plan: IAutoMovieHumanHeadLayout, y: number): number {
  const glabella: number = plan.landmarks.glabella[1];
  return plan.centre + plan.length / 2 * humanHeadMathCrownShare(y, glabella, plan.vertex - glabella)
    + AutoMovieGeometryNaturalSpline.evaluate(plan.profile, y);
}

describe("humanHeadLandmarksOf", () => {
  test("keeps the measured nasion to tragion distance across height changes", () => {
    for (const scale of [0.75, 1.2])
      for (const tragion of [1575, 1582]) {
        const { landmarks: m }: IAutoMovieHumanHeadLayout = place({
          head: { bitragionBreadth: 132, tragionNasionDepth: 125 }, tragion, scale,
        });
        assert.deepEqual(m.tragion, [0, tragion * scale]);
        // The ear site lies half the measured 132 mm breadth off the midline.
        near(Math.hypot(chord(m.nasion, m.tragion), 66 * scale), 125 * scale, "t-n");
      }
  });

  test("refuses nonphysical tragion constraints without clamping the forward depth", () => {
    for (const breadth of [0, -100, 160])
      assert.throws(
        () => place({ head: { bitragionBreadth: breadth, tragionNasionDepth: 75 } }),
        /tragion/i,
      );
    // The depth reaches 80 mm in the midplane, so no farther below the nasion.
    const head: Partial<IAutoMovieHumanHeadIdentity> = { bitragionBreadth: 120, tragionNasionDepth: 100 };
    const nasion: number = place({ head }).landmarks.nasion[1];
    near(place({ head, tragion: nasion }).landmarks.nasion[0], 80, "depth");
    assert.throws(() => place({ head, tragion: nasion - 81 }), /tragion/i);
  });

  test("closes facial and nasal chords with independent measured offsets", () => {
    for (const scale of [0.75, 1.6]) {
      const { landmarks: m }: IAutoMovieHumanHeadLayout = place({
        head: {
          glabellaAheadOfNasion: 5,
          glabellaAboveNasion: 19,
          subnasaleAheadOfGlabella: -3,
          pogonionAheadOfGlabella: -10,
          pogonionAboveMenton: 18,
          nasalBridgeLength: 47,
        },
        scale,
      });
      near(m.glabella[0] - m.nasion[0], 5 * scale, "g ahead of n");
      near(m.glabella[1] - m.nasion[1], 19 * scale, "g above n");
      near(m.subnasale[0] - m.glabella[0], -3 * scale, "sn ahead of g");
      near(m.pogonion[0] - m.glabella[0], -10 * scale, "pg ahead of g");
      near(m.pogonion[1] - m.menton[1], 18 * scale, "pg above me");
      near(m.menton[1], (STATURE - 225) * scale, "me");
      near(chord(m.nasion, m.gnathion), 120 * scale, "n-gn");
      near(chord(m.nasion, m.subnasale), 50 * scale, "n-sn");
      near(chord(m.nasion, m.pronasale), 47 * scale, "n-prn");
      near(chord(m.subnasale, m.pronasale), 20 * scale, "sn-prn");
      assert.ok(m.pronasale[0] > m.subnasale[0]);
    }
  });

  test("preserves signed lip distances and vermilion chords on a tilted profile", () => {
    const plan: IAutoMovieHumanHeadLayout = place({
      head: { upperLipProtrusion: -2, lowerLipProtrusion: 4 }, scale: 1.3,
    });
    const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
    near(ahead(m, m.labraleSuperius), -2.6, "ls");
    near(ahead(m, m.labraleInferius), 5.2, "li");
    near(chord(m.labraleSuperius, m.stomion), 9.1, "ls-sto");
    near(chord(m.labraleInferius, m.stomion), 11.7, "li-sto");
    for (const [x, y] of [
      m.menton, m.gnathion, m.pogonion, m.labraleInferius, m.stomion,
      m.labraleSuperius, m.subnasale, m.nasion, m.glabella,
    ])
      near(profileAt(plan, y), x, "profile");
  });

  test("keeps an unmeasured lip contact on the chord through the supplied borders", () => {
    const { landmarks: m }: IAutoMovieHumanHeadLayout =
      place({ head: { upperLipProtrusion: 3, lowerLipProtrusion: 4 } });
    near(chord(m.labraleSuperius, m.labraleInferius), 16, "ls-li");
  });

  test("locates stomion behind the line of the nose, retaining the chin chord", () => {
    // N is directly above Sn. Sto sits 5 mm behind and 20 mm below Sn.
    const { landmarks: m }: IAutoMovieHumanHeadLayout = place({
      head: {
        glabellaAheadOfNasion: 4,
        subnasaleAheadOfGlabella: -4,
        pogonionAheadOfGlabella: -4,
        upperFacialHeight: Math.hypot(70, 5),
        upperLipHeight: Math.hypot(20, 5),
        upperLipProtrusion: 1,
        lowerLipProtrusion: -1,
      },
      scale: 1.2,
    });
    near(m.stomion[0] - m.subnasale[0], -6, "sto ahead of sn");
    near(m.subnasale[1] - m.stomion[1], 24, "sto below sn");
    near(m.labraleSuperius[0] - m.subnasale[0], 1.2, "ls ahead of sn");
    near(m.labraleInferius[0] - m.subnasale[0], -1.2, "li ahead of sn");
    near(chord(m.nasion, m.gnathion), 144, "n-gn");
    near(chord(m.labraleSuperius, m.stomion), 8.4, "ls-sto");
    near(chord(m.labraleInferius, m.stomion), 10.8, "li-sto");
    assert.throws(
      () => place({ head: { upperFacialHeight: 75, upperLipHeight: 20 } }),
      /stomion/,
    );
  });

  test("rejects contradictory bridge and lip constraints before making a spline", () => {
    assert.throws(() => place({ head: { nasalBridgeLength: 25 } }), /bridge/);
    // Between offsets of 8 and -10 the borders lie farther apart than 7 plus 9 mm.
    assert.throws(
      () => place({ head: { upperLipProtrusion: 8, lowerLipProtrusion: -10 } }),
      /vermilion/,
    );
    assert.throws(
      () => place({ head: { upperLipProtrusion: -10, lowerLipProtrusion: 8 } }),
      /vermilion/,
    );
  });

  test("leaves the open offsets to the survey's mean head of the person's sex", () => {
    for (const { sex, length, glabella, subnasale, pogonion, stomion, brow, zygion, gonion } of SURVEY) {
      const { landmarks: m }: IAutoMovieHumanHeadLayout = place({ sex });
      near(m.glabella[0] - m.nasion[0], glabella * 190 / length, "g ahead of n");
      near(m.subnasale[0] - m.glabella[0], subnasale * 190 / length, "sn ahead of g");
      near(m.pogonion[0] - m.glabella[0], pogonion * 190 / length, "pg ahead of g");
      near((m.subnasale[1] - m.stomion[1]) / (m.subnasale[1] - m.menton[1]), stomion, "sto");
      near((m.glabella[1] - m.nasion[1]) / (m.nasion[1] - m.menton[1]), brow, "g above n");
      near(m.zygion[0] / m.nasion[0], zygion[0], "zy ahead of t");
      near((m.tragion[1] - m.zygion[1]) / (m.tragion[1] - m.menton[1]), zygion[1], "zy below t");
      near(m.gonion[0] / m.menton[0], gonion[0], "go ahead of t");
      near((m.tragion[1] - m.gonion[1]) / (m.tragion[1] - m.menton[1]), gonion[1], "go below t");
      assert.ok(m.frontal[1] > m.glabella[1] && m.frontal[0] < m.glabella[0]);
    }
  });

  test("opens each lid about its own pupil by the two margin distances", () => {
    const plan: IAutoMovieHumanHeadLayout = place({ scale: 1.2 });
    for (const lid of [plan.left, plan.right] satisfies IAutoMovieHumanHeadEyeOpening[]) {
      near(lid.inner, 19.2, "inner corner");
      near(lid.outer - lid.inner, 34.8, "fissure length");
      near(lid.upper - lid.lower, 12, "fissure height");
      near(lid.pupilHeight, PUPIL * 1.2, "pupil");
      near((lid.pupilHeight - lid.lower) / (lid.upper - lid.pupilHeight), 5.2 / 3.5, "margins");
    }
  });

  /** Signed distance ahead of the line from pogonion to subnasale. */
  function ahead({ pogonion: a, subnasale: b }: IAutoMovieHumanHeadLandmarks, p: Readonly<Point>): number {
    return ((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / chord(a, b);
  }

  /** Offsets and shares worked from the report's mean heads, mm. */
  const SURVEY = [
    {
      sex: "female", length: 187.22,
      glabella: 191 - 189, subnasale: 195.7 - 191, pogonion: 187.6 - 191,
      stomion: (175.1 - 152.8) / (217.6 - 152.8),
      brow: (105.3 - 88.3) / (217.6 - 105.3),
      zygion: [(128.5 - 97.4) / (189 - 97.4), (126.3 - 123.5) / (217.6 - 123.5)],
      gonion: [(106.4 - 97.4) / (173.3 - 97.4), (181.9 - 123.5) / (217.6 - 123.5)],
    },
    {
      sex: "male", length: 197.11,
      glabella: 199.7 - 197, subnasale: 203.5 - 199.7, pogonion: 194.2 - 199.7,
      stomion: (186.3 - 161.9) / (232 - 161.9),
      brow: (112 - 96.2) / (232 - 112),
      zygion: [(132.6 - 98.9) / (197 - 98.9), (131.2 - 131) / (232 - 131)],
      gonion: [(117.6 - 98.9) / (182.4 - 98.9), (197.9 - 131) / (232 - 131)],
    },
  ] as const;
});
