import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanCanonicalBody, IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";

import { F_SMALL } from "../../../../../../test/src/support/people/F_SMALL";
import { M_AVERAGE } from "../../../../../../test/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanCanonicalBodyPlace } from "./humanCanonicalBodyPlace";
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

  test("reads body joints and skeleton only during preparation and matches one-shot placement bit-exactly across interleaved bodies", () => {
    const counts: { joints: number; skeleton: number } = { joints: 0, skeleton: 0 };
    const countedBody: IAutoMovieHumanCanonicalBody.IBody = {
      ...body,
      get joints(): IAutoMovieHumanCanonicalBody.IBody["joints"] {
        ++counts.joints;
        return body.joints;
      },
      get skeleton(): IAutoMovieHumanCanonicalBody.IBody["skeleton"] {
        ++counts.skeleton;
        return body.skeleton;
      },
    };
    const smallBody: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(F_SMALL.params, {
      id: "f-small",
      mass: F_SMALL.mass,
    });
    const placeA = humanCanonicalBodyPlacer(countedBody);
    const placeB = humanCanonicalBodyPlacer(smallBody);
    const preparedCounts: { joints: number; skeleton: number } = { ...counts };
    assert.ok(preparedCounts.joints > 0 && preparedCounts.skeleton > 0);

    const poses: readonly IAutoMoviePose[] = [
      rest,
      {
        ...rest,
        root: {
          translation: { x: -0, y: 0.25, z: -0.5 },
          rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joints: [
          { bone: "leftUpperArm", flexion: 45, abduction: 15, twist: null },
          { bone: "rightLowerLeg", flexion: 60, abduction: null, twist: null },
        ],
      },
      {
        ...rest,
        joints: [{ bone: "spine", flexion: 12, abduction: -4, twist: 8 }],
      },
    ];
    const order: readonly IAutoMoviePose[] = [
      ...poses,
      ...poses,
      ...[...poses].reverse(),
      poses[1]!,
      poses[0]!,
      poses[2]!,
    ];
    for (const sample of order) {
      const a: IAutoMovieHumanCanonicalBody.IPlacement[] = placeA(sample);
      const b: IAutoMovieHumanCanonicalBody.IPlacement[] = placeB(sample);
      assert.equal(a.length, body.joints.length);
      assert.equal(b.length, smallBody.joints.length);
    }
    // Work-count guard: zero reads of body.joints or body.skeleton during sampling.
    assert.deepEqual(counts, preparedCounts);

    // Bit-exact parity (including signed zero via Object.is) against fresh one-shot placement.
    for (const sample of poses) {
      const cached: IAutoMovieHumanCanonicalBody.IPlacement[] = placeA(sample);
      const reference: IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlace(body, sample);
      assert.equal(cached.length, reference.length);
      for (let i: number = 0; i < cached.length; ++i) {
        const c = cached[i]!;
        const r = reference[i]!;
        assert.equal(c.bone, r.bone);
        assert.ok(Object.is(c.position.x, r.position.x), `${c.bone}.position.x`);
        assert.ok(Object.is(c.position.y, r.position.y), `${c.bone}.position.y`);
        assert.ok(Object.is(c.position.z, r.position.z), `${c.bone}.position.z`);
        assert.ok(Object.is(c.rotation.x, r.rotation.x), `${c.bone}.rotation.x`);
        assert.ok(Object.is(c.rotation.y, r.rotation.y), `${c.bone}.rotation.y`);
        assert.ok(Object.is(c.rotation.z, r.rotation.z), `${c.bone}.rotation.z`);
        assert.ok(Object.is(c.rotation.w, r.rotation.w), `${c.bone}.rotation.w`);
      }
    }

    // Controlled reproduction: one-shot humanCanonicalBodyPlace re-reads joints and skeleton every call.
    humanCanonicalBodyPlace(countedBody, poses[1]!);
    assert.ok(counts.joints > preparedCounts.joints);
    assert.ok(counts.skeleton > preparedCounts.skeleton);
  });
});
