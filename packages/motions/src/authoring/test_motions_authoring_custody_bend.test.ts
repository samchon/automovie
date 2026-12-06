import { AutoMovieArchetypeVaultingPole } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A hinged pole bends without changing the length of its links.
 *
 * Scenarios:
 *
 * 1. A shortened grip-to-plant chord bends a stock pole and pins its
 *    articulated tip throughout the window.
 * 2. A plant farther away than the grip's material length refuses on reach.
 */
export async function test_motions_authoring_custody_bend(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const model = AutoMovieArchetypeVaultingPole.create();
  const top = model.affordance("topGrip").frame.translation.y + 0.05;
  const wrist = body.poseResolution.resolveMap(
    standing.entry.pose,
  )[AutoMovieEngineBoneIndex.rightHand]!;
  const grip: IAutoMovieRigidTransform = {
    position: AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(standing.entry.pose).point,
    rotation: wrist.worldRotation,
  };
  const pole = AutoMovieMotionHumanObject.prop("pole", model, {
    at: { ...grip.position, y: grip.position.y - top },
    yaw: 0,
  });
  const context = motionActionContext(
    body,
    {},
    {
      props: [pole],
      holds: { right: pole.subject },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 0.4, fixed: true },
      { name: "bend", length: 0.6, fixed: true },
    ],
  });
  const plant: IAutoMovieRigidTransform = {
    position: { ...grip.position, y: grip.position.y - top * 0.96 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const props = {
    phases,
    prop: pole.subject,
    side: "right",
    start: "bend",
    end: "end",
    plant: { type: "world", transform: plant },
  } as const;
  const part = AutoMovieMotionHumanCustody.bend(context, props);
  const state = Object.fromEntries(part.drives.map(({ articulation, travel }) =>
    [articulation, travel.coefficients[0]!],
  ));
  assert.ok(Object.values(state).some((value) => value > 0));
  const posed = pole.articulate!(state);
  const tip = posed.affordances.find(
    ({ id }) => id === "tip",
  )!.frame.translation;
  const chain = [
    tip,
    ...model.affordances
      .filter(({ kind, frame }) => kind === "hinge" && frame.translation.y < top)
      .sort((a, b) => a.frame.translation.y - b.frame.translation.y)
      .map(({ id }) => posed.affordances.find((site) => site.id === id)!.frame.translation),
    { x: 0, y: top, z: 0 },
  ];
  const arc: number = chain.slice(1).reduce(
    (sum, point, i) => sum + AutoMovieEngineVector3.distance(chain[i]!, point),
    0,
  );
  assert.ok(Math.abs(arc - top) <= AutoMovieEngineFilmTolerance.SITE);
  const kept = AutoMovieEngineRigidTransform.prepareRelative(grip)(pole.frame);
  for (const ratio of [0.8, 0.4, 1, 0.8]) {
    const shift = part.contacts[0]!.inHand!(ratio, grip);
    const moved = AutoMovieEngineRigidTransform.prepareCompose(grip)(
      AutoMovieEngineRigidTransform.prepareCompose(shift)(kept),
    );
    const point = AutoMovieEngineRigidTransform.preparePoint(moved);
    assert.ok(
      AutoMovieEngineVector3.distance(point(tip), plant.position) <= AutoMovieEngineFilmTolerance.SITE,
    );
    assert.ok(
      AutoMovieEngineVector3.distance(point({ x: 0, y: top, z: 0 }), grip.position) <= AutoMovieEngineFilmTolerance.SITE,
    );
  }
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.bend(context, {
      ...props,
      plant: {
        type: "world",
        transform: {
          ...plant,
          position: { ...plant.position, y: plant.position.y - 10 },
        },
      },
    }),
  );
  assert.ok(refused?.kind === "reach" && refused.axis === "plant");
}
