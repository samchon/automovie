import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanSex,
  IAutoMovieHumanEye,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import type { IHumanHeadLandmarks } from "../IHumanHeadLandmarks";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { humanHeadLandmarksOf } from "./humanHeadLandmarksOf";

const STATURE: number = 1700;
const TRAGION: number = 1575;

// Allow subtraction of translated coordinates at metre-scale stature in mm.
const TOLERANCE: number = 1e-9;

type Point = [number, number];
type Mark = Exclude<keyof (typeof HUMAN_HEADBOARD_MEANS)[0], "infraorbitaleAhead">;

interface IFixture {
  /** Measures that replace the fixture's own, mm at scale one. */
  head?: Partial<IAutoMovieHumanHeadIdentity>;
  sex?: AutoMovieHumanSex;

  /** Tragion height, mm at scale one. */
  tragion?: number;

  /** Size of the whole person. */
  scale?: number;
}

function place(input: IFixture): IHumanHeadLandmarks {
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
    },
  );
}

function chord(a: Readonly<Point>, b: Readonly<Point>): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(nclose(actual, expected, TOLERANCE), `${label}: ${actual} vs ${expected}`);
}

describe("humanHeadLandmarksOf", () => {
  test("keeps the measured nasion to tragion distance across height changes", () => {
    for (const scale of [0.75, 1.2])
      for (const tragion of [1575, 1582]) {
        const m: IHumanHeadLandmarks = place({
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
    const nasion: number = place({ head }).nasion[1];
    near(place({ head, tragion: nasion }).nasion[0], 80, "depth");
    assert.throws(() => place({ head, tragion: nasion - 81 }), /tragion/i);
  });

  test("closes facial and nasal chords with independent measured offsets", () => {
    for (const scale of [0.75, 1.6]) {
      const m: IHumanHeadLandmarks = place({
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
      near(chord(m.nasion, m.menton), 120 * scale, "n-gn");
      near(chord(m.nasion, m.subnasale), 50 * scale, "n-sn");
      near(chord(m.nasion, m.pronasale), 47 * scale, "n-prn");
      near(chord(m.subnasale, m.pronasale), 20 * scale, "sn-prn");
      assert.ok(m.pronasale[0] > m.subnasale[0]);
    }
  });

  test("places an open subnasale and chin by their measured ways from the tragion", () => {
    const ear: Partial<IAutoMovieHumanHeadIdentity> = { bitragionBreadth: 132, tragionTopOfHead: STATURE - TRAGION };
    for (const [middle, bottom] of [[122, 137], [126, 133]])
      for (const scale of [0.75, 1.2]) {
        const m: IHumanHeadLandmarks = place({ head: { ...ear, tragionSubnasaleDepth: middle!, tragionGnathionDepth: bottom! }, scale });
        near(Math.hypot(chord(m.subnasale, m.tragion), 66 * scale), middle! * scale, "t-sn");
        near(Math.hypot(chord(m.menton, m.tragion), 66 * scale), bottom! * scale, "t-gn");
        near(chord(m.nasion, m.menton), 120 * scale, "n-gn");
        near(chord(m.nasion, m.subnasale), 50 * scale, "n-sn");
      }
    // An offset that was measured stands, and the way from the tragion follows it.
    const m: IHumanHeadLandmarks = place({ head: { ...ear, subnasaleAheadOfGlabella: 2, tragionSubnasaleDepth: 126 } });
    near(m.subnasale[0] - m.glabella[0], 2, "sn ahead of g");
    assert.throws(() => place({ head: { ...ear, tragionSubnasaleDepth: 190 } }), /tragion/i);
  });

  test("preserves signed lip distances and vermilion chords on a tilted profile", () => {
    const m: IHumanHeadLandmarks = place({
      head: { upperLipProtrusion: -2, lowerLipProtrusion: 4 }, scale: 1.3,
    });
    near(ahead(m, m.labraleSuperius), -2.6, "ls");
    near(ahead(m, m.labraleInferius), 5.2, "li");
    near(chord(m.labraleSuperius, m.stomion), 9.1, "ls-sto");
    near(chord(m.labraleInferius, m.stomion), 11.7, "li-sto");
  });

  test("keeps an unmeasured lip contact on the chord through the supplied borders", () => {
    const m: IHumanHeadLandmarks =
      place({ head: { upperLipProtrusion: 3, lowerLipProtrusion: 4 } });
    near(chord(m.labraleSuperius, m.labraleInferius), 16, "ls-li");
  });

  test("locates stomion behind the line of the nose, retaining the chin chord", () => {
    // N is directly above Sn. Sto sits 5 mm behind and 20 mm below Sn.
    const m: IHumanHeadLandmarks = place({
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
    near(chord(m.nasion, m.menton), 144, "n-gn");
    near(chord(m.labraleSuperius, m.stomion), 8.4, "ls-sto");
    near(chord(m.labraleInferius, m.stomion), 10.8, "li-sto");
    assert.throws(
      () => place({ head: { upperFacialHeight: 75, upperLipHeight: 20 } }),
      /stomion/,
    );
  });

  test("rejects contradictory bridge and lip constraints before placing a landmark", () => {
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
    for (const { sex, length, glabella, subnasale, pogonion, stomion, brow, root, zygion, gonion } of SURVEY) {
      const m: IHumanHeadLandmarks = place({ sex });
      near(m.glabella[0] - m.sellion[0], glabella * 190 / length, "g ahead of se");
      near(m.subnasale[0] - m.glabella[0], subnasale * 190 / length, "sn ahead of g");
      near(m.pogonion[0] - m.glabella[0], pogonion * 190 / length, "pg ahead of g");
      near((m.subnasale[1] - m.stomion[1]) / (m.subnasale[1] - m.menton[1]), stomion, "sto");
      near((m.glabella[1] - m.subnasale[1]) / (m.sellion[1] - m.subnasale[1]), brow, "g above sn");
      near((m.sellion[1] - m.subnasale[1]) / (m.nasion[1] - m.subnasale[1]), root, "se above sn");
      near(m.zygion[0] / m.sellion[0], zygion[0], "zy ahead of t");
      near((m.tragion[1] - m.zygion[1]) / (m.tragion[1] - m.menton[1]), zygion[1], "zy below t");
      near(m.gonion[0] / m.menton[0], gonion[0], "go ahead of t");
      near((m.tragion[1] - m.gonion[1]) / (m.tragion[1] - m.menton[1]), gonion[1], "go below t");
    }
  });

  /** Signed distance ahead of the line from pogonion to subnasale. */
  function ahead({ pogonion: a, subnasale: b }: IHumanHeadLandmarks, p: Readonly<Point>): number {
    return ((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / chord(a, b);
  }

  /** Offsets and shares worked from the report's mean heads, mm. */
  const SURVEY = HUMAN_HEADBOARD_MEANS.map((head, i) => {
    const sex = i === 0 ? "female" : "male";
    /** Share of the way from `a` to `b` at which `p` stands. */
    const share = (p: Mark, a: Mark, b: Mark, axis: 0 | 1): number =>
      (head[p][axis] - head[a][axis]) / (head[b][axis] - head[a][axis]);
    return {
      sex, length: HUMAN_MEASURE_TABLE[sex].headLength[0]!,
      glabella: head.glabella[0] - head.sellion[0],
      subnasale: head.subnasale[0] - head.glabella[0],
      pogonion: head.promenton[0] - head.glabella[0],
      stomion: share("stomion", "subnasale", "menton", 1),
      brow: share("glabella", "subnasale", "sellion", 1),
      // The nasion stands over the subnasale by the nose's height of the survey that names it: 54.7 and 56.6 mm (Weinberg 2016).
      root: (head.subnasale[1] - head.sellion[1]) /
        Math.sqrt([54.7, 56.6][i]! * [54.7, 56.6][i]! - (head.subnasale[0] - head.sellion[0]) * (head.subnasale[0] - head.sellion[0])),
      zygion: [share("zygion", "tragion", "sellion", 0), share("zygion", "tragion", "menton", 1)],
      gonion: [share("gonion", "tragion", "menton", 0), share("gonion", "tragion", "menton", 1)],
    } as const;
  });
});
