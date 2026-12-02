import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanRangeLimit } from "../../compose/internal/humanRangeLimit";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";

/*
 * A kneel's foot turned toes down by a share of any excess of its ankle's
 * dorsiflexion over what a weightless ankle reaches
 * (`AutoMovieEngineAnkleDorsiflexion.unloaded`), the excess read on the knee the fit will
 * place: the two-link knee in the plane of the hip, the ankle and the goal's
 * own bend point. The foot turns about its toes' joint while the toes extend by
 * the turn, up to their range, so the toe pads keep where they lie: a foot in
 * the air turns without dropping its toes, and a tucked foot rolls its ankle
 * over the toe pads it bears on.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter pole: The leg's pole: the direction its knee bends toward, the body's
 * forward.
 * Parameter hip: The leg's hip joint, world metres.
 * Parameter goal: The leg goal, its foot turned by `rotation`.
 * Parameter toes: The toes' extension the foot has, degrees.
 * Parameter weight: The share of the excess turned, 0 to 1.
 * Returns: The goal and the toes' extension, turned when they must be;
 * unchanged otherwise.
 */
export function prepareKneelLiftedFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  hip: IAutoMovieVector3,
  goal: IAutoMovieHumanLimbGoal,
  toes: number,
  weight: number,
  pole: IAutoMovieVector3,
) => kneelLiftedFoot.IFoot {
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  // The toes' range of extension, the same at every call.
  const limit: number | null = prepareHumanRangeLimit(`${side}Toes`)(
    "flexion",
  );
  return (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
    toes: number,
    weight: number,
    pole: IAutoMovieVector3,
  ): kneelLiftedFoot.IFoot => {
    const kept: kneelLiftedFoot.IFoot = { goal, toes };
    if (goal.rotation === undefined || weight <= 0) return kept;
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      hip,
    );
    const d: number = Math.max(1e-9, AutoMovieEngineVector3.length(reach));
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(reach, 1 / d);
    function across(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(point, u)),
      );
    }
    // The knee lies on the side of the hip-to-ankle line its bend point does,
    // never behind it: a knee bends forward, the leg's own pole. Where the bend
    // point falls near the line (a knee coming down under its hip) its side is
    // undetermined, so the pole decides, as the leg's fit does.
    const bend: IAutoMovieVector3 = across(
      AutoMovieEngineVector3.subtract(goal.bend, hip),
    );
    const ahead: IAutoMovieVector3 = across(pole);
    const off: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(bend) > SIDE * d &&
      AutoMovieEngineVector3.dot(bend, ahead) > 0
        ? bend
        : ahead;
    if (AutoMovieEngineVector3.length(off) < 1e-9) return kept;
    const a: number = Math.min(
      thigh,
      (thigh * thigh - shank * shank + d * d) / (2 * d),
    );
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      hip,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(u, a),
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(off),
          Math.sqrt(Math.max(0, thigh * thigh - a * a)),
        ),
      ),
    );
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      goal.rotation,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      goal.rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    const leg: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      knee,
      goal.point,
    );
    const lean: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(leg, forward),
        AutoMovieEngineVector3.dot(leg, up),
      ) *
        180) /
      Math.PI;
    const excess: number =
      lean - (AutoMovieEngineAnkleDorsiflexion.unloaded - MARGIN);
    if (excess <= 0) return kept;
    // The toes extend by the turn up to their range, the foot turning about
    // the toes' joint; past their range the toes turn with the foot about
    // their pads' tip, which stays.
    const range: number = limit ?? toes;
    const turn: number = excess * weight;
    const extend: number = Math.min(turn, Math.max(0, range - toes));
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, forward);
    const turning: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    function about(
      foot: IAutoMovieHumanLimbGoal,
      pivot: kneelLiftedFoot.Pivot,
      angle: number,
      bent: number,
    ): IAutoMovieHumanLimbGoal {
      if (angle <= 0) return foot;
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        turning(angle),
        foot.rotation!,
      );
      const point: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
        prepareHumanFootPoint(body, side, pivot)(bent);
      const held: IAutoMovieVector3 = point({
        ankle: foot.point,
        rotation: foot.rotation!,
      });
      const moved: IAutoMovieVector3 = point({ ankle: foot.point, rotation });
      return {
        ...foot,
        point: AutoMovieEngineVector3.add(
          foot.point,
          AutoMovieEngineVector3.subtract(held, moved),
        ),
        rotation,
      };
    }
    return {
      goal: about(
        about(goal, "mtp", extend, toes),
        "toe",
        turn - extend,
        toes + extend,
      ),
      toes: toes + extend,
    };
  };
}

/*
 * Companion types of kneelLiftedFoot.
 */
export namespace kneelLiftedFoot {
  /*
   * A turned foot: its leg goal and its toes' extension, degrees.
   */
  export interface IFoot {
    /*
     * The leg goal.
     */
    goal: IAutoMovieHumanLimbGoal;

    /*
     * The toes' extension, degrees.
     */
    toes: number;
  }

  /*
   * A foot point the turn keeps in place.
   */
  export type Pivot = IAutoMovieMotionHumanFoot.Point;
}

/*
 * How far off the hip-to-ankle line a bend point must lie to name the knee's
 * side, as a share of that line (provisional: a hundredth).
 */
const SIDE: number = 0.01;

/*
 * How far short of the unloaded limit the reading keeps a weightless ankle,
 * degrees: the closed-form knee and the fitted one differ by a few degrees
 * where the pelvis turns (provisional, as `unloadedFoot`'s).
 */
const MARGIN: number = 3;
