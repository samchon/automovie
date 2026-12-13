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
});
