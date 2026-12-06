import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../foot-support/prepareHumanFootPivot";
import type { IRunStancePlanProps } from "./IRunStancePlanProps";
import type { IRunStancePlane } from "./IRunStancePlane";
import type { IRunStanceStance } from "./IRunStanceStance";
import type { IRunToeOffCrossing } from "./IRunToeOffCrossing";
import { RUN_STANCE_BRACKET } from "./RUN_STANCE_BRACKET";
import { RUN_STANCE_CONTACT } from "./RUN_STANCE_CONTACT";
import { RUN_STANCE_COSINE_ROUNDING } from "./RUN_STANCE_COSINE_ROUNDING";
import { RUN_STANCE_MIDDLE } from "./RUN_STANCE_MIDDLE";
import { pointDistance } from "./pointDistance";
import { solveRunToeOffCrossing } from "./solveRunToeOffCrossing";
import { WALK_FOOT_STANCE_STRIKE } from "../walk-foot-contacts/WALK_FOOT_STANCE_STRIKE";
import { WALK_LEG_ROCKER } from "./WALK_LEG_ROCKER";
import { WALK_STEP_FOOT_PUSH } from "./WALK_STEP_FOOT_PUSH";
import { prepareWalkLegHeelRise } from "./prepareWalkLegHeelRise";

/**
 * A cruising stance of a gait with a flight.
 * @param body The body.
 * @returns The oscillation and the push, by the cruising step in metres, the
 * swing in step periods, how far ahead of the pelvis the landing ankle lies in
 * steps, how far ahead of the ankle the middle of the contact lies in metres,
 * and how far the heel is held up through stance, degrees (0 for a heel
 * strike).
 */
