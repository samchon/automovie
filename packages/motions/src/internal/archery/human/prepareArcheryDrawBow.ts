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

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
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
 * Raise a held bow onto the aiming line toward forward, broadside or rearward
 * targets, turn the upper body into archery side stance, draw the bowstring
 * to facial anchor, and hold at full draw.
 */
export function prepareArcheryDrawBow(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanArchery.IDrawBow>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    bow,
    hand = "right",
    target,
  }: AutoMovieMotionHumanArchery.IDrawBow = context.params;
  const bowHand: AutoMovieHumanSide = hand === "right" ? "left" : "right";

  const drawSeconds: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("draw", context.params.draw ?? 1.0, {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "s",
    });
  if (!drawSeconds.success)
    return humanValidationFailure(context, drawSeconds.errors);

  const holdSeconds: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("hold", context.params.hold ?? 0.5, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    });
  if (!holdSeconds.success)
    return humanValidationFailure(context, holdSeconds.errors);

  const bowInfo: ReturnType<typeof archeryBowStringInfo> = archeryBowStringInfo(
    context,
    bow,
  );
  if (!bowInfo.success) return bowInfo;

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
      "raise" | "draw" | "drawn"
    >
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "raise", length: 0.45, event: false },
      { name: "draw", length: drawSeconds.value },
      { name: "drawn", length: holdSeconds.value, fixed: true },
    ],
  });
  if (!clock.success) return withContactWarnings(clock, aimed, twist);

  const phases: IAutoMovieMotionHumanPhases<
    "start" | "raise" | "draw" | "drawn" | "end"
  > = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });

  const trunkPart: ReturnType<typeof AutoMovieMotionHumanTrunk.turn> =
    AutoMovieMotionHumanTrunk.turn(context, {
      phases,
      start: "start",
      end: "end",
      rise: Math.min(0.35, phases.end * 0.5),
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
      rise: Math.min(0.25, phases.end * 0.4),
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
  const bracedPose: IAutoMovieRigidTransform = {
    position: {
      x: drawSideSign * 0.06 * armLength,
      y: Math.max(anchorY, bowReach - bowInfo.value.braceOffset),
      z: lineDrop,
    },
    rotation: IDENTITY,
  };
  const anchorPose: IAutoMovieRigidTransform = {
    position: {
      x: drawSideSign * 0.14 * armLength,
      y: Math.max(
        anchorY,
        bowReach - bowInfo.value.braceOffset - drawTravel.value,
      ),
      z: lineDrop,
    },
    rotation: IDENTITY,
  };

  const track: "frozen" | "live" =
    context.carrier === undefined ? "frozen" : "live";
  const parts: IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >[] = [
    trunkPart,
    lookPart,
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
          start: "draw",
          end: "end",
        },
      ],
      ...(context.carrier === undefined ? {} : { recourse: [] }),
    }),
    AutoMovieMotionHumanCustody.prepareCarry(context, {
      phases,
      prop: bow,
      sides: [bowHand],
      start: "start",
      end: "end",
    }),
    AutoMovieMotionHumanReach.arm(overUpper, {
      phases,
      side: hand,
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side: hand },
            target: { type: "offset", of: aimed.value, transform: bracedPose },
            align: "frame",
            track,
          },
          start: "draw",
        },
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side: hand },
            target: { type: "offset", of: aimed.value, transform: anchorPose },
            align: "frame",
            track,
          },
          start: "drawn",
          end: "end",
        },
      ],
      ...(context.carrier === undefined ? {} : { recourse: [] }),
    }),
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side: hand,
      shape: "relaxed",
      curl: 55,
      start: "draw",
      end: "end",
    }),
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
              { type: "stop", time: phases.time("draw"), value: 0 },
              {
                type: "stop",
                time: phases.time("drawn"),
                value: drawTravel.value,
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
      decisive: "drawn",
      overlay: true,
    }),
    aimed,
    twist,
    clock,
  );
}
