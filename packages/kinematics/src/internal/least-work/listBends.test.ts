import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import assert from "node:assert/strict";
import { test } from "vitest";

import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { listBends } from "./listBends";

test("a hinge bends as soon as what it carries leaves the tolerance of a place", (): void => {
  const interval = { start: 0, end: 2 };
  // A cubic over both seconds strays from this corner by a rate jump of 2 degrees per second times 2 s / 8, so by 0.5 degrees.
  const corner = chainCurves([lineCurve("scalar", 0, 1, [0], [1]), lineCurve("scalar", 1, 2, [1], [0])]);
  const bendsOf = (lengths: readonly number[], hinge: number): readonly number[] =>
    withTimed({
      ...TRIAL_SETTING, id: "corner", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", lengths.map((length) => ({ length }))), { place: TRIAL_ORIGIN })],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    }, ({ staging }) => {
      const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [{
        body: 0, interval, holder: -1,
        place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: lengths.map((_, index) => (index === hinge ? corner : null)), still: new Float64Array(lengths.length),
      }];
      return listBends({ staging, pieces }, numberUnknowns(staging), new Set([1 + hinge]), interval).map(({ second }) => second);
    });
  // Half a degree is within the angle, moves a tip at 0.3 m by 2.6 mm and one at 1 m by 8.7 mm.
  assert.deepEqual([bendsOf([0.3], 0), bendsOf([1], 0), bendsOf([0.7, 0.3], 0), bendsOf([0.7, 0.3], 1)], [[], [1], [1], []]);
});
