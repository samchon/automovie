import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Measure a prop's depth along a declared site's local -Y.
 *
 * Scenarios:
 *
 * 1. A centred site on a box reads its half-height, independent of world pose.
 * 2. Turning the site 90 degrees about +Z makes -Y point along the box's +X.
 *    A translated site reads the farther of two boxes along that axis.
 * 3. Empty solids and solids entirely above the site read zero. An unknown
 *    site refuses on the site axis with the declared alternatives.
 *
 */
export async function test_motions_authoring_custody_depth(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const turn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
  const shape: IAutoMoviePhysicalShapeBox = {
    kind: "box",
    id: "body",
    material: "wood",
    transform: { position: origin, rotation: identity },
    halfExtents: { x: 0.12, y: 0.18, z: 0.08 },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame: { position: { x: 4, y: 2, z: -3 }, rotation: turn },
    points: {},
    affordances: [
      site("wear", origin, identity),
      site("side", { x: 0.05, y: 0, z: 0 }, turn),
      site("clear", { x: 0, y: -0.2, z: 0 }, identity),
    ],
    shapes: [
      shape,
      {
        ...shape,
        id: "appendage",
        transform: { position: { x: 0.4, y: 0, z: 0 }, rotation: identity },
        halfExtents: { x: 0.03, y: 0.03, z: 0.03 },
      },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop, { ...prop, subject: "empty", shapes: [] }] },
  );
  TestValidator.predicate(
    "the centred site's depth is the box's half-height",
    nclose(
      AutoMovieMotionHumanCustody.depth(context, { prop: "box", site: "wear" }),
      0.18,
    ),
  );
  TestValidator.predicate(
    "the turned site's depth includes the offset and the farther solid",
    nclose(
      AutoMovieMotionHumanCustody.depth(context, { prop: "box", site: "side" }),
      0.38,
    ),
  );
  TestValidator.equals(
    "no solids along -Y gives zero",
    [
      AutoMovieMotionHumanCustody.depth(context, { prop: "box", site: "clear" }),
      AutoMovieMotionHumanCustody.depth(context, {
        prop: "empty",
        site: "wear",
      }),
    ],
    [0, 0],
  );
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.depth(context, { prop: "box", site: "missing" }),
  );
  TestValidator.predicate(
    "an unknown site identifies the failed axis and available sites",
    refusal?.kind === "affordance" &&
      refusal.axis === "site" &&
      refusal.feasible?.kind === "alternatives" &&
      refusal.feasible.values.join(",") === "wear,side,clear",
  );

  function site(
    id: string,
    translation: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieAffordance {
    return {
      id,
      kind: "surface",
      frame: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
    };
  }
}
