import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../../reference-frames/ORIGIN";
import { certifyLift } from "./certifyLift";

test("a departing flat rim may touch the head only within rigid give", (): void => {
  const block: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "block",
    material: "plastic",
    transform: ORIGIN,
    halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
  };
  function at(y: number): IAutoMovieRigidTransform {
    return { position: { x: 0, y, z: 0 }, rotation: ORIGIN.rotation };
  }
  function lift(depth: number): ReturnType<typeof certifyLift> {
    // Two 100 mm boxes touch when their centres are 100 mm apart.
    return certifyLift(
      "helmet", [block], [{ bone: "head", pose: ORIGIN, shapes: [block] }],
      at(0.1 - depth), at(0.25), { x: 0, y: 1, z: 0 },
    );
  }
  const give: number = AutoMovieEngineFilmTolerance.RIGID;
  assert.equal(lift(0.75 * give), undefined);
  assert.equal(lift(1.25 * give)?.errors[0]?.kind, "reach");
});
