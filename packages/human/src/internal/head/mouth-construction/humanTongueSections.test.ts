import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanTongueRest } from "@automovie/interface";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanTongueSection } from "./IHumanTongueSection";
import { humanTongueSections } from "./humanTongueSections";

/**
 * @evidence contracts/development/testing.md#behavioral-verification Move the incisal landmark independently of the dorsum. Measure the height change of the actual ventral profile across every consecutive held section.
 * @evidence contracts/development/testing.md#independent-expectations The CC0 tongue01 envelope rises at most 3.601 floor-to-tip heights per length between the first and last held sections. A secant cannot exceed the steepest rising segment. See docs/sources/makehuman-oral-proxies.md.
 */
test("the free blade leaves the floor without a vertical step", (): void => {
  const tongue: IAutoMovieHumanTongueRest = createHumanSkinTubeFace().mouth.tongue;
  const held: Set<number> = new Set(HUMAN_MOUTH_PRIOR_TONGUE.shares);
  for (const lift of [6, 10]) {
    const fitted: IAutoMovieHumanTongueRest = { ...tongue, tipTop: tongue.floor + lift };
    const sections: IHumanTongueSection[] = humanTongueSections(fitted).filter(
      (s: IHumanTongueSection): boolean => held.has(s.share),
    );
    const limit: number = 3.601 * lift;
    let bottom: number = sections[0]!.centre - sections[0]!.down;
    for (let i: number = 1; i < sections.length; ++i) {
      const section: IHumanTongueSection = sections[i]!;
      const next: number = section.centre - section.down;
      const distance: number = section.share - sections[i - 1]!.share;
      const rise: number = next - bottom;
      assert.ok(rise <= limit * distance, `rise ${rise} mm at ${section.share} with lift ${lift} mm`);
      bottom = next;
    }
  }
});

/**
 * @evidence contracts/development/testing.md#behavioral-verification Vary the first molar and incisor heights independently. Check each interior plane, including both closing arcs, on the resulting profile.
 * @evidence contracts/development/testing.md#independent-expectations A closed section has positive depths on both sides of its widest point. The underside may rest on the mouth floor but cannot pass through it.
 */
test("a raised blade keeps its underside below the widest point", (): void => {
  const tongue: IAutoMovieHumanTongueRest = {
    back: 0,
    tip: 50,
    floor: 0,
    tipTop: 16,
    dorsum: 20,
    molars: 32.5,
    margin: [[4, 17], [47, 8]],
  };
  for (const molars of [tongue.molars, 20])
    for (const tipTop of [tongue.tipTop, 10, 4, tongue.floor]) {
      const sections: IHumanTongueSection[] = humanTongueSections({ ...tongue, molars, tipTop });
      for (const section of sections.slice(1, -1)) {
        const { centre, down, up, share }: IHumanTongueSection = section;
        assert.ok(up > 0 && down > 0 && centre - down >= tongue.floor,
          `section ${share}, molar ${molars}, tip ${tipTop}: up ${up}, down ${down} mm`);
      }
    }
});

/**
 * @evidence contracts/development/testing.md#behavioral-verification Move the tip through the mouth floor and move the first molar onto the tip.
 * @evidence contracts/development/testing.md#independent-expectations A blade cannot have a negative floor clearance or close over a zero interval.
 */
test("the incisor must leave room for a free blade", (): void => {
  const tongue: IAutoMovieHumanTongueRest = createHumanSkinTubeFace().mouth.tongue;
  assert.throws(
    (): IHumanTongueSection[] => humanTongueSections({ ...tongue, tipTop: tongue.floor - 1 }),
    /floor/u,
  );
  assert.throws(
    (): IHumanTongueSection[] => humanTongueSections({ ...tongue, molars: tongue.tip }),
    /molar/u,
  );
});

test("bounds every held tongue section half width by its lingual support minus clearance within 1e-9 m", (): void => {
  const tongue: IAutoMovieHumanTongueRest = createHumanSkinTubeFace().mouth.tongue;
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const held: Set<number> = new Set(HUMAN_MOUTH_PRIOR_TONGUE.shares);
  const length: number = tongue.tip - tongue.back;
  const { margin } = tongue;
  const clearance: number = HUMAN_MOUTH_PRIOR_TONGUE.clearance;
  for (const s of sections) {
    if (!held.has(s.share)) continue;
    const x: number = tongue.back + s.share * length;
    if (x < margin[0]![0] || x > margin.at(-1)![0]) continue;
    let k: number = 0;
    while (k + 2 < margin.length && margin[k + 1]![0] < x) ++k;
    const [x0, z0]: [number, number] = margin[k]!;
    const [x1, z1]: [number, number] = margin[k + 1]!;
    const bound: number = z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
    // Tolerance is 1e-9 m = 1e-6 mm.
    assert.ok(
      s.half <= bound - clearance + 1e-6,
      `share ${s.share} (x=${x.toFixed(2)}): half ${s.half} exceeds bound - clearance ${(bound - clearance)} mm`,
    );
  }
});

test("keeps a non-increasing anterior width scale when a mid-blade lingual bound clamps the tongue", (): void => {
  // Narrow the lingual bound sharply at the premolar region (x = 30..36 mm) while
  // leaving the anterior region (x = 40..49 mm) wider; clamping must not leave
  // an anterior section wider in law-ratio than the clamped section behind it.
  const tongue: IAutoMovieHumanTongueRest = {
    back: 0,
    tip: 50,
    floor: 0,
    tipTop: 10,
    dorsum: 20,
    molars: 25,
    margin: [
      [5, 22],
      [25, 19],
      [33, 12.5],
      [40, 14.5],
      [48, 12],
    ],
  };
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const byShare: Map<number, IHumanTongueSection> = new Map(
    sections.map((s): [number, IHumanTongueSection] => [s.share, s]),
  );
  let prevRatio: number = Infinity;
  for (let i: number = 0; i < HUMAN_MOUTH_PRIOR_TONGUE.shares.length; ++i) {
    const share: number = HUMAN_MOUTH_PRIOR_TONGUE.shares[i]!;
    const lawWidth: number = HUMAN_MOUTH_PRIOR_TONGUE.width[i]!;
    const section: IHumanTongueSection = byShare.get(share)!;
    const ratio: number = section.half / lawWidth;
    assert.ok(
      ratio <= prevRatio + 1e-9,
      `share ${share} law-ratio ${ratio.toFixed(4)} exceeded posterior ratio ${prevRatio.toFixed(4)}`,
    );
    prevRatio = ratio;
  }
});

test("keeps a rounded Ada.dna dorsal dome with aspect ratio below 2 across the mid-dorsum", (): void => {
  const tongue: IAutoMovieHumanTongueRest = createHumanSkinTubeFace().mouth.tongue;
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  for (const s of sections) {
    if (s.share < 0.29 || s.share > 0.65) continue;
    assert.ok(
      s.half / s.up < 2.0,
      `share ${s.share} flattened dorsum aspect ${(s.half / s.up).toFixed(2)} >= 2.0 (half=${s.half.toFixed(2)}, up=${s.up.toFixed(2)})`,
    );
    assert.ok(
      s.shoulderUp >= 0.28 && s.shoulderUp <= 0.42,
      `share ${s.share} dorsal shoulder ${s.shoulderUp} outside [0.28, 0.42]`,
    );
  }
  for (const s of sections) {
    if (s.share < 0.71 || s.share > 0.98) continue;
    assert.ok(
      s.shoulderUp >= 0.4,
      `share ${s.share} anterior blade shoulder ${s.shoulderUp} < 0.40 (pinched gable)`,
    );
  }
});
