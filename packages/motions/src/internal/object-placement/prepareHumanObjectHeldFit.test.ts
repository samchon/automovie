import { AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanObjectHeldFit } from "./prepareHumanObjectHeldFit";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareHumanObjectHeldFit", () => {
  test("reconstructs the rigid prop world frame from two hands holding symmetric prop-local offsets", () => {
    // Prop-local grips at (-0.25, 0, 0) and (+0.25, 0, 0).
    // Note: offset in grip conventions is hand-to-prop or prop-to-hand; verify with consistent rigid composition!
    const propWorld: IAutoMovieRigidTransform = {
      position: { x: 1, y: 1.2, z: -0.5 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    };
    const handLocalInPropA: IAutoMovieRigidTransform = {
      position: { x: -0.25, y: 0, z: 0 },
      rotation: IDENTITY,
    };
    const handLocalInPropB: IAutoMovieRigidTransform = {
      position: { x: 0.25, y: 0, z: 0 },
      rotation: IDENTITY,
    };
    const handA = AutoMovieEngineRigidTransform.compose(propWorld, handLocalInPropA);
    const handB = AutoMovieEngineRigidTransform.compose(propWorld, handLocalInPropB);

    // Offset stored on a grip is prop in hand frame: relative(hand, prop).
    const offsetA = AutoMovieEngineRigidTransform.prepareRelative(handA)(propWorld);
    const offsetB = AutoMovieEngineRigidTransform.prepareRelative(handB)(propWorld);

    const fit = prepareHumanObjectHeldFit(offsetA, offsetB);
    const solved = fit(handA, handB);
    assert.ok(vclose(solved.position, propWorld.position, 1e-12));
    assert.ok(qclose(solved.rotation, propWorld.rotation, 1e-12));
  });
});
