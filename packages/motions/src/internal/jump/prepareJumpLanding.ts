import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { STAND_TOE_OUT } from "../foot-support/STAND_TOE_OUT";
import { prepareStandRoot } from "../locomotion/prepareStandRoot";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import type { IJumpLandingLanding } from "./IJumpLandingLanding";
import { JUMP_LANDING_ABSORB_DROP } from "./JUMP_LANDING_ABSORB_DROP";
import { JUMP_LANDING_ABSORB_LEAN } from "./JUMP_LANDING_ABSORB_LEAN";
import { JUMP_LANDING_TOUCH_DROP } from "./JUMP_LANDING_TOUCH_DROP";

/**
 * The landing's places at a destination.
 * Parameter body: The body.
 * Parameter to: The floor point under the destination, its height ignored.
 * Parameter heading: The jump's heading, degrees about +Y.
 * Parameter rise: The landing surface's height, metres.
 * Parameter lean: The upright stand's forward lean, metres.
 * Parameter turned: Whether the footprints receive the flight's fractional yaw.
 * Returns: The reader of the places, by how far behind the footprints' middle
 * the root touches down, metres: the flight's capture offset (jump).
 */
export function prepareJumpLanding(
  body: IAutoMovieMotionHumanBody,
  to: IAutoMovieVector3,
  heading: number,
  rise: number,
  lean: number,
  turned: boolean,
): (back: number) => IJumpLandingLanding {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const l: number = m.hipHeight;
  const frame: IHumanFramePrepared = prepareHumanFrame({
    origin: { ...to, y: 0 },
    yaw: heading,
  });
  const turn: IHumanFramePrepared = prepareHumanFrame({
    origin: { x: 0, y: 0, z: 0 },
    yaw: heading,
  });
  function footprint(
    way: number,
    foot: IAutoMovieVector3,
    out: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: frame.point({
        x: way * Math.abs(foot.x),
        y: m.ankleHeight + rise,
        z: 0,
      }),
      rotation: HumanFootRotation(heading + out, 0),
    };
  }
  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    {
      left: footprint(
        1,
        body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
        STAND_TOE_OUT,
      ),
      right: footprint(
        -1,
        body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
        -STAND_TOE_OUT,
      ),
    };

  // The landing ends in the quiet stance over these feet, so it ends at
  // the root the standing law places there; touchdown and absorption are
  // offsets from that root with its lean taken out.
  const stood: IAutoMovieVector3 = prepareStandRoot(body)(
    { left: feet.left.ankle, right: feet.right.ankle },
    heading,
  );
  function offset(local: IAutoMovieVector3): IAutoMovieVector3 {
    const d: IAutoMovieVector3 = turn.point(local);
    return { x: stood.x + d.x, y: stood.y + d.y, z: stood.z + d.z };
  }
  const absorbed: IAutoMovieVector3 = offset({
    x: 0,
    y: -JUMP_LANDING_ABSORB_DROP * l,
    z: turned ? -lean : (JUMP_LANDING_ABSORB_LEAN - 1) * lean,
  });
  return (back: number): IJumpLandingLanding => ({
    feet,
    touched: offset({
      x: 0,
      y: -JUMP_LANDING_TOUCH_DROP * l,
      z: -back - lean,
    }),
    stood,
    absorbed,
  });
}
