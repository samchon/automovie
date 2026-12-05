import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanScene, IAutoMovieMotionHumanHandrimStroke, AutoMovieHumanSide, IAutoMovieMotionHumanPropReader, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanTravelDoorWayWay } from "../IHumanTravelDoorWayWay";
import { prepareHumanTravelDoorWay } from "../prepareHumanTravelDoorWay";

/**
 * Refuses a wheelchair doorway the pushing hands, rim sites or chair width cannot pass.
 */
export function admitDoorway(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
  through: string,
  aperture: string | undefined,
  margin: number,
  stroke: IAutoMovieMotionHumanHandrimStroke,
): void {
  const pushing: readonly AutoMovieHumanSide[] =
    stroke.hand === undefined ? ["left", "right"] : [stroke.hand];
  for (const side of pushing)
    if (context.entry.holds[side] !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "hand",
        value: side,
        reason: `the ${side} hand holds ${context.entry.holds[side]}, so it cannot push its rim`,
        fix: "stroke with the free hand alone, or set the held prop down first",
      });
  const chair: IAutoMovieMotionHumanPropReader = context.prop(stroke.on);
  const left: IAutoMovieRigidTransform | undefined = chair.prepareSite?.(
    stroke.rims.left,
  )(context.offset);
  const right: IAutoMovieRigidTransform | undefined = chair.prepareSite?.(
    stroke.rims.right,
  )(context.offset);
  if (left === undefined || right === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "rims",
      value: stroke.on,
      reason: `${stroke.on} names no rim sites ${stroke.rims.left} and ${stroke.rims.right}`,
      fix: "stage a manual wheelchair with both handrim affordances",
    });
  const way: IHumanTravelDoorWayWay = prepareHumanTravelDoorWay(
    context.obstacles(),
    { through, ...(aperture === undefined ? {} : { aperture }) },
  )(context.entry.posture.root);
  const span: number = AutoMovieEngineVector3.distance(
    left.position,
    right.position,
  );
  const needed: number =
    span + 2 * (context.body.measure.forearmRadius + margin);
  if (way.opening.width < needed)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "aperture",
      value: way.opening.id,
      feasible: { kind: "range", minimum: needed, maximum: null, unit: "m" },
      reason: `the ${way.opening.width.toFixed(3)} m opening is narrower than the ${needed.toFixed(3)} m the chair's rims and pushing hands sweep`,
      fix: "widen or fully open the doorway, or route the chair through another opening",
    });
}
