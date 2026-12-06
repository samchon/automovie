import { AutoMovieArchetypeDinghy } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The dinghy projects rigid steering contacts while its mainsheet stays seated.
 *
 * Scenarios:
 *
 * 1. Moving the rudder and extension returns the same pivot and tiller as the
 *    complete posed dinghy.
 * 2. A moved sail or sheet calls for full posing. The held tail always takes its
 *    axis from the posed line between the block and the hand.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the rigid steering chain and the sheet whose held direction is set by a span.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the public site reader and the full articulation of one model at two admitted states.
 * @evidence contracts/development/testing.md#independent-expectations The complete pose gives the steering frames, and the visible line from block to hand gives the held tail's axis.
 */
export function test_archetypes_vehicles_dinghy_contact_projection(): void {
  const dinghy = AutoMovieArchetypeDinghy.create();
  const read = dinghy.prepareArticulateSite();
  if (read === undefined) throw new Error("The dinghy has no site reader");
  const steering = { rudder: 22, extensionSwing: -15, extensionLift: 25 };
  const turned = dinghy.articulate(steering);
  const rounding: number = 128 * Number.EPSILON;
  for (const id of ["extensionSwing", "tiller"] as const) {
    const prepared = read(id, steering)?.frame;
    const full = turned.affordance(id).frame;
    TestValidator.predicate(
      `the prepared ${id} has its fully articulated frame`,
      prepared !== undefined &&
        vclose(prepared.translation, full.translation, rounding) &&
        qclose(prepared.rotation, full.rotation, rounding) &&
        vclose(prepared.scale, full.scale, rounding),
    );
  }

  const sheet = { ...steering, boom: 31, sheetSwing: 18, sheetLift: 24 };
  TestValidator.equals(
    "a changed line and a line-bound grip both keep the full pose",
    [read("extensionSwing", sheet), read("mainSheet", steering)],
    [undefined, undefined],
  );
  const trimmed = dinghy.articulate(sheet);
  const grip = trimmed.affordance("mainSheet").frame;
  const block = trimmed.affordance("sheetBlock").frame.translation;
  const axis = AutoMovieEngineQuaternion.rotateVector(grip.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const line = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(grip.translation, block),
  );
  TestValidator.predicate(
    "the held sheet axis follows its actual line",
    Math.abs(AutoMovieEngineVector3.dot(axis, line)) >= 1 - rounding,
  );
}
