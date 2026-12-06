import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanCanonicalBody, IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyPlacer } from "./humanCanonicalBodyPlacer";
import { humanCanonicalBodyPrepare } from "./humanCanonicalBodyPrepare";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

describe("humanCanonicalBodyPlacer", () => {
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
  const rest: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
  const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number): boolean => AutoMovieEngineVector3.distance(a, b) < tolerance;

  test("places every joint at its own rest position under the rest pose, in the body's joint order", () => {
    const placements: IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlacer(body)(rest);
    assert.deepEqual(
      placements.map((placement: IAutoMovieHumanCanonicalBody.IPlacement): string => placement.bone),
      body.joints.map((joint: IAutoMovieHumanCanonicalBody.IJoint): string => joint.bone),
    );
    placements.forEach((placement: IAutoMovieHumanCanonicalBody.IPlacement, k: number): void => {
      const joint: IAutoMovieHumanCanonicalBody.IJoint | undefined = body.joints[k];
      assert.ok(joint !== undefined);
      assert.ok(near(placement.position, humanCanonicalBodyVector(joint.position), 1e-12), joint.bone);
    });
  });

  test("carries every joint with the root's translation", () => {
    const shift: IAutoMovieVector3 = { x: 0.3, y: -0.1, z: 0.5 };
    const place: (pose: IAutoMoviePose) => IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlacer(body);
    const before: IAutoMovieHumanCanonicalBody.IPlacement[] = place(rest);
    const after: IAutoMovieHumanCanonicalBody.IPlacement[] = place({
      ...rest,
      root: { translation: shift, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    });
    after.forEach((placement: IAutoMovieHumanCanonicalBody.IPlacement, k: number): void => {
      const origin: IAutoMovieHumanCanonicalBody.IPlacement | undefined = before[k];
      assert.ok(origin !== undefined);
      assert.ok(near(placement.position, AutoMovieEngineVector3.add(origin.position, shift), 1e-12), placement.bone);
    });
  });

  test("turns the joints a flexed bone carries rigidly with it and leaves the others", () => {
    const place: (pose: IAutoMoviePose) => IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlacer(body);
    const before: IAutoMovieHumanCanonicalBody.IPlacement[] = place(rest);
    const after: IAutoMovieHumanCanonicalBody.IPlacement[] = place({
      ...rest,
      joints: [{ bone: "leftLowerArm", flexion: 90, abduction: null, twist: null }],
    });
    // The joints the lower arm and the hand carry move; every joint off the left side stays.
    const forearm: [IAutoMovieVector3, IAutoMovieVector3][] = [];
    after.forEach((placement: IAutoMovieHumanCanonicalBody.IPlacement, k: number): void => {
      const origin: IAutoMovieHumanCanonicalBody.IPlacement | undefined = before[k];
      const joint: IAutoMovieHumanCanonicalBody.IJoint | undefined = body.joints[k];
      assert.ok(origin !== undefined && joint !== undefined);
      if (joint.carrier === "leftLowerArm" || joint.carrier === "leftHand") forearm.push([origin.position, placement.position]);
      else if (!joint.carrier.startsWith("left")) assert.ok(near(placement.position, origin.position, 1e-12), placement.bone);
    });
    // The lower arm and the unflexed hand turn as one rigid piece: their joints move and keep their distances.
    assert.ok(forearm.length > 1, `${forearm.length} joints on the left forearm`);
    assert.ok(forearm.some(([a, p]): boolean => !near(a, p, 1e-6)));
    for (const [a, p] of forearm)
      for (const [b, q] of forearm) assert.ok(Math.abs(AutoMovieEngineVector3.distance(p, q) - AutoMovieEngineVector3.distance(a, b)) < 1e-12);
  });

  test("answers each pose as a fresh placer would", () => {
    const place: (pose: IAutoMoviePose) => IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlacer(body);
    const bent: IAutoMoviePose = { ...rest, joints: [{ bone: "rightUpperLeg", flexion: 40, abduction: 10, twist: null }] };
    place(rest);
    assert.deepEqual(place(bent), humanCanonicalBodyPlacer(body)(bent));
  });
});
