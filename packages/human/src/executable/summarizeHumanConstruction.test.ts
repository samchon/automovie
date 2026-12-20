import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryConstruction } from "@automovie/geometry";

import type { IHumanConstructionProfile } from "../internal/construction-profile/IHumanConstructionProfile";
import { createHumanConstructionProfile } from "../internal/construction-profile/createHumanConstructionProfile";
import { summarizeHumanConstruction } from "./summarizeHumanConstruction";

test("detached realization phases count once inside enclosing stages", (): void => {
  const construction: IHumanConstructionProfile = createHumanConstructionProfile();
  construction.stages.push(
    { stage: "constructionFrom", milliseconds: 20 },
    { stage: "eyePieces", milliseconds: 10 },
    { stage: "mouthPieces", milliseconds: 30 },
  );
  construction.phases["leaf.partBuild"] = { calls: 4, exclusiveMs: 12 };
  construction.phases.trunkLoft = { calls: 1, exclusiveMs: 5 };
  const body: AutoMovieGeometryConstruction.IRealizationProfile =
    AutoMovieGeometryConstruction.createRealizationProfile();
  body.totalMs = 40;
  body.phases["leaf.loft"] = { calls: 2, exclusiveMs: 8 };
  body.phases["diff.trace"] = { calls: 1, exclusiveMs: 20 };
  body.phases["mesh.grid"] = { calls: 3, exclusiveMs: 12 };
  const eye: AutoMovieGeometryConstruction.IRealizationProfile =
    AutoMovieGeometryConstruction.createRealizationProfile();
  eye.totalMs = 8;
  eye.phases["mesh.draw"] = { calls: 2, exclusiveMs: 8 };
  construction.eyeRealization = eye;
  const jaw: AutoMovieGeometryConstruction.IRealizationProfile =
    AutoMovieGeometryConstruction.createRealizationProfile();
  jaw.totalMs = 27;
  jaw.phases["merge.trace"] = { calls: 4, exclusiveMs: 27 };
  construction.mouthRealizations = { jaw };

  // Integral durations isolate the accounting invariant from timer precision.
  const result = summarizeHumanConstruction(construction, body);
  assert.equal(result.totalMs, 100);
  assert.equal(result.conic.exclusiveMs, 12);
  assert.equal(result.loft.exclusiveMs, 13);
  assert.equal(result.mergeDiff.exclusiveMs, 47);
  assert.equal(result.mergeDiff.calls, 5);
  assert.equal(result.mesh.exclusiveMs, 20);
  assert.equal(result.mesh.calls, 5);
  assert.equal(result.otherMs, 8);
});