export function preparePlanRunStance(
  body: IAutoMovieMotionHumanBody,
): (props: IRunStancePlanProps) => IRunStanceStance {
  const hip: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const knee: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!;
  const ankle: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const thigh: number = pointDistance(hip, knee);
  const shank: number = pointDistance(knee, ankle);
  const thighSquared: number = thigh * thigh;
  const shankSquared: number = shank * shank;
  const twiceProduct: number = 2 * thigh * shank;
  function leg(flexion: number): number {
    return Math.sqrt(
      thighSquared +
        shankSquared +
        twiceProduct * Math.cos((flexion * Math.PI) / 180),
    );
  }
  const heel: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "left",
    "heel",
  )();
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "left",
    "mtp",
  )();

  // The ankle about a point fixed on the floor, the foot pitched toes-up by
  // `degrees`: its height over the floor and how far ahead of the point.
  function prepareAbout(
    point: IAutoMovieVector3,
  ): (degrees: number) => IRunStancePlane {
    const z: number = -point.z;
    const y: number = -point.y;
    const height: number = point.y - heel.y;
    return (degrees: number): IRunStancePlane => {
      const r: number = (degrees * Math.PI) / 180;
      const cosine: number = Math.cos(r);
      const sine: number = Math.sin(r);
      return {
        z: z * cosine - y * sine,
        y: height + (z * sine + y * cosine),
      };
    };
  }
  const aboutHeel: (degrees: number) => IRunStancePlane = prepareAbout(heel);
  const aboutMtp: (degrees: number) => IRunStancePlane = prepareAbout(mtp);
  const contact: number = leg(RUN_STANCE_CONTACT);
  const bracket: number = leg(RUN_STANCE_BRACKET);
  const middleCosine: number = Math.cos((RUN_STANCE_MIDDLE * Math.PI) / 180);
  const rise: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, "left");
  const pivotOf: ReturnType<typeof prepareHumanFootPivot> =
    prepareHumanFootPivot(body, "left", "mtp");
  const l: number = body.measure.hipHeight;
  return (props: IRunStancePlanProps): IRunStanceStance => {
    const above: number = -heel.y;

  // Contact: the ankle `front` steps ahead of the pelvis when flat, struck
  // on the heel, or on the ball with the heel held up `heels` degrees.
    const struck: IRunStancePlane =
    props.heels > 0
      ? aboutMtp(-props.heels)
      : aboutHeel(WALK_FOOT_STANCE_STRIKE);
    const ahead: number =
    props.front * props.stride + (props.heels > 0 ? mtp.z : heel.z) + struck.z;
    const landing: number =
    struck.y + Math.sqrt(Math.max(0, contact * contact - ahead * ahead));
  // Mid-stance: the hip over the middle of the contact, the foot on its
  // footprint with its heel risen as far as the ankle's dorsal room asks
  // (`walkLeg.heelRise`), at the height that bends the knee `MIDDLE`.
    const flat: IAutoMovieVector3 = {
      x: ankle.x,
      y: above,
      z: ankle.z - props.lead,
    };
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(flat, mtp);
    const rocker: (
    hip: IAutoMovieVector3,
    pitch: number,
    dorsalAt?: number,
  ) => number = rise(ball, 0, WALK_LEG_ROCKER);
    const pivot: (
    pitch: number,
    contact?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement = pivotOf(ball, 0);
    // Whether the knee bends past `MIDDLE` at a hip height. The bend falls as
    // its cosine rises, so the cosine is compared with `MIDDLE`'s; only within
    // the rounding of the inverse cosine is the angle itself compared, so
    // every verdict is the angle test's.
    function bent(height: number): boolean {
      const at: IAutoMovieVector3 = { x: hip.x, y: height, z: ankle.z };
      const pitch: number = rocker(at, -props.heels);
      const d: number = pointDistance(at, pivot(pitch).ankle);
      const cosine: number = Math.max(
        -1,
        Math.min(1, (d * d - thighSquared - shankSquared) / twiceProduct),
      );
      return Math.abs(cosine - middleCosine) > RUN_STANCE_COSINE_ROUNDING
        ? cosine < middleCosine
        : (Math.acos(cosine) * 180) / Math.PI > RUN_STANCE_MIDDLE;
    }
  // A cosine lowest at mid-stance, one period long: the stance's ends lie
  // `1 - share / 2` periods either side of its middle.
    const end: number = -Math.cos(Math.PI * props.share);
  // The bracket's low end bends the knee far past any running stance's
  // (`MIDDLE`), so the height sought lies inside it. An error in it moves
  // the bob's amplitude by `1 / (1 + end)` of itself and its mean by as much
  // as itself, once the amplitude rests at zero, so it is sought to the
  // film's refinement over the larger.
    const middle: number = AutoMovieEngineMath.bracketedBisection(
      bent,
      above + bracket,
      above + thigh + shank,
      AutoMovieEngineFilmTolerance.REFINEMENT * Math.min(1, 1 + end),
    );
    const amplitude: number = Math.max(0, (landing - middle) / (1 + end));
    const mean: number = middle + amplitude - hip.y;

  // Toe-off: the pelvis as high as at the landing, the ankle trailing by the
  // stance after the pelvis passed it, the heel raised about the ball.
    const trail: number = (2 - props.share - props.front) * props.stride;
    function reach(push: number): number {
      const at: IRunStancePlane = aboutMtp(-push);
      const z: number = -trail + mtp.z + at.z;
      const y: number = landing - at.y;
      return Math.hypot(z, y);
    }
    // The push keeps the leg past its contact length, to the film's angle
    // refinement. The search keeps its own midpoints and end; the closed-form
    // crossing classifies each midpoint outside its rounding band, and only a
    // midpoint inside the band, or a bracket the closed form cannot settle,
    // measures the reach.
    const low: number = props.heels;
    const high: number = Math.max(props.heels, WALK_STEP_FOOT_PUSH);
    function bisected(): number {
      const crossing: IRunToeOffCrossing | undefined = solveRunToeOffCrossing({
        ahead: -trail + mtp.z,
        height: landing - (mtp.y - heel.y),
        z: -mtp.z,
        y: -mtp.y,
        contact,
        low,
        high,
      });
      function longer(degrees: number): boolean {
        return crossing !== undefined &&
          Math.abs(degrees - crossing.root) > crossing.band
          ? degrees < crossing.root
          : reach(degrees) > contact;
      }
      return AutoMovieEngineMath.bracketedBisection(
        longer,
        low,
        high,
        AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
        "lower",
      );
    }
    const push: number =
      reach(high) >= contact
        ? high
        : reach(low) > contact
          ? bisected()
          : low;
    return {
      bob: { mean: mean / l, amplitude: amplitude / l },
      push,
    };
  };
}
