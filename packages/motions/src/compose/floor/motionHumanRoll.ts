import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { floorEntry } from "./floorEntry";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * A forward or backward roll on the floor: the body crouches into a tuck over
 * its feet, rolls once round over its back as a ball rolls, without flight, and
 * rises from the tuck on its feet where the roll has carried it.
 *
 * The tuck is a set of joint angles (`TUCK`, provisional: the trunk and the
 * neck flexed, the hips and the knees folded, the arms round the shins).
 * Crouching, the joints go from the entry's into the tuck while the ankles stay
 * where they stood. Rolling, the tucked body turns once about its lateral axis
 * (forward or back), its root placed each second so its lowest joint centre
 * lies on the floor at the ankles' standing height, and carried along by
 * rolling without slipping: the root advances by the turn times its height
 * above that lowest point, integrated at plan time. Rising, the crouch is
 * played back from where the roll ends.
 *
 * Contact windows: the feet plant through the crouch and the rise, the back
 * lies on the floor over the roll's middle and the seat at its end (a forward
 * roll) or start (a backward one).
 *
 * First pass: the hands do not plant on the floor at the start (the arms hold
 * the shins), the head is not kept off the floor by the hands in a backward
 * roll, and the floor's contact is read on joint centres, not the skin.
 */

/*
 * The tuck's joint angles, clinical degrees (provisional).
 */
export const HUMAN_ROLL_TUCK: Readonly<
  Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
> = {
  spine: [30, 0, 0],
  chest: [30, 0, 0],
  neck: [35, 0, 0],
  head: [20, 0, 0],
  leftUpperLeg: [125, 0, 0],
  rightUpperLeg: [125, 0, 0],
  leftLowerLeg: [140, 0, 0],
  rightLowerLeg: [140, 0, 0],
  leftUpperArm: [70, 20, 0],
  rightUpperArm: [70, 20, 0],
  leftLowerArm: [60, 0, 0],
  rightLowerArm: [60, 0, 0],
};

/*
 * Seconds to crouch into the tuck, and to rise from it (provisional).
 */
export const HUMAN_ROLL_CROUCH: number = 0.7;

/*
 * Seconds the turn takes (provisional).
 */
export const HUMAN_ROLL_TURN: number = 1.1;

/*
 * Samples of the turn the root's travel is integrated over.
 */
export const HUMAN_ROLL_SAMPLES: number = 72;

/*
 * The negated minimum over every bone-origin height of a posture, metres.
 */
function prepareHeight(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const every: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = every(pose);
    let lowest: number = Infinity;
    for (const bone of bones)
      if (bone !== undefined) lowest = Math.min(lowest, bone.worldPosition.y);
    return -lowest;
  };
}

/*
 * The middle of a posture's two ankles.
 */
function prepareAnkleMid(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const feet: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_FEET,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const bones: IAutoMovieResolvedBones = feet(resolve(posture).pose);
    const l: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
    const r: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
    return { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
  };
}

/*
 * Plan a roll.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the entry is not standing on both feet.
 */
