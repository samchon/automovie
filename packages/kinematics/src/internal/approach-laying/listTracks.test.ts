import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ITrack } from "./ITrack";
import type { IUnitStep } from "./IUnitStep";
import { listTracks } from "./listTracks";
import { prepareUnitStep } from "./prepareUnitStep";

test("attitude bowing follows the declared angle tolerance", (): void => {
  const half: number = AutoMovieGeometryMath.radians(60) / 2;
  const from: IAutoMovieResolvedPose.IBody = {
    body: 0,
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    values: new Float64Array(0),
    velocity: null,
    rates: null,
  };
  const to: IAutoMovieResolvedPose.IBody = {
    body: 0,
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: {
        x: 0,
        y: AutoMovieGeometryMath.sin(half),
        z: 0,
        w: AutoMovieGeometryMath.cos(half),
      },
    },
    values: new Float64Array(0),
    velocity: null,
    rates: null,
  };
  const unit: IUnitStep = prepareUnitStep(0.5);
  const build = (angleTolerance: number): ITrack => {
    const findings: StagedFinding[] = [];
    const tracks: readonly ITrack[] = listTracks(
      {
        start: 0,
        tolerance: { distance: 1e-3, angle: angleTolerance, time: 1e-3 },
      },
      {
        body: 0,
        root: true,
        coordinates: new Int32Array(0),
        tolerances: new Float64Array(0),
      },
      from,
      [
        {
          number: 0,
          second: 1,
          pose: { bodies: [to] },
          through: [],
          own: [],
          beside: [],
          time: { begin: 0, peak: 0.5, share: 1, stop: null },
        },
      ],
      null,
      () => unit,
      findings,
    );
    assert.deepEqual(findings, []);
    return tracks.find((track) => track.kind === "attitude")!;
  };
  // For a 60-degree turn, nlerp deviates from slerp by ~0.264 degrees.
  // Tight tolerance (0.1 deg) must bow; loose tolerance (1 deg) stays unbowed.
  assert.equal(build(0.1).targets[0]!.bows, true);
  assert.equal(build(1).targets[0]!.bows, false);
});
