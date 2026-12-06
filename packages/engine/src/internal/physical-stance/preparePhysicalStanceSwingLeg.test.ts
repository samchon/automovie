import type { IAutoMovieFootfallPattern, IAutoMoviePhysicalProfile, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { preparePhysicalStanceSwingLeg } from "./preparePhysicalStanceSwingLeg";

describe("preparePhysicalStanceSwingLeg", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const segment = (bone: string, mass: number, centerOfMass: IAutoMovieVector3) => ({ bone, mass, centerOfMass });
  const profile = {
    segments: [segment("pelvis", 10, { x: 0, y: 0, z: 0 }), segment("thigh", 6, { x: 0, y: -0.2, z: 0 }), segment("foot", 1, { x: 0, y: 0, z: 0 })],
    joints: [
      {
        parent: "pelvis",
        child: "thigh",
        parentFrame: { position: { x: 0, y: -0.1, z: 0 }, rotation: identity },
        axes: [{ maximumTorque: 100 }, { maximumTorque: 150 }],
      },
    ],
  } as unknown as IAutoMoviePhysicalProfile;
  const limb = { bone: "foot", chain: ["thigh"], contacts: ["foot", "thigh"], localPoint: { x: 0, y: -0.05, z: 0 } } as unknown as IAutoMovieFootfallPattern.ILimb;
  const at = (position: IAutoMovieVector3) =>
    ({ translation: () => position, rotation: () => identity }) as Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">;
  const poses = [at({ x: 0, y: 1, z: 0 }), at({ x: 0, y: 0.9, z: 0 }), at({ x: 0, y: 0.2, z: 0 })];

  test("reduces the limb to a point mass at its hip-to-contact length", () => {
    // Hip (0, 0.9, 0) to contact (0, 0.15, 0) is 0.75 m. The thigh's centre is
    // 0.2 m and the foot's 0.7 m from the hip: (6 * 0.2 + 1 * 0.7) / 0.75.
    const leg = preparePhysicalStanceSwingLeg(profile, limb)(poses);
    assert.ok(Math.abs(leg.length - 0.75) < 1e-12);
    assert.ok(Math.abs(leg.mass - 1.9 / 0.75) < 1e-12);
    assert.equal(leg.torque, 150);
  });

  test("counts a bone listed in both the chain and the contacts once", () => {
    const leg = preparePhysicalStanceSwingLeg(profile, { ...limb, contacts: ["thigh"] } as IAutoMovieFootfallPattern.ILimb)(poses);
    assert.ok(Math.abs(leg.mass - 1.2 / 0.75) < 1e-12);
  });

  test("is empty without a first joint, a posed end or a length", () => {
    const empty = { mass: 0, length: 0, torque: 0 };
    assert.deepEqual(preparePhysicalStanceSwingLeg(profile, { ...limb, chain: ["foot"] } as IAutoMovieFootfallPattern.ILimb)(poses), empty);
    assert.deepEqual(preparePhysicalStanceSwingLeg(profile, limb)(poses.slice(0, 2)), empty);
    assert.deepEqual(
      preparePhysicalStanceSwingLeg(profile, { ...limb, localPoint: { x: 0, y: -0.1, z: 0 } } as IAutoMovieFootfallPattern.ILimb)([poses[0]!, poses[1]!, poses[0]!]),
      empty,
    );
  });
});
