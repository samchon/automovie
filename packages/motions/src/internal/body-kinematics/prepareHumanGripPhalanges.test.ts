import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "./preparePoseBones";
import { prepareHumanGripPhalanges } from "./prepareHumanGripPhalanges";

describe("prepareHumanGripPhalanges", async () => {
  const body = await humanFixtureBody("m-average");
  const names: AutoMovieHumanoidBone[] = ["leftIndexProximal", "leftIndexIntermediate"];
  const capsules = (bone: AutoMovieHumanoidBone) =>
    (body.profile.segments.find((segment) => segment.bone === bone)?.shapes ?? []).filter((shape) => shape.kind === "capsule");
  const joints = { leftIndexProximal: [40, 0, 0] as [number, number, number] };

  test("places each named bone's capsules at its frame on the rest hand under the angles", () => {
    const colliders = prepareHumanGripPhalanges(body, names)(joints);
    const expected = names.flatMap(capsules);
    assert.equal(colliders.length, expected.length);
    const read = preparePoseBones(body)({
      skeleton: body.skeleton.id,
      root: null,
      joints: [{ bone: "leftIndexProximal", flexion: 40, abduction: 0, twist: 0 }],
    });
    let at: number = 0;
    for (const name of names)
      for (const shape of capsules(name)) {
        const placed = read[AutoMovieEngineBoneIndex[name]]!;
        assert.equal(colliders[at]!.shape, shape);
        assert.deepEqual(colliders[at]!.frame, { position: placed.worldPosition, rotation: placed.worldRotation });
        ++at;
      }
  });

  test("marks only the neighbour's first capsule with the rest overlap", () => {
    const overlap = { depth: 0.002 } as unknown as NonNullable<Parameters<typeof prepareHumanGripPhalanges>[3]>;
    const colliders = prepareHumanGripPhalanges(body, names, "leftIndexIntermediate", overlap)(joints);
    const first: number = capsules("leftIndexProximal").length;
    colliders.forEach((collider, i) => assert.equal(collider.restOverlap, i === first ? overlap : undefined));
  });
});
