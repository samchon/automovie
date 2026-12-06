import type { IAutoMovieQuaternion } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { coveredQuadrupedHoofTrack } from "./coveredQuadrupedHoofTrack";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const LANDING: AutoMovieArchetypeQuadrupedFooting.ILanding = {
  point: { x: 1, y: 0, z: 2 },
  normal: { x: 0, y: 1, z: 0 },
  surface: "floor",
  rotation: IDENTITY,
  depth: 0,
};

function footing(landing: AutoMovieArchetypeQuadrupedFooting.IPlan["landing"]): AutoMovieArchetypeQuadrupedFooting.IPlan {
  return { swingLift: 0, poles: [], landing, verify: (): void => {} };
}

describe("coveredQuadrupedHoofTrack", (): void => {
  test("reads the surface a plane covers", (): void => {
    assert.equal(
      coveredQuadrupedHoofTrack(footing((): AutoMovieArchetypeQuadrupedFooting.ILanding => LANDING), LANDING.point, IDENTITY),
      LANDING,
    );
  });

  test("reads none where the footing refuses the point", (): void => {
    const refusal: AutoMovieArchetypeRefusal = new AutoMovieArchetypeRefusal({
      kind: "site",
      archetype: "horse",
      axis: "footing",
      value: LANDING.point,
      reason: "no plane covers the point",
      fix: "author a plane there",
    });
    assert.equal(
      coveredQuadrupedHoofTrack(footing((): never => { throw refusal; }), LANDING.point, IDENTITY),
      undefined,
    );
  });

  test("passes any other failure on", (): void => {
    const failure: Error = new Error("broken");
    assert.throws(
      (): AutoMovieArchetypeQuadrupedFooting.ILanding | undefined =>
        coveredQuadrupedHoofTrack(footing((): never => { throw failure; }), LANDING.point, IDENTITY),
      (error: unknown): boolean => error === failure,
    );
  });
});