export function planHumanRoll<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoll<Instant>,
): IHumanPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const sign: number = props.direction === "backward" ? -1 : 1;
  const end: number = props.phases.end;
  const fromAt: number = props.phases.time(props.start);
  const tuckAt: number = props.phases.time(props.tucked);
  const rollAt: number = props.phases.time(props.rolled);
  const riseAt: number = props.phases.time(props.risen);
  if (!(fromAt < tuckAt && tuckAt < rollAt && rollAt < riseAt))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "risen",
      value: props.risen,
      reason: "the tuck, roll and rise need successive nonempty windows",
      fix: "place the three arrival instants after the opening in increasing time order",
    });
  const turnSpan: number = rollAt - tuckAt;
  const { start: from, tucked, rolled: over, risen, phases } = props;
  const crouchRatio: (t: number) => number = phases.ratio(from, tucked);
  const turnRatio: (t: number) => number = phases.ratio(tucked, over);
  const riseRatio: (t: number) => number = phases.ratio(over, risen);
  const feet = context.entry.feet;
  floorEntry.prepareBothFeet(
    "a roll crouches from both feet on the floor",
    "stand before the roll",
  )(feet.left.planted, feet.right.planted);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const ankles: IAutoMovieVector3 = {
    x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
    y: (feet.left.ankle.y + feet.right.ankle.y) / 2,
    z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
  };
  const floor: number = ankles.y;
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
  const ankleMid: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieVector3 = prepareAnkleMid(body);

  // The crouch: the ankles kept where they stood.
  function prepareCrouched(
    stand: IAutoMovieVector3,
  ): (ratio: number) => IAutoMovieMotionHumanPosture {
    return (ratio: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = posed(joints(ratio), 0);
      const local: IAutoMovieVector3 = ankleMid(posture);
      return {
        ...posture,
        root: {
          x: stand.x - local.x,
          y: stand.y - local.y,
          z: stand.z - local.z,
        },
      };
    };
  }

  // The roll's table: the root's height above the lowest centre and its
  // travel along the floor, both by the turn.
  const heightOf: (posture: IAutoMovieMotionHumanPosture) => number =
    prepareHeight(body);
  const heights: number[] = [];
  for (let k: number = 0; k <= HUMAN_ROLL_SAMPLES; k++)
    heights.push(heightOf(posed(tuckedJoints, (360 * k) / HUMAN_ROLL_SAMPLES)));
  const travels: number[] = [0];
  const step: number = (2 * Math.PI) / HUMAN_ROLL_SAMPLES;
  for (let k: number = 1; k <= HUMAN_ROLL_SAMPLES; k++)
    travels.push(
      travels[k - 1]! + ((heights[k - 1]! + heights[k]!) / 2) * step,
    );
  function prepareTable(values: readonly number[]): (turn: number) => number {
    return (turn: number): number => {
      const index: number = (turn / 360) * HUMAN_ROLL_SAMPLES;
      const k: number = Math.min(HUMAN_ROLL_SAMPLES - 1, Math.floor(index));
      return values[k]! + (values[k + 1]! - values[k]!) * (index - k);
    };
  }
  const travel: (turn: number) => number = prepareTable(travels);
  const height: (turn: number) => number = prepareTable(heights);
  const opening: number = heights[0]!;
  const crouching: (ratio: number) => IAutoMovieMotionHumanPosture =
    prepareCrouched(ankles);
  const start: IAutoMovieVector3 = crouching(1).root;
  function rolled(turn: number): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = posed(tuckedJoints, turn);
    const along: number = travel(turn);
    return {
      ...posture,
      joints: { ...tuckedJoints },
      root: {
        x: start.x + forward.x * along,
        y: floor + height(turn) - opening + start.y - floor,
        z: start.z + forward.z * along,
      },
    };
  }
  const local: IAutoMovieVector3 = ankleMid(posed(tuckedJoints, 0));
  const root: IAutoMovieVector3 = rolled(360).root;
  const rising: (ratio: number) => IAutoMovieMotionHumanPosture =
    prepareCrouched({
      x: root.x + local.x,
      y: root.y + local.y,
      z: root.z + local.z,
    });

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
    {
      part: "back",
      kind: "lie",
      start: (tuckAt + 0.3 * turnSpan) / end,
      end: (tuckAt + 0.7 * turnSpan) / end,
      support: { kind: "ground" },
    },
    {
      part: "seat",
      kind: "lie",
      start: (tuckAt + (sign > 0 ? 0.7 : 0.1) * turnSpan) / end,
      end: (tuckAt + (sign > 0 ? 0.9 : 0.3) * turnSpan) / end,
      support: { kind: "ground" },
    },
  ];
  return {
    end,
    events: [],
    contacts,
    base: { kind: "standing" },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(end, Math.max(0, t));
      if (held < tuckAt) return crouching(crouchRatio(held));
      if (held < rollAt) return rolled(360 * turnRatio(held));
      return rising(1 - riseRatio(held));
    },
  };
}
