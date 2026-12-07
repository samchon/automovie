import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieMotionAudit, IAutoMovieMotionAuditGeometryBody } from "@automovie/interface";

import { PhysicalFixtures } from "../internal/test/engine/PhysicalFixtures";
import { AutoMovieEngineMotionAudit } from "./AutoMovieEngineMotionAudit";

describe("AutoMovieEngineMotionAudit.geometry", () => {
  it("borrows the geometry source selected by the declared body mode", () => {
    const profile = PhysicalFixtures.sphere();
    const settings: IAutoMovieMotionAudit.IPolicy = {
      id: "actor",
      speeds: {},
      supports: [],
      floorTolerance: 0,
      overlapTolerance: 0,
      jointTolerance: 0,
    };
    const geometry: IAutoMovieMotionAuditGeometryBody["geometry"] = {
      segments: profile.segments,
      joints: profile.joints,
      materials: profile.materials,
    };
    assert.equal(AutoMovieEngineMotionAudit.geometry({ ...settings, type: "profile", profile }), profile);
    assert.equal(AutoMovieEngineMotionAudit.geometry({ ...settings, type: "geometry", geometry }), geometry);
  });
});
