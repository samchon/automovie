import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { IEffector } from "./IEffector";
import type { ILimb } from "./ILimb";
import type { Target } from "./Target";
import { corrected } from "./corrected";

describe("corrected", () => {
  const foot = AutoMovieEngineBoneIndex.leftFoot;
  const toes = AutoMovieEngineBoneIndex.leftToes;
  // The correction reads only each bone's name and world frame.
  const bone = (name: "leftFoot" | "leftToes", y: number): IAutoMovieResolvedBone =>
    ({
      bone: name,
      worldPosition: { x: 0.1, y, z: 0.2 },
      worldRotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    }) as IAutoMovieResolvedBone;
  const bones: IAutoMovieResolvedBones = [];
  (bones as IAutoMovieResolvedBone[])[foot] = bone("leftFoot", 0.08);
  (bones as IAutoMovieResolvedBone[])[toes] = bone("leftToes", 0.03);
  const effector = (fields: Partial<IEffector> & { target: Target }): IEffector => ({
    limb: undefined,
    index: foot,
    x: true,
    y: true,
    z: true,
    floor: false,
    ...fields,
  });
  const unused = (): number => {
    throw new Error("unused");
  };

  test("moves the bone's origin onto the goal along every held axis", () => {
    const target = { bone: "leftFoot", goal: { x: 0.4, y: 0.1, z: -0.3 } } as Target;
    assert.ok(vclose(corrected(unused, bones, effector({ target })), { x: 0.3, y: 0.02, z: -0.5 }, 1e-15));
  });

  test("moves the bone's turned point onto the goal", () => {
    // A quarter turn about +Y carries a forward point onto +X.
    const target = { bone: "leftFoot", goal: { x: 0.4, y: 0.1, z: -0.3 }, point: { x: 0, y: 0, z: 0.1 } } as Target;
    assert.ok(vclose(corrected(unused, bones, effector({ target })), { x: 0.2, y: 0.02, z: -0.5 }, 1e-12));
  });

  test("leaves every free axis alone", () => {
    const target = { bone: "leftFoot", goal: { x: 0.4, y: 0.1, z: -0.3 } } as Target;
    assert.deepEqual(corrected(unused, bones, effector({ target, x: false, y: false, z: false })), { x: 0, y: 0, z: 0 });
  });

  test("settles a floor goal by the lowest of the bone and its limb's end", () => {
    const target = { bone: "leftFoot", goal: { x: 0.1, y: 0, z: 0.2 } } as Target;
    let seen: IAutoMovieResolvedBones | undefined;
    const lowest = (listed: IAutoMovieResolvedBones): number => {
      seen = listed;
      return 0.025;
    };
    const limb = { endAt: toes } as ILimb;
    const correction = corrected(lowest as never, bones, effector({ target, limb, floor: true, y: false }));
    assert.equal(correction.y, -0.025);
    assert.equal(seen?.[foot], bones[foot]);
    assert.equal(seen?.[toes], bones[toes]);
  });
});
