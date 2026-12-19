import { AutoMovieArchetypeCyclingHelmet } from "@automovie/archetypes";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { requireArchetypeFixture } from "../../object-affordances/requireArchetypeFixture";
import { HUMAN_REACH_OPPOSED } from "../../reach-placement/HUMAN_REACH_OPPOSED";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { wardrobeAffordanceFrame } from "../hands/wardrobeAffordanceFrame";
import { UPPER } from "./prepare-human-over-head-route/UPPER";
import { prepareHumanOverHeadRoute } from "./prepareHumanOverHeadRoute";
import { readHelmetCrownHeight } from "./readHelmetCrownHeight";

describe("prepareHumanOverHeadRoute", async () => {
  const classes = ["m-average", "f-small"] as const;
  const bodies: readonly IAutoMovieMotionHumanBody[] = await Promise.all(
    classes.map((name) => humanFixtureBody(name)),
  );
  const helmet: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "helmet",
    requireArchetypeFixture(AutoMovieArchetypeCyclingHelmet.create()),
    { at: { x: 0, y: 1, z: 0.35 }, yaw: 0 },
  );

  test("a helmet held before the chest is routed onto the crown, where its shell clears the head, neck and chest", () => {
    const refused: string[] = bodies.flatMap((body, index) => {
      const context: IAutoMovieMotionHumanActionContext = motionActionContext(
        body,
        {},
        { props: [helmet], holds: { right: "helmet" } },
      );
      const route: ReturnType<typeof prepareHumanOverHeadRoute> =
        prepareHumanOverHeadRoute(context, { prop: "helmet", wear: "wear" });
      return route.success
        ? []
        : [
            `${classes[index]}: ${route.errors.map((error) => error.reason).join("; ")}`,
            ...overlaps(context),
          ];
    });
    assert.deepEqual(refused, []);
  });
});

/** The shell cells that pass into an upper-body collider at the seat. */
function overlaps(context: IAutoMovieMotionHumanActionContext): string[] {
  const prop: IAutoMovieMotionHumanProp = context.prop("helmet").prop;
  const wear: IAutoMovieAffordance = prop.affordances!.find(
    (site: IAutoMovieAffordance): boolean => site.id === "wear",
  )!;
  const crown: IAutoMovieRigidTransform = (():
  IAutoMovieRigidTransform => {
    const read: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
      prepareReferenceFrameAt(context, {
        target: { type: "site", site: "crown" },
      })(0);
    assert.ok(read.success);
    return read.value;
  })();
  const colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(context.body, UPPER)(
      preparePoseBones(context.body, UPPER)(context.entry.pose),
    );
  const socket: IAutoMovieRigidTransform = {
    position: crown.position,
    rotation: AutoMovieCoreQuaternion.multiply(crown.rotation, HUMAN_REACH_OPPOSED),
  };
  const height: number = readHelmetCrownHeight(socket, colliders)!;
  const placed: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareParent(wardrobeAffordanceFrame(wear))({
      position: AutoMovieCoreVector3.addScaled(
        crown.position,
        AutoMovieCoreQuaternion.rotateVector(crown.rotation, { x: 0, y: 1, z: 0 }),
        height,
      ),
      rotation: socket.rotation,
    });
  return (prop.shapes ?? []).flatMap((shape) =>
    colliders.flatMap(({ bone, pose, shapes }) =>
      shapes.flatMap((obstacle) => {
        const gap: number = AutoMovieCorePhysics.preparePhysicalShapePairDistance(
          shape,
          obstacle,
        )(placed, pose);
        if (gap >= -AutoMovieCoreFilmTolerance.RIGID) return [];
        const at = AutoMovieCoreRigidTransform.preparePoint({
          position: shape.transform.position,
          rotation: shape.transform.rotation,
        })(
          shape.kind === "hull"
            ? AutoMovieCoreVector3.scale(
                shape.points.reduce(AutoMovieCoreVector3.add),
                1 / shape.points.length,
              )
            : { x: 0, y: 0, z: 0 },
        );
        return [
          `${shape.id} at (${[at.x, at.y, at.z].map((value) => (value * 1000).toFixed(0)).join(", ")}) mm in ${bone}: ${(gap * 1000).toFixed(2)} mm`,
        ];
      }),
    ),
  );
}
