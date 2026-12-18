import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IMotionHumanPerson } from "../../test/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../test/people/MOTION_HUMAN_PEOPLE";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { createHumanBody } from "./createHumanBody";

type Hand = NonNullable<NonNullable<IAutoMovieHumanParameters["extremities"]>["hands"]>["left"];

describe("createHumanBody", () => {
  const average: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const hand = (breadth: number): Hand => ({ handLength: 193, palmLength: 109, thumbLength: 63, handBreadth: breadth });
  // An average man whose hands are measured at 84 mm (left) and 90 mm (right).
  const measured: IAutoMovieHumanCanonicalBody.IBody = AutoMovieHumanCanonicalBody.prepare(
    { ...average.params, extremities: { ...average.params.extremities, hands: { left: hand(84), right: hand(90) } } },
    { mass: average.mass, id: "measured-hands" },
  );
  const rig = AutoMovieCoreKinematics.measureAutoMovieHumanoidBody(measured.skeleton, measured.profile);

  test("reads the identity's hand breadth, the mean of the measured hands, and keeps every other rig measure", () => {
    const body: IAutoMovieMotionHumanBody =
      requireMotionValue(createHumanBody(measured.skeleton, measured.profile, measured.anthropometry));
    assert.ok(nclose(body.measure.handBreadth, 0.087, 1e-12), String(body.measure.handBreadth));
    assert.deepEqual({ ...body.measure, handBreadth: rig.handBreadth }, rig);
  });

  test("reads the rig's own measure when no identity is given", () => {
    assert.deepEqual(requireMotionValue(createHumanBody(measured.skeleton, measured.profile)).measure, rig);
  });

  test("derives tangle, hanging and flatThumb lazily per body instance and materializes them on first read", () => {
    const body: IAutoMovieMotionHumanBody =
      requireMotionValue(createHumanBody(measured.skeleton, measured.profile, measured.anthropometry));
    assert.equal(typeof Object.getOwnPropertyDescriptor(body, "tangle")?.get, "function");
    assert.equal(typeof Object.getOwnPropertyDescriptor(body.hanging, "left")?.get, "function");
    assert.equal(typeof Object.getOwnPropertyDescriptor(body.hanging, "right")?.get, "function");
    assert.equal(typeof Object.getOwnPropertyDescriptor(body.flatThumb, "left")?.get, "function");
    assert.equal(typeof Object.getOwnPropertyDescriptor(body.flatThumb, "right")?.get, "function");

    // Reading one side of hanging or flatThumb leaves the other side and tangle deferred.
    const leftHanging = body.hanging.left;
    assert.ok(leftHanging !== null);
    assert.equal(Object.getOwnPropertyDescriptor(body.hanging, "left")?.get, undefined);
    assert.equal(typeof Object.getOwnPropertyDescriptor(body.hanging, "right")?.get, "function");
    assert.equal(typeof Object.getOwnPropertyDescriptor(body, "tangle")?.get, "function");

    // Reading tangle materializes the full model once on the body instance.
    const tangle = body.tangle;
    assert.ok(tangle.parts.length > 0);
    assert.equal(body.tangle, tangle);
    assert.equal(Object.getOwnPropertyDescriptor(body, "tangle")?.get, undefined);
    assert.equal(typeof body.flatThumb.left, "number");
    assert.equal(typeof body.flatThumb.right, "number");
  });
});
