import { AutoMovieEngineRomTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanDrinkingArmNearer } from "./humanDrinkingArmNearer";
import { humanDrinkingArmRefused } from "./humanDrinkingArmRefused";
import { prepareHumanDrinkingArmRead } from "./prepareHumanDrinkingArmRead";
import { humanDrinkingLeanLeast } from "./humanDrinkingLeanLeast";
import { humanDrinkingLeanMisses } from "./humanDrinkingLeanMisses";
import type { IHumanDrinkingLeanMisses } from "./IHumanDrinkingLeanMisses";
import { humanTouchEffectorAxis } from "./humanTouchEffectorAxis";
import { humanTouchEffectorLocal } from "./humanTouchEffectorLocal";
import { humanTouchLaidRest } from "./humanTouchLaidRest";
import { HUMAN_TOUCH_UPRIGHT_SPAN } from "./HUMAN_TOUCH_UPRIGHT_SPAN";
import { humanTouchUprightFacings } from "./humanTouchUprightFacings";
import { motionHumanDrinkingPool } from "./motionHumanDrinkingPool";
import type { IHumanDrinkingPool } from "./IHumanDrinkingPool";
import { HUMAN_TOUCH_DRINK_LEAN_STEP } from "./HUMAN_TOUCH_DRINK_LEAN_STEP";
import { HUMAN_TOUCH_DRINK_LEAN } from "./HUMAN_TOUCH_DRINK_LEAN";
import { humanTouchDrinkHolds } from "./humanTouchDrinkHolds";

/*
 * The facing and the lean the arm brings the vessel at: the least lean toward
 * the face, in `LEAN_STEP` degrees up to `LEAN`, at which a candidate
 * facing's fitted arm drinks (`admitted`), with the facing whose hand meets
 * the vessel's axis best. Leans are tried every `COARSE` degrees, then every
 * `LEAN_STEP` inside the first bracket that admits one, which returns the
 * least admitting lean when admission holds at every lean above the least
 * one: the elbow drops as the vessel leans toward the face, so a lean that
 * admits an arm is not followed by a greater one that does not, within a
 * bracket. Held exactly upright at the lips the vessel asked the elbow up to
 * the shoulder's height with the forearm at its turn's end, whatever its turn
 * about its axis: a drinker tilts the glass at the lips.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The hand.
 * Parameter effector: The effector, whose along direction is the vessel's axis.
 * Parameter place: The region.
 * Parameter hint: The elbow's hint each candidate starts from, world; moved into
 * the drinking range where it lies outside
 * (`AutoMovieMotionHumanDrinkingSwivel`).
 * Parameter after: Where the vessel is held while the drinker drinks; the arrival
 * alone when absent.
 * Parameter pool: The preparation a search over several sides of a vessel's rim
 * shares (`handToFaceVessel`), whose nearest arm then spans every side
 * tried; this search's own when absent.
 * Returns: The facing, the lean, the tilt and the elbow's hint the arm was
 * admitted with.
 * When no lean up to `LEAN` and no facing holds a
 * drinking arm.
 */
export function humanTouchDrinkDrinking(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  after?: IAutoMovieMotionHumanTouchDrink.IAfter,
  pool: IHumanDrinkingPool = motionHumanDrinkingPool(
    body,
    posture,
    side,
  ),
): IAutoMovieMotionHumanTouchDrink.IDrink {
  const level: number = Math.hypot(place.normal.x, place.normal.z);
  if (level <= 1e-6)
    return { facing: place.normal, lean: 0, tilt: 0, bend: hint };
  const missed: IHumanDrinkingLeanMisses =
    humanDrinkingLeanMisses();
  const found: IAutoMovieMotionHumanTouchDrink.IDrink | undefined =
    humanDrinkingLeanLeast(
      (lean: number): IAutoMovieMotionHumanTouchDrink.IDrink | undefined => {
        missed.begin();
        return trial(
          body,
          posture,
          side,
          effector,
          place,
          hint,
          lean,
          (arm: IAutoMovieMotionHumanDrinkingArm.IArm, at: string): void => {
            pool.nearest = humanDrinkingArmNearer(
              pool.nearest,
              arm,
              at,
              HUMAN_TOUCH_DRINK_LEAN_STEP,
            );
            missed.see(arm);
          },
          after,
          pool.read,
          pool.bounds,
          pool.span,
          pool.admits(),
        );
      },
      missed.least,
    );
  if (found !== undefined) return found;
  throw humanDrinkingArmRefused(
    side,
    `up to ${HUMAN_TOUCH_DRINK_LEAN} degrees and no turn of it within ${pool.span} degrees either way of head on${pool.sides > 1 ? ` on any of the ${pool.sides} sides of its rim` : ""}`,
    pool.nearest,
  );
}

