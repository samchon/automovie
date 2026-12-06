import { AutoMovieEngineKinematics } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMotionHumanPerson } from "../../../../../tooling/test-runner/src/support/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../../../../tooling/test-runner/src/support/people/MOTION_HUMAN_PEOPLE";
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
  const rig = AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(measured.skeleton, measured.profile);

  test("reads the identity's hand breadth, the mean of the measured hands, and keeps every other rig measure", () => {
    const body: IAutoMovieMotionHumanBody = createHumanBody(measured.skeleton, measured.profile, measured.anthropometry);
    assert.ok(nclose(body.measure.handBreadth, 0.087, 1e-12), String(body.measure.handBreadth));
    assert.deepEqual({ ...body.measure, handBreadth: rig.handBreadth }, rig);
  });

  test("reads the rig's own measure when no identity is given", () => {
    assert.deepEqual(createHumanBody(measured.skeleton, measured.profile).measure, rig);
  });
});
