import type {
  IAutoMovieArticulatedRig,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineKinematics } from "../index";

type Bone = "base" | "link" | "tip";
type Rotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;

/**
 * Three unit links declared out of order; the middle one has no twist and a
 * clinical box, the others are free.
 */
function rig(tip: IAutoMovieArticulatedRig.IBone<Bone>["joint"] | undefined = undefined): IAutoMovieArticulatedRig<Bone> {
  return {
    id: "planar-links",
    bones: (["tip", "base", "link"] as const).map((bone) => ({
      bone,
      parent: bone === "base" ? null : bone === "link" ? "base" : "link",
      rest: {
        translation: { x: bone === "base" ? 0 : 1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joint:
        bone === "tip" && tip !== undefined
          ? tip
          : {
              type: "spherical",
              axes: {
                flexion: { x: 1, y: 0, z: 0 },
                abduction: { x: 0, y: 0, z: 1 },
                twist: { x: 0, y: 1, z: 0 },
              },
              limit:
                bone === "link"
                  ? {
                      type: "clinical",
                      constraint: {
                        flexion: { min: -45, max: 45 },
                        abduction: { min: 0, max: 90 },
                        twist: null,
                      },
                    }
                  : { type: "free" },
            },
    })),
  };
}

const ROOT: IAutoMovieTransform = {
  translation: { x: -3.5, y: 4.125, z: -1.25 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};
const BASE: Rotation = { flexion: 0, abduction: 90, twist: 0 };

describe("prepareArticulatedRig spherical path", () => {
  const prepared = AutoMovieEngineKinematics.prepareArticulatedRig(rig());
  const full = prepared.demand();
  const carried: IAutoMovieTransform = full.read([BASE], ROOT)[0]!;
  const parent: IAutoMovieRigidTransform = {
    position: carried.translation,
    rotation: carried.rotation,
  };

  test("reads the terminal frame the full rig reads from a carried parent frame", () => {
    const path = prepared.prepareSphericalPath?.("base", ["link", "tip"]);
    assert.ok(path !== undefined);
    const turns: Rotation[] = [
      { flexion: null, abduction: 90, twist: null },
      { flexion: -13, abduction: 7, twist: -9 },
    ];
    const tip: IAutoMovieTransform = full.read([BASE, ...turns], ROOT)[2]!;

    assert.deepEqual(path(parent, turns), {
      position: tip.translation,
      rotation: tip.rotation,
    });
  });

  test("binds no path that skips a link, is empty or crosses a non-spherical joint", () => {
    assert.equal(prepared.prepareSphericalPath?.("base", ["tip"]), undefined);
    assert.equal(prepared.prepareSphericalPath?.("base", []), undefined);
    const mixed = AutoMovieEngineKinematics.prepareArticulatedRig(rig({ type: "fixed" }));
    assert.equal(mixed.prepareSphericalPath?.("base", ["link", "tip"]), undefined);
  });

  test("refuses a turn about an immobile axis as the full read does", () => {
    const path = prepared.prepareSphericalPath?.("base", ["link", "tip"]);
    assert.ok(path !== undefined);
    const twist: Rotation = { flexion: 0, abduction: 0, twist: 1 };

    assert.throws(() => full.read([undefined, twist]));
    assert.throws(() => path(parent, [twist]));
  });
});
