import assert from "node:assert/strict";
import {
  AutoMovieEngineLoftViewRead,
  AutoMovieEngineLoftViewSource,
} from "@automovie/engine";
import type {
  IAutoMovieHumanToothPlacement,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { humanToothCrown } from "./humanToothCrown";
import { humanToothCrownSections } from "./humanToothCrownSections";

/** An upright crown of the kind, 10 mm wide, at the origin. */
function tooth(kind: IAutoMovieHumanToothPlacement["crown"]["kind"]): IAutoMovieHumanToothPlacement {
  return {
    name: `lower.right.${kind}`,
    crown: { name: kind, width: 10, height: 10, depth: 7, neck: 6, kind },
    jaw: "lower",
    neck: [0, 0, 0],
    axis: [0, 1, 0],
    along: [0, 0, 1],
    out: [1, 0, 0],
  };
}

describe("humanToothCrown", (): void => {
  // The mesiodistal width is the crown's widest, where it meets its
  // neighbours, so the loft between the held sections never passes it.
  for (const kind of ["incisor", "canine", "premolar", "molar"] as const)
    test(`keeps the whole interpolated ${kind} within half its width mesiodistally`, (): void => {
      const placed: IAutoMovieHumanToothPlacement = tooth(kind);
      const part: IAutoMovieViewPart = humanToothCrown(placed, humanToothCrownSections(placed), 1);
      const prepared: IAutoMovieLoftViewSource.IResult | null = AutoMovieEngineLoftViewSource.create(part);
      assert.ok(prepared?.source);
      const height: number = part.stations.at(-1)!;
      const n: number = 64 * (part.stations.length - 1);
      let widest: number = 0;
      for (let j: number = 1; j < n; ++j) {
        const sample: IAutoMovieResult<IAutoMovieLoftViewRead.IValues> =
          AutoMovieEngineLoftViewRead.values(prepared.source, (j * height) / n);
        assert.ok(sample.success);
        widest = Math.max(widest, sample.value.extents[0]!, sample.value.extents[2]!);
      }
      assert.ok(widest <= placed.crown.width / 2 + 1e-10, `widest half ${widest} mm`);
    });

  test("pins the visible-top shares and Stappert proximal contact shares", (): void => {
    assert.equal(HUMAN_MOUTH_PRIOR_CROWN.incisor.visible, 0.473);
    assert.equal(HUMAN_MOUTH_PRIOR_CROWN.canine.visible, 0.451);
    assert.equal(HUMAN_MOUTH_PRIOR_CROWN.premolar.visible, 0.433);
    assert.equal(HUMAN_MOUTH_PRIOR_CROWN.molar.visible, 0.391);
    // Stappert et al. 2010 Table 2 contact area middles (sides averaged):
    // CI 0.614, LI 0.570 -> incisor mean 0.592 (pinned 0.59); canine 0.533 (0.53); premolar 0.457 (0.46).
    const stappert = { ci: 0.614, li: 0.57, canine: 0.533, premolar: 0.457 };
    assert.ok(Math.abs(HUMAN_MOUTH_PRIOR_CROWN.incisor.contact - (stappert.ci + stappert.li) / 2) < 0.005);
    assert.ok(Math.abs(HUMAN_MOUTH_PRIOR_CROWN.canine.contact - stappert.canine) < 0.005);
    assert.ok(Math.abs(HUMAN_MOUTH_PRIOR_CROWN.premolar.contact - stappert.premolar) < 0.005);
    assert.equal(HUMAN_MOUTH_PRIOR_CROWN.molar.contact, HUMAN_MOUTH_PRIOR_CROWN.premolar.contact);
  });
});
