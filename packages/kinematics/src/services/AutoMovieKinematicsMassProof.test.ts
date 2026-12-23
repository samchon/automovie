import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassProof } from "./AutoMovieKinematicsMassProof";

describe("Support over an interval", (): void => {
  const rest = (keep: boolean): AutoMovieKinematicsMassProof.IProps => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...EXCAVATOR_DIGS_STAGING,
      statements: EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant" || (keep && statement.type === "relation")),
    }));
    const still = (values: readonly number[], kind: "place" | "attitude"): IAutoMovieStagedCurve => ({
      kind, width: values.length as 3 | 4, times: Float64Array.of(0, 6), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, index) => ({
      body: index, interval: { start: 0, end: 6 }, holder: -1, place: still([0, 0, 0], "place"), attitude: still([0, 0, 0, 1], "attitude"),
      still: Float64Array.from(body.rig.coordinates, (one) => (one.of === "boom" ? -20 : one.of === "stick" ? 70 : one.of === "bucket" ? 30 : one.rest)),
      coordinates: body.rig.coordinates.map(() => null),
    }));
    return { staging, schedule: cutStaged(staging, 6), pieces, bodies: Int32Array.of(1), phase: 0, applied: [], tolerance: 1e-3 };
  };

  test("a machine at rest keeps one reserve for the whole phase", (): void => {
    const reserves = acceptStaged(AutoMovieKinematicsMassProof.prove(rest(true)));
    assert.ok(reserves.length > 0);
    for (const one of reserves) {
      assert.equal(one.by, "proof");
      // Half the width over both tracks is 1.25 metres, and the machine is even from side to side.
      assert.ok(one.reserve > 0 && one.reserve <= 1.25 + 1e-6);
    }
  });

  test("a phase without a contact has no reserve", (): void => {
    refuseStaged(AutoMovieKinematicsMassProof.prove(rest(false)));
  });
});
