import { vclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareAimedFaceGrip } from "./prepareAimedFaceGrip";

test("the screen stays at the face while an offset lens hits the subject", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const scale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  const screen: IAutoMovieVector3 = { x: 0.06, y: 0, z: 0 };
  // The lens starts 30 mm off centre and 40 mm along its local +Y ray.
  const lens: IAutoMovieVector3 = { x: 0.09, y: 0.04, z: 0 };
  const held: IAutoMovieMotionHumanHeld.IHeld = {
    prop: "camera",
    side: "right",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation },
    affordances: [
      { id: "screen", kind: "surface", extent: null, frame: { translation: screen, rotation, scale } },
      { id: "lens", kind: "surface", extent: null, frame: { translation: lens, rotation, scale } },
    ],
  };
  const point: IAutoMovieVector3 = { x: 0, y: 1.5, z: 0.1 };
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const socket: IAutoMovieVector3 = body.surfaces.sockets.gripRight.point;
  function aim(position: IAutoMovieVector3): ReturnType<typeof prepareAimedFaceGrip> {
    return prepareAimedFaceGrip(
      context,
      held,
      { site: "screen", place: { point, normal } },
      { site: "lens", target: { type: "world", transform: { position, rotation } } },
      {
        posture: context.entry.posture,
        bend: { x: -0.2, y: 1, z: 0.1 },
        wrist: {
          point: AutoMovieCoreVector3.subtract(point, AutoMovieCoreVector3.add(socket, screen)),
          rotation,
        },
      },
    );
  }
  const target: IAutoMovieVector3 = { ...point, z: 1.1 };
  const { wrist, limits }: NonNullable<ReturnType<typeof aim>["value"]> =
    requireMotionValue(aim(target));
  function world(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      wrist.point,
      AutoMovieCoreQuaternion.rotateVector(wrist.rotation, local),
    );
  }
  assert.ok(vclose(world(AutoMovieCoreVector3.add(socket, screen)), point, 1e-12));
  const origin: IAutoMovieVector3 = world(AutoMovieCoreVector3.add(socket, lens));
  const ray: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    wrist.rotation, { x: 0, y: 1, z: 0 },
  );
  assert.ok(vclose(ray, AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.subtract(target, origin)), 1e-12));
  assert.ok(vclose(world(limits[0]!.contact), point, 1e-12));
  const witness: IAutoMovieVector3 = world(limits[1]!.contact);
  assert.ok(witness.z > point.z);
  assert.ok(vclose(witness, { ...point, z: witness.z }, 1e-12));
  // The lens starts 50 mm from the pivot. A target closer than this
  // cannot lie on the forward ray. A subject behind the face is invalid too.
  for (const z of [0.149, -1]) {
    const error: IAutoMovieMotionError = readMotionFinding(aim({ ...point, z }));
    assert.equal(error.kind, "reach");
    assert.equal(error.axis, "target");
  }
});
