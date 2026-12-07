import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionHumanSit,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { span } from "./span";

/**
 * A seated ride on a runner sled: the sit follows the sled's authored trajectory
 * as its carrier. The deck must hold the seated hips, and each gripping hand
 * must be free and rests on the sled's `leftRail` or `rightRail`.
 */
export function sledRide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISledRide>,
): IAutoMovieMotionHumanPrepared {
  const { deck, grip, ...seated }: IAutoMovieMotionHumanScene.ISledRide =
    context.params;
  const carrier: string | undefined = seated.seat.carrier;
  if (carrier === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "seat",
      value: null,
      reason:
        "a sled ride sits on the moving sled, so its seat names the sled as its carrier",
      fix: "build the seat with the sled's subject as its carrier",
    });
  const sled: IAutoMovieMotionHumanPropReader = context.prop(carrier);
  const surface: IAutoMovieAffordance | undefined =
    sled.prop.affordances?.find(
      (site: IAutoMovieAffordance): boolean => site.id === deck,
    );
  const hips: number =
    2 *
    (context.body.measure.hipHalfWidth +
      context.body.measure.thighRadius);
  const across: number = surface === undefined ? 0 : span(surface);
  if (surface === undefined || across < hips)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "deck",
      value: deck,
      feasible: {
        kind: "range",
        minimum: hips,
        maximum: null,
        unit: "m",
      },
      reason:
        surface === undefined
          ? `${carrier} has no surface ${deck} to sit on`
          : `the ${across.toFixed(3)} m deck is narrower than the ${hips.toFixed(3)} m seated hips`,
      fix: "seat the rider on a sled deck at least as wide as the seated hips",
    });
  const armrests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> =
    {};
  for (const side of grip ?? []) {
    if (context.entry.holds[side] !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "grip",
        value: side,
        reason: `the ${side} hand holds ${context.entry.holds[side]}, so it cannot hold the sled`,
        fix: "grip with the free hand, or set the held prop down first",
      });
    const rail: IAutoMovieRigidTransform | undefined = sled.prepareSite?.(
      `${side}Rail`,
    )(context.offset);
    if (rail === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "grip",
        value: `${side}Rail`,
        reason: `${carrier} has no ${side}Rail for the ${side} hand`,
        fix: "give the sled side rail affordances, or ride without gripping",
      });
    armrests[side] = rail.position;
  }
  const params: IAutoMovieMotionHumanSit.IParams =
    Object.keys(armrests).length === 0
      ? seated
      : { ...seated, seat: { ...seated.seat, armrests } };
  return AutoMovieMotionHumanEveryday.sit({ ...context, params });
}
