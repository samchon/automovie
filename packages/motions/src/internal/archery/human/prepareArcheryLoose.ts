import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanStopScalarCurve } from "../../prepared-tracks/prepareHumanStopScalarCurve";
import { ARCHERY_BOW_AIM_ROTATION } from "./ARCHERY_BOW_AIM_ROTATION";
import { archeryAimFrame } from "./archeryAimFrame";
import { archeryBowStringInfo } from "./archeryBowStringInfo";
import { archeryTrunkTwist } from "./archeryTrunkTwist";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Release the drawn bowstring, snap the string back to brace, launch the
 * nocked arrow at `speed` plus the releasing hand's velocity, and hold
 * archery follow-through.
 */
export function prepareArcheryLoose(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanArchery.ILoose>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    bow,
    arrow,
    speed,
    hand = "right",
    target,
  }: AutoMovieMotionHumanArchery.ILoose = context.params;
  const bowHand: AutoMovieHumanSide = hand === "right" ? "left" : "right";

  const admittedSpeed: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("speed", speed, {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "m/s",
    });
  if (!admittedSpeed.success)
    return humanValidationFailure(context, admittedSpeed.errors);

  const delay: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("delay", context.params.delay ?? 0.1, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    });
  if (!delay.success) return humanValidationFailure(context, delay.errors);

  const followThrough: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange(
      "followThrough",
      context.params.followThrough ?? 0.35,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      },
    );
  if (!followThrough.success)
    return humanValidationFailure(context, followThrough.errors);

  const bowInfo: ReturnType<typeof archeryBowStringInfo> = archeryBowStringInfo(
    context,
    bow,
  );
  if (!bowInfo.success) return bowInfo;

  const arrowBinding: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, arrow, 0);
  if (!arrowBinding.success) return arrowBinding;
  const tipSite: string =
    arrowBinding.value.prop.points["tip"] !== undefined ? "tip" : "point";

  const armLength: number = AutoMovieMotionHumanFrame.distance(
    context,
    "arm",
    1,
  );
  const bowReach: number = 0.72 * armLength;
  const anchorY: number = 0.08 * armLength;
  const naturalTravel: number = Math.min(
    bowInfo.value.maxTravel,
    Math.max(0, bowReach - anchorY - bowInfo.value.braceOffset),
  );
  const drawTravel: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange(
      "drawTravel",
      context.params.drawTravel ?? naturalTravel,
      { kind: "range", minimum: 0, maximum: bowInfo.value.maxTravel, unit: "m" },
    );
  if (!drawTravel.success)
    return humanValidationFailure(context, drawTravel.errors);

  const aimed: ReturnType<typeof archeryAimFrame> = archeryAimFrame(
    context,
    hand,
    target,
  );
  if (!aimed.success) return aimed;

  const twist: ReturnType<typeof archeryTrunkTwist> = archeryTrunkTwist(
    context,
    bowHand,
    target,
  );
  if (!twist.success) return withContactWarnings(twist, aimed);

  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<
      "aim" | "release" | "followThrough"
    >
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "aim", length: delay.value, event: false, fixed: true },
      { name: "release", length: 0.04, fixed: true },
      { name: "followThrough", length: followThrough.value, fixed: true },
    ],
  });
  if (!clock.success) return withContactWarnings(clock, aimed, twist);

  const phases: IAutoMovieMotionHumanPhases<
    "start" | "aim" | "release" | "followThrough" | "end"
  > = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });

  const trunkPart: ReturnType<typeof AutoMovieMotionHumanTrunk.turn> =
    AutoMovieMotionHumanTrunk.turn(context, {
      phases,
      start: "start",
      end: "end",
      rise: Math.min(0.08, phases.end * 0.2),
      fall: 0,
      by: { type: "yaw", degrees: twist.value },
      righting: false,
    });
  if (!trunkPart.success)
    return withContactWarnings(
      noHumanMotionValue(trunkPart),
      aimed,
      twist,
      clock,
    );

  const lookTarget: IAutoMovieMotionFrameTarget =
    target === undefined
      ? {
          type: "offset",
          of: { type: "root" },
          transform: { position: { x: 0, y: 1.5, z: 10 }, rotation: IDENTITY },
        }
      : ((): IAutoMovieMotionFrameTarget => {
          const resolved = AutoMovieMotionHumanFrame.of(context, {
            target,
          });
          return resolved.success ? resolved.value : aimed.value;
        })();

  const overTrunk: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [trunkPart.value]);
  const lookPart: ReturnType<typeof AutoMovieMotionHumanLook.at> =
    AutoMovieMotionHumanLook.at(overTrunk, {
      phases,
      start: "start",
      end: "end",
      rise: Math.min(0.08, phases.end * 0.2),
      fall: 0,
      target: lookTarget,
      recruit: "head",
    });
  if (!lookPart.success)
    return withContactWarnings(
      noHumanMotionValue(lookPart),
      aimed,
      twist,
      clock,
      trunkPart,
    );

  const overUpper: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [
      trunkPart.value,
      lookPart.value,
    ]);
  const drawSideSign: number = hand === "right" ? 1 : -1;
  const lineDrop: number = -0.14 * armLength;
  const bowPose: IAutoMovieRigidTransform = {
    position: {
      x: -drawSideSign * 0.08 * armLength,
      y: bowReach,
      z: lineDrop,
    },
    rotation: ARCHERY_BOW_AIM_ROTATION,
  };
  const anchorPosY: number = Math.max(
    anchorY,
    bowReach - bowInfo.value.braceOffset - drawTravel.value,
  );
  const anchorPose: IAutoMovieRigidTransform = {
    position: {
      x: drawSideSign * 0.14 * armLength,
      y: anchorPosY,
      z: lineDrop,
    },
    rotation: IDENTITY,
  };
  const recoilPose: IAutoMovieRigidTransform = {
    position: {
      x: drawSideSign * 0.16 * armLength,
      y: anchorPosY - 0.08,
      z: lineDrop,
    },
    rotation: IDENTITY,
  };

  const track: "frozen" | "live" =
    context.carrier === undefined ? "frozen" : "live";
  const bowArmPart: ReturnType<typeof AutoMovieMotionHumanReach.arm> =
    AutoMovieMotionHumanReach.arm(overUpper, {
      phases,
      side: bowHand,
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: bow, site: "grip" },
            target: { type: "offset", of: aimed.value, transform: bowPose },
            align: "frame",
            track,
          },
          start: "release",
          end: "end",
        },
      ],
      ...(context.carrier === undefined ? {} : { recourse: [] }),
    });
  if (!bowArmPart.success)
    return withContactWarnings(
      noHumanMotionValue(bowArmPart),
      aimed,
      twist,
      clock,
      trunkPart,
      lookPart,
    );

  const drawArmPart: ReturnType<typeof AutoMovieMotionHumanReach.arm> =
    AutoMovieMotionHumanReach.arm(overUpper, {
      phases,
      side: hand,
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side: hand },
            target: { type: "offset", of: aimed.value, transform: anchorPose },
            align: "frame",
            track,
          },
          start: "release",
          touch: true,
        },
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side: hand },
            target: { type: "offset", of: aimed.value, transform: recoilPose },
            align: "frame",
            track,
          },
          start: "end",
          touch: true,
        },
      ],
      ...(context.carrier === undefined ? {} : { recourse: [] }),
    });
  if (!drawArmPart.success)
    return withContactWarnings(
      noHumanMotionValue(drawArmPart),
      aimed,
      twist,
      clock,
      trunkPart,
      lookPart,
      bowArmPart,
    );

  const overArms: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [
      trunkPart.value,
      lookPart.value,
      bowArmPart.value,
      drawArmPart.value,
    ]);
  const loosePart: ReturnType<typeof AutoMovieMotionHumanCustody.loose> =
    AutoMovieMotionHumanCustody.loose(overArms, {
      phases,
      prop: arrow,
      side: hand,
      time: "release",
      from: "nock",
      to: tipSite,
      speed: admittedSpeed.value,
    });

  const parts: IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >[] = [
    trunkPart,
    lookPart,
    bowArmPart,
    AutoMovieMotionHumanCustody.prepareCarry(context, {
      phases,
      prop: bow,
      sides: [bowHand],
      start: "start",
      end: "end",
    }),
    drawArmPart,
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side: hand,
      shape: "flat",
      start: "release",
      end: "end",
    }),
    loosePart,
  ];

  if (bowInfo.value.hasStringArticulation) {
    parts.push({
      success: true,
      value: prepareHumanPart({
        drives: [
          {
            prop: bow,
            articulation: "string",
            travel: prepareHumanStopScalarCurve(
              {
                type: "stop",
                time: phases.time("release"),
                value: drawTravel.value,
              },
              {
                type: "stop",
                time: phases.time("followThrough"),
                value: 0,
              },
            ),
          },
        ],
      }),
    });
  }

  return withContactWarnings(
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts,
      decisive: "release",
      overlay: true,
    }),
    aimed,
    twist,
    clock,
  );
}
