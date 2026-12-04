import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import { STAND_TOE_OUT } from "../locomotion/STAND_TOE_OUT";
import { prepareStandRoot } from "../locomotion/prepareStandRoot";

export namespace jumpLanding {
  /*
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
      y: -ABSORB_DROP * l,
      z: turned ? -lean : (ABSORB_LEAN - 1) * lean,
    });
    return (back: number): IJumpLandingLanding => ({
      feet,
      touched: offset({
        x: 0,
        y: -TOUCH_DROP * l,
        z: -back - lean,
      }),
      stood,
      absorbed,
    });
  }

  /*
   * Where a jump comes down, at the height of what it lands on (the floor's 0, a
   * box's top, a step's): both feet flat on footprints at the destination, at the
   * body's rest separation and turned out by the stance angle, and the root's
   * three places of the landing: stood upright as the standing law places a root
   * over those feet, touched down 0.03 hip heights below that and back of the
   * feet by the flight's capture offset (jump: its speed over the pendulum
   * frequency, so the extrapolated centre lands over the feet), and absorbed 0.12
   * below it.
   */

  /*
   * The landing's places.
   */
  export interface IJumpLandingLanding {
    /*
     * Each foot flat on its footprint, world metres.
     */
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

    /*
     * The root at touchdown, world metres.
     */
    touched: IAutoMovieVector3;

    /*
     * The root absorbed, world metres.
     */
    absorbed: IAutoMovieVector3;

    /*
     * The root stood upright, world metres.
     */
    stood: IAutoMovieVector3;
  }

  /*
   * How far below the standing root the root touches down, hip heights
   * (provisional).
   */
  const TOUCH_DROP: number = 0.03;

  /*
   * How far below the standing root the absorption bottoms out, hip heights
   * (provisional).
   */
  const ABSORB_DROP: number = 0.12;

  /*
   * Share of upright lean reached at the ordinary landing's absorption bottom
   * (provisional).
   */
  const ABSORB_LEAN: number = 0.3;
}
