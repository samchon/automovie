import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import type { IHumanBendSearchCandidate } from "../../compose/internal/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../compose/internal/IHumanBendSearchScore";
import { prepareHumanBendSide } from "./prepareHumanBendSide";

test("ranks candidate bends by the plane implied by the hint", () => {
  const ROUNDING: number = 1e-12;

  type Score = IHumanBendSearchScore;

  type Rank = (candidate: IHumanBendSearchCandidate) => Score;

  function candidate(
    elbow: IAutoMovieVector3,
  ): IHumanBendSearchCandidate {
    return {
      elbow,
      angles: { flexion: 0, abduction: 0, twist: 0 },
      forearm: { x: 0, y: 0, z: 0, w: 1 },
      overshoot: 0.25,
      floor: 0.25,
      positive: (): boolean => true,
      strain: 0.5,
    };
  }

  const shoulder: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const wrist: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const hint: IAutoMovieVector3 = { x: 0, y: 0.3, z: 0.5 };
  const half: number = Math.PI / 360;
  const rank: Rank = prepareHumanBendSide(shoulder, wrist, hint);
  const above: Score = rank(candidate({ x: 0, y: 0.2, z: 0.4 }));
  const turned: Score = rank(
    candidate({ x: 0.2 * Math.sin(half), y: 0.2 * Math.cos(half), z: 0.4 }),
  );
  const aside: Score = rank(candidate({ x: 0.2, y: 0, z: 0.4 }));
  const on: Score = rank(candidate({ x: 0, y: 0, z: 0.4 }));
  const axial = prepareHumanBendSide(shoulder, wrist, { x: 0, y: 0, z: 0.7 });
  assert.ok(
    above.overshoot === 0.25 &&
    nclose(above.deviation, 0.5, ROUNDING) &&
    turned.overshoot === 0.25 &&
    nclose(turned.deviation, 0.5 + (1 - Math.cos(half)), ROUNDING) &&
    nclose(aside.overshoot, 2e9, 1e-3) &&
    aside.deviation === 0 &&
    on.deviation === 0.5 &&
    on.overshoot === 0.25 &&
    axial(candidate({ x: 0.2, y: 0, z: 0.4 })).deviation === 0.5,
    "the hint's radial direction ranks each candidate",
  );
});
