import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieMotionHumanBase } from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * `AutoMovieMotionHumanBase.route` measured from a stated `stance` is the walk
 * the gait law steps from that stance, whatever the act was entered in: an act
 * that stands before it walks (a helped person risen from a chair) times its
 * steps as if it had been entered standing there.
 *
 * On a trained m-average performer, the stance is a quiet stand 1.2 m from the
 * origin facing 90 degrees, and the route a 1.5 m walk from there to a frame
 * turned a further 40 degrees.
 *
 * Scenarios:
 *
 * 1. Measured from the stance, by a performer entered standing at the origin
 *    facing +Z, the route takes the seconds, steps and last footfall it takes
 *    for a performer entered in that stance with no `stance` given, to binary64
 *    rounding.
 * 2. The entry no longer matters: measured from the stance by a performer entered
 *    3 m away facing the other way, the route measures the same.
 */
export async function test_motions_authoring_base_route_stance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stance: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
    {
      at: { x: 1.2, y: 0, z: 0 },
      yaw: 90,
    },
  ).entry.posture;
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      // At 90 degrees, 1.47 m forward is +X and 0.3 m left is -Z.
      position: { x: 2.67, y: 0, z: -0.3 },
      rotation: turn(130),
    },
  };
  const reference: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(
      motionActionContext(body, {}, { posture: stance }),
      { target },
    );
  function measured(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanBase.IRouted {
    return AutoMovieMotionHumanBase.route(context, { target, stance });
  }
  function same(
    title: string,
    routed: IAutoMovieMotionHumanBase.IRouted,
  ): void {
    assert.ok(
      nclose(routed.duration, reference.duration, 1e-9) &&
    routed.steps === reference.steps &&
    nclose(routed.lastFootfall, reference.lastFootfall, 1e-9),
      `${title}: ${routed.duration} s and ${routed.steps} steps against ${reference.duration} s and ${reference.steps}`,
    );
  }

  // 1. Entered standing at the origin facing +Z.
  same("entered at the origin", measured(motionActionContext(body, {})));

  // 2. Entered 3 m away facing the other way.
  same(
    "entered elsewhere",
    measured(
      motionActionContext(body, {}, { at: { x: -3, y: 0, z: 1 }, yaw: 180 }),
    ),
  );
}