/*
 * One lean of `drinking`'s search (`admitted`), each screened arm shown to
 * `seen` with where it was tried.
 */
function trial(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  lean: number,
  seen: (arm: IAutoMovieMotionHumanDrinkingArm.IArm, at: string) => void,
  after?: IAutoMovieMotionHumanTouchDrink.IAfter,
  read: ReturnType<
    typeof prepareHumanDrinkingArmRead
  > = prepareHumanDrinkingArmRead(body, side),
  bounds?: () => (point: IAutoMovieVector3, hint: IAutoMovieVector3) => IAutoMovieVector3,
  span: number = HUMAN_TOUCH_UPRIGHT_SPAN,
  admits?: (point: IAutoMovieVector3) => boolean,
): IAutoMovieMotionHumanTouchDrink.IDrink | undefined {
  const level: number = Math.hypot(place.normal.x, place.normal.z);
  // The vessel's axis in the hand: the effector's along axis, which an
  // upright lay stands on the leaned axis.
  const axis: IAutoMovieVector3 = humanTouchEffectorLocal(
    body,
    side,
    effector,
  ).forward;

  // The vessel's axis read on the hand's anatomical axes, for the refusal.
  function anatomy(name: "fingers" | "palm" | "thumb"): string {
    return AutoMovieEngineVector3.dot(
      axis,
      humanTouchEffectorAxis(side, name),
    ).toFixed(2);
  }

  // Each facing's arm is hinted inside the drinking range: the hint moved
  // to the nearest swivel whose shoulder lies in it, kept where it does
  // (`AutoMovieMotionHumanDrinkingSwivel`); the drinking phase keeps it.
  const bound: (point: IAutoMovieVector3, hint: IAutoMovieVector3) => IAutoMovieVector3 =
    (bounds ?? motionHumanDrinkingPool(body, posture, side).bounds)();
  function laid(
    facing: IAutoMovieVector3,
    on: IAutoMovieMotionHumanPosture,
    at: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
    bend: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal {
    return humanTouchLaidRest(
      body,
      on,
      side,
      effector,
      at,
      "up",
      bend,
      "upright",
      facing,
      undefined,
      undefined,
      lean,
    );
  }
  let best: IAutoMovieVector3 | undefined;
  let selected: IAutoMovieHumanLimbGoal | undefined;
  let reference: IAutoMovieHumanLimbReference | undefined;
  let tilt: number = Infinity;
  for (const facing of humanTouchUprightFacings(
    place.normal,
    level,
    span,
    side,
  )) {
    // A wrist no reaching elbow in the drinking range can place is
    // refused before any fit (`AutoMovieMotionHumanSwivelBound.admits`).
    const wrist: IAutoMovieHumanLimbGoal = laid(facing, posture, place, hint);
    if (admits !== undefined && !admits(wrist.point)) continue;
    const candidate: IAutoMovieHumanLimbGoal = {
      ...wrist,
      bend: bound(wrist.point, hint),
    };
    function improves(arm: IAutoMovieMotionHumanDrinkingArm.IArm): boolean {
      return humanTouchDrinkHolds(arm) && arm.tilt < tilt - AutoMovieEngineRomTolerance;
    }
    const arm: ReturnType<typeof read> = read(
      posture,
      candidate,
      false,
      axis,
      improves,
    );
    seen(
      arm,
      `at a lean of ${lean} degrees facing (${facing.x.toFixed(2)}, ${facing.z.toFixed(2)}) with the vessel's axis (fingers ${anatomy("fingers")}, palm ${anatomy("palm")}, thumb ${anatomy("thumb")}) in the hand`,
    );
    // Two tilts within the joints' tolerance (the resolution a fit meets
    // a rotation to) are one, so a rounding-sized difference between a
    // hand's fit and its mirror's never chooses another facing.
    if (improves(arm)) {
      tilt = arm.tilt;
      best = facing;
      selected = candidate;
      reference = arm.reference;
    }

    // A tilt is an angle, never below 0, and a later facing replaces the
    // best only below it by the tolerance, so none can replace a tilt
    // within it of 0.
    if (tilt <= AutoMovieEngineRomTolerance) break;
  }
  if (best === undefined || selected === undefined) return undefined;
  const shown: IAutoMovieMotionHumanDrinkingArm.IArm = read(
    posture,
    reference === undefined ? selected : { ...selected, reference },
    reference === undefined,
    axis,
  );
  // In the drinking phase the hand keeps the facing and the lean while
  // the region moves with the head.
  return humanTouchDrinkHolds(shown) &&
    (after === undefined ||
      read(
        after.posture,
        laid(best, after.posture, after.place, selected.bend),
        true,
        axis,
      ).tilt <= HUMAN_TOUCH_DRINK_LEAN_STEP)
    ? { facing: best, lean, tilt: shown.tilt, bend: selected.bend }
    : undefined;
}
