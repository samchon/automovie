import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSwipeTouchscreen,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ISwipeTouchscreenScreen } from "./ISwipeTouchscreenScreen";

/**
 * A swipe's screen in the world at the action's start (`swipeTouchscreen`): the
 * named surface affordance of a stationary fixture, unscaled and of positive
 * width, its centre, the stroke's two ends at the authored shares of its width
 * along its local X, its outward normal (local Y) and its forward (local Z).
 * Parameter read: The prop's reader.
 * Parameter params: The swipe's prop, screen and two shares of the width.
 * Parameter start: The action's film start, seconds.
 * Returns: The screen's world geometry.
 * On a share outside [-0.5, 0.5], two equal shares, or a
 * screen that is not an unscaled rigid surface of positive width on a fixed,
 * unmoving, unworn and unmounted prop.
 */
export function swipeTouchscreenScreen(
  read: Pick<IAutoMovieMotionHumanPropReader, "prop" | "frame">,
  params: Pick<
    IAutoMovieMotionHumanSwipeTouchscreen,
    "prop" | "screen" | "from" | "to"
  >,
  start: number,
): ISwipeTouchscreenScreen {
  const from: number = AutoMovieMotionHumanRefusal.Bound.within(
    "from",
    params.from,
    -0.5,
    0.5,
  );
  const to: number = AutoMovieMotionHumanRefusal.Bound.within(
    "to",
    params.to,
    -0.5,
    0.5,
  );
  AutoMovieMotionHumanRefusal.Bound.above(
    "swipe distance",
    Math.abs(from - to),
    0,
    "width",
  );
  const screen: IAutoMovieAffordance | undefined = read.prop.affordances?.find(
    (a: IAutoMovieAffordance): boolean => a.id === params.screen,
  );
  if (
    screen?.kind !== "surface" ||
    screen.width === undefined ||
    screen.width <= 0 ||
    screen.rides !== undefined ||
    screen.frame.scale.x !== 1 ||
    screen.frame.scale.y !== 1 ||
    screen.frame.scale.z !== 1 ||
    read.prop.fixed !== true ||
    read.prop.motion !== undefined ||
    read.prop.soft !== undefined ||
    read.prop.worn !== undefined ||
    read.prop.mounted !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "screen",
      value: `${params.prop}.${params.screen}`,
      reason:
        "a swipe needs a stationary fixture with an unscaled rigid surface of positive width",
      fix: "stage a fixed touchscreen with a unit-scale surface affordance and width",
    });
  const width: number = screen.width;
  const frame: IAutoMovieRigidTransform = read.frame(start);
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    frame.rotation,
    screen.frame.rotation,
  );
  const center: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame)(screen.frame.translation);
  const screenPoint: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint({ position: center, rotation });
  function site(share: number): IAutoMovieVector3 {
    return screenPoint({ x: share * width, y: 0, z: 0 });
  }
  return {
    center,
    first: site(from),
    last: site(to),
    normal: AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
    forward: AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
  };
}
