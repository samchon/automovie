import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanRangeLimit } from "../../compose/internal/prepareHumanRangeLimit";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanLegArc } from "../../compose/internal/prepareHumanLegArc";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * The forward lunge of `exercise`: the hips come down until the lead thigh is
 * level over an upright shank and travel forward until the trailing thigh hangs
 * under its hip, that leg's shank level behind it on a foot stood on its toes
 * with the ankle at its dorsiflexion range; the lead foot steps out to stand a
 * thigh ahead of the hips there, and steps back.
 */
export namespace exerciseLunge {
  /*
   * What the exercise hands the lunge.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The posture the exercise starts from.
     */
    entry: IAutoMovieMotionHumanPosture;

    /*
     * The feet at the entry.
     */
    stance: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

    /*
     * The heading's forward, world.
     */
    forward: IAutoMovieVector3;

    /*
     * The leg that steps out.
     */
    lead: AutoMovieHumanSide;

    /*
     * The ratio of the way into any repetition's low position at a second.
     */
    any: (t: number) => number;

    /*
     * The manner's extent.
     */
    extent: number;

    /*
     * The clock's duration, seconds.
     */
    duration: number;
  }

  /*
   * The lunge's primitives and the trailing foot's plant.
   * Parameter props: The body, the entry and its feet, the heading, the lead leg,
   * the depth share, the extent and the duration.
   * Returns: The primitives and the contact windows.
   */
  export function plan(props: IProps): IPlanResult {
    const { body, entry, stance, forward, lead, any, extent, duration } = props;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const trail: AutoMovieHumanSide = lead === "right" ? "left" : "right";
    const hip: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: entry.root,
      yaw: entry.yaw,
    })(body.rest[LEGS[lead].upper]!);
    const low: number = stance[lead].ankle.y + m.shank;
    const sink: number = Math.max(0, hip.y - low) * extent;
    const heel: number =
      90 - (prepareHumanRangeLimit(LEGS[trail].foot)("flexion") ?? 0);
    const pivot: ReturnType<ReturnType<typeof prepareHumanFootPivot>> =
      prepareHumanFootPivot(
        body,
        trail,
        "mtp",
      )(
        prepareHumanFootPoint(body, trail, "mtp")()(stance[trail]),
        humanFootHeading(stance[trail].rotation),
      );
    function tiptoe(ratio: number): IAutoMovieMotionHumanFoot.IPlacement {
      return pivot(-heel * ratio);
    }
    const toes: IAutoMovieVector3 = tiptoe(1).ankle;
    const travel: number =
      (AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(toes, hip),
        forward,
      ) +
        Math.sqrt(
          Math.max(0, m.shank ** 2 - (toes.y - (low - m.thigh)) ** 2),
        )) *
      extent;
    const stride: number =
      travel +
      m.thigh -
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(stance[lead].ankle, hip),
        forward,
      );
    const stepped: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: AutoMovieEngineVector3.add(
        stance[lead].ankle,
        AutoMovieEngineVector3.scale(forward, stride),
      ),
      rotation: stance[lead].rotation,
    };
    const arc: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
      stance[lead],
      stepped,
      0.05 * m.stature,
    );
    const goalOf: ReturnType<typeof prepareHumanLegGoal> =
      prepareHumanLegGoal(body, trail);
    // The step out over the first half of the lowering, back over the second half of the rise.
    const primitives: IAutoMovieMotionHumanPrimitive[] = [
      {
        channels: ["root"],
        reads: ["root"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const ratio: number = any(t);
          return {
            ...posture,
            root: AutoMovieEngineVector3.add(
              posture.root,
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(forward, travel * ratio),
                {
                  x: 0,
                  y: -sink * ratio ** 2,
                  z: 0,
                },
              ),
            ),
          };
        },
      },
      placeHumanLeg({
        body,
        side: lead,
        start: 0,
        end: duration,
        placement: (
          _: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement =>
          arc(Math.min(1, 2 * any(t))),
        planted: (t: number): boolean => {
          const ratio: number = any(t);
          return ratio <= 0 || ratio >= 0.5;
        },
      }),
      // The trailing foot turns about its toes' joint, the toes flat.
      {
        channels: [LEGS[trail].leg],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const ratio: number = any(t) * extent;
          return {
            ...posture,
            joints: {
              ...posture.joints,
              [LEGS[trail].toes]: [heel * ratio, 0, 0],
            },
            limbs: {
              ...posture.limbs,
              [LEGS[trail].leg]: goalOf(posture, tiptoe(ratio), true),
            },
          };
        },
      },
    ];
    return {
      primitives,
      contacts: [
        {
          part: LEGS[trail].foot,
          kind: "plant",
          start: 0,
          end: 1,
          support: { kind: "ground" },
        },
      ],
    };
  }
}

/*
 * Each side's upper-leg bone, foot, toes joint and leg limb.
 */
const LEGS: Record<
  AutoMovieHumanSide,
  {
    upper: number;
    foot: "leftFoot" | "rightFoot";
    toes: "leftToes" | "rightToes";
    leg: "leftLeg" | "rightLeg";
  }
> = {
  left: {
    upper: AutoMovieEngineBoneIndex.leftUpperLeg,
    foot: "leftFoot",
    toes: "leftToes",
    leg: "leftLeg",
  },
  right: {
    upper: AutoMovieEngineBoneIndex.rightUpperLeg,
    foot: "rightFoot",
    toes: "rightToes",
    leg: "rightLeg",
  },
};

/*
 * The record of `IPlanResult`'s site.
 */
type IPlanResult = {
  primitives: IAutoMovieMotionHumanPrimitive[];
  contacts: IAutoMovieMotionHumanContactWindow[];
};
