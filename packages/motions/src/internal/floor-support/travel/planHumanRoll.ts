import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import {
  prepareHumanShapeBlend,
} from "../../pose-shape-blend/prepareHumanShapeBlend";
import {
  prepareHumanFramePoint,
} from "../../reference-frames/prepareHumanFramePoint";
import { prepareFloorEntryFeetCheck } from "../prepareFloorEntryFeetCheck";
import { HUMAN_ROLL_TUCK } from "./HUMAN_ROLL_TUCK";
import { prepareAnkleMid } from "./prepareAnkleMid";
import { prepareHeight } from "./prepareHeight";
import { prepareRollProfile } from "./prepareRollProfile";

/**
 * Plan a roll.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the entry is not standing on both feet.
 */
export function planHumanRoll<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoll<Instant>,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, null> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const sign: number = props.direction === "backward" ? -1 : 1;
  const end: number = props.phases.end;
  const fromAt: number = props.phases.time(props.start);
  const tuckAt: number = props.phases.time(props.tucked);
  const rollAt: number = props.phases.time(props.rolled);
  const riseAt: number = props.phases.time(props.risen);
  if (tuckAt <= fromAt || rollAt <= tuckAt || riseAt <= rollAt)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "risen",
      value: props.risen,
      reason: "the tuck, roll and rise need successive nonempty windows",
      fix: "place the three arrival instants after the opening in increasing time order",
    }], fromAt);
  const turnSpan: number = rollAt - tuckAt;
  const { start: from, tucked, rolled: over, risen, phases } = props;
  const crouchRatio: (t: number) => number = phases.ratio(from, tucked);
  const turnRatio: (t: number) => number = phases.ratio(tucked, over);
  const riseRatio: (t: number) => number = phases.ratio(over, risen);
  const feet = context.entry.feet;
  const planted: ReturnType<ReturnType<typeof prepareFloorEntryFeetCheck>> = prepareFloorEntryFeetCheck(
    "a roll crouches from both feet on the floor",
    "stand before the roll",
  )(feet.left.planted, feet.right.planted, context.offset, context.entry.posture.root);
  if (!planted.success) return planted;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const ankles: IAutoMovieVector3 = {
    x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
    y: (feet.left.ankle.y + feet.right.ankle.y) / 2,
    z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
  };
  const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  })({ x: 0, y: 0, z: sign });

  // A posture of the joints blended toward the tuck, turned, at the origin:
  // the entry's joints the tuck leaves alone stay as they are.
  const joints: (ratio: number) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(entry.joints, {
      ...entry.joints,
      ...HUMAN_ROLL_TUCK,
    });
  const tuckedJoints: IAutoMovieMotionHumanPosture["joints"] = joints(1);
  function posed(
    angles: IAutoMovieMotionHumanPosture["joints"],
    turn: number,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...entry,
      root: { x: 0, y: 0, z: 0 },
      pitch: entry.pitch + sign * turn,
      joints: angles,
      limbs: {},
    };
  }
  const resolve = prepareResolveHumanPosture(body);
  const bones = preparePoseBones(body);
  const tuckedBones: IAutoMovieResolvedBones = bones(
    resolve(posed(tuckedJoints, 0)).pose,
  );
  const profile = prepareRollProfile(
    prepareHumanCollidersPlaced(body, body.colliders.bones)(tuckedBones),
    forward,
  );
  if (profile === null)
    return humanValidationFailure(context, [{
      kind: "affordance",
      axis: "support",
      value: body.colliders.bones,
      reason: "a roll needs collision surfaces for the whole turn",
      fix: "provide a physical body profile",
    }], fromAt, entry.root);
  const height = prepareHeight(body);
  // Hold the original floor plane and centre the ankles over the entry.
  const floor: number = -height(bones(resolve(entry).pose));
  function prepareCrouched(
    stand: IAutoMovieVector3,
  ): (ratio: number) => IAutoMovieMotionHumanPosture {
    return (ratio: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = posed(joints(ratio), 0);
      const frames: IAutoMovieResolvedBones = ratio === 1
        ? tuckedBones
        : bones(resolve(posture).pose);
      const local: IAutoMovieVector3 = prepareAnkleMid(frames);
      return {
        ...posture,
        root: {
          x: stand.x - local.x,
          y: floor + height(frames),
          z: stand.z - local.z,
        },
      };
    };
  }
  const crouching = prepareCrouched(ankles);
  const start: IAutoMovieVector3 = crouching(1).root;
  const read = profile.at;
  function rolled(share: number): IAutoMovieMotionHumanPosture {
    const { travel, height: above } = read(share);
    return {
      ...posed({ ...tuckedJoints }, 360 * share),
      root: {
        x: start.x + forward.x * travel,
        y: floor + above,
        z: start.z + forward.z * travel,
      },
    };
  }
  const distance: number = read(1).travel;
  const rising = prepareCrouched({
    x: ankles.x + forward.x * distance,
    y: ankles.y,
    z: ankles.z + forward.z * distance,
  });
  const inverse = AutoMovieCoreMotionSampling.prepareMinimumJerkTime();
  const instant = (share: number): number =>
    (tuckAt + turnSpan * inverse(share)) / end;
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...(["leftFoot", "rightFoot"] as const).flatMap(
      (
        part: "leftFoot" | "rightFoot",
      ): IAutoMovieMotionHumanContactWindow[] => [
        {
          part,
          kind: "plant",
          start: 0,
          end: tuckAt / end,
          support: { kind: "ground" },
        },
        {
          part,
          kind: "plant",
          start: rollAt / end,
          end: 1,
          support: { kind: "ground" },
        },
      ],
    ),
    ...profile.windows.map((window): IAutoMovieMotionHumanContactWindow => ({
      part: window.part,
      kind: window.part === "back" || window.part === "seat" ? "lie" : "bear",
      start: instant(window.start),
      end: instant(window.end),
      support: { kind: "ground" },
    })),
  ];
  const value: IHumanPlan = {
    end,
    events: [],
    contacts,
    base: { kind: "standing" },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(end, Math.max(0, t));
      if (held < tuckAt) return crouching(crouchRatio(held));
      if (held < rollAt) return rolled(turnRatio(held));
      return rising(1 - riseRatio(held));
    },
  };
  return { success: true, value };
}
