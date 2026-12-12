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
