import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { LIE_DOWN_POSES_POSES } from "../../compose/floor/lieDownPoses";

/*
 * Log-roll across the floor. The lying body straightens into a log over the
 * first half turn, legs extended and arms overhead, and rolls about its long
 * axis (`AutoMovieMotionHumanPose.lying`) toward the named side, half a turn
 * in about 0.7 s (`HALF`, provisional), varied by the performer's skill, style
 * and seed. It rolls without slipping: the pelvis advances along
 * that side by the arc of the trunk's cross-section rolled, half the perimeter
 * of the chest's ellipse (Ramanujan's approximation) per half turn, and the
 * lowest collider rests on the floor at every second
 * (`AutoMovieMotionHumanPose.keys` with a support and a pivot). A count gives
 * the half turns; a place gives as many as bring the pelvis nearest it,
 * rounded to the `end` position's parity. Naming both or neither, a count
 * below one, a place less than half a half turn along the side, or a body not
 * lying, is refused.
 *
 * Events: `rolling` at the start, `rolled` and `settled` when the roll ends.
 */
export const logRoll: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLogRoll> =
  AutoMovieMotionHumanAuthoring.law({
    name: "logRoll",
    interrupts: {
      any: [
        { window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

/*
 * Seconds of each half turn, read at the performer's skill and scattered per
 * performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
 */
const HALF: IAutoMovieMotionHumanVariation.IRange = {
  key: "logRoll.half",
  novice: 0.7,
  elite: 0.7,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of a lying adult's half log roll, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

/*
 * The straight log: legs extended, arms overhead along the long axis,
 * provisional angles, missing: the joint angles of a log roll's straight
 * body.
 */
const LOG: IAutoMovieMotionHumanPosture["joints"] = {
  ...LIE_DOWN_POSES_POSES.supine.joints,
  leftUpperLeg: [0, 3, 0],
  rightUpperLeg: [0, 3, 0],
  leftLowerLeg: [3, 0, 0],
  rightLowerLeg: [3, 0, 0],
  leftUpperArm: [160, 5, 0],
  rightUpperArm: [160, 5, 0],
  leftLowerArm: [10, 0, 0],
  rightLowerArm: [10, 0, 0],
};

/*
 * A log roll's act: the half turns' keys over the lying base, the log formed
 * by the first, the pelvis carried along the side rolled toward and the body
 * resting on the floor.
 * Parameter context: The authored side, count or place, end and manner.
 * Returns: The act.
 * When the body is not lying, the count and the place are both or neither
 * given, the count is below one, or the place is too near.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLogRoll>,
): IAutoMovieMotionHumanAuthoring.IAct {
  if (context.entry.base.kind !== "lying")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "toward",
      value: context.params.toward,
      reason: "a log roll starts lying",
      fix: "lie down first",
    });
  const p: IAutoMovieMotionHumanLogRoll = admit(context.params);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const from: IAutoMovieMotionHumanPose.ILying = AutoMovieMotionHumanPose.lain(entry);
  const sign: number = p.toward === "left" ? 1 : -1;
  // The side rolled toward, level: the supine body's left, turned by the
  // heading, for a positive turn.
  const radians: number = (from.yaw * Math.PI) / 180;
  const travel: IAutoMovieVector3 = {
    x: sign * Math.cos(radians),
    y: 0,
    z: -sign * Math.sin(radians),
  };
  // Half the chest's cross-section perimeter, the arc a half turn rolls.
  const step: number =
    AutoMovieEngineGeometry.ellipsePerimeterRamanujan1(
      context.body.measure.chestBreadth / 2,
      context.body.measure.chestDepth / 2,
    ) / 2;
  const pelvis: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: "hips" },
    seconds: 0,
  }).position;
  const halves: number = count(p, from.turn, step, pelvis, travel);
  const instants: string[] = Array.from(
    { length: halves - 1 },
    (_: unknown, k: number): string => `half${k + 1}`,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "rolling", length: { type: "range", range: HALF } },
        ...instants.map(
          (name: string): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name,
            length: { type: "range", range: HALF },
            event: false,
          }),
        ),
        { name: "rolled", length: 0 },
        { name: "settled", length: 0, still: true },
      ],
    });
  const keys: IAutoMovieMotionHumanPose.IKey<string>[] = Array.from(
    { length: halves + 1 },
    (_: unknown, k: number): IAutoMovieMotionHumanPose.IKey<string> => ({
      time: k === 0 ? "rolling" : k === halves ? "rolled" : instants[k - 1]!,
      lying: { yaw: from.yaw, turn: from.turn + sign * 180 * k },
      posture: {
        ...entry,
        root: {
          x: pelvis.x + travel.x * step * k,
          y: entry.root.y,
          z: pelvis.z + travel.z * step * k,
        },
        joints: k === 0 ? entry.joints : LOG,
        limbs: {},
      },
    }),
  );
  return {
    phases,
    base: AutoMovieMotionHumanBase.lie(context, { phases }),
    decisive: "rolled",
    parts: [
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        keys,
        channels: [
          "root",
          "trunk",
          "head",
          "leftLeg",
          "rightLeg",
          "leftArm",
          "rightArm",
        ],
        support: { type: "surface", under: entry.root },
        pivot: "hips",
      }),
    ],
  };
}

/*
 * The authored destination as one tagged variant: saved vocabulary
 * parameters carry the count or the place without the tag.
 */
function admit(input: IRawInput): IAutoMovieMotionHumanLogRoll {
  const { type, halfTurns, to, ...base }: IRawInput = input;
  if (
    halfTurns !== undefined &&
    to === undefined &&
    (type === undefined || type === "halfTurns")
  )
    return { ...base, type: "halfTurns", halfTurns };
  if (
    to !== undefined &&
    halfTurns === undefined &&
    (type === undefined || type === "to")
  )
    return { ...base, type: "to", to };
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "halfTurns",
    value: halfTurns ?? "none",
    reason:
      halfTurns !== undefined && to !== undefined
        ? "a log roll names both a count of half turns and a place"
        : halfTurns === undefined && to === undefined
          ? "a log roll names neither a count of half turns and a place"
          : "the log roll's type disagrees with its destination",
    fix: "give either the half turns or the place and use its matching type",
  });
}

/*
 * The half turns: the count, or as many as bring the pelvis nearest the
 * place, rounded to the end's parity (a half turn flips the back and the
 * front).
 */
function count(
  p: IAutoMovieMotionHumanLogRoll,
  turn: number,
  step: number,
  pelvis: IAutoMovieVector3,
  travel: IAutoMovieVector3,
): number {
  if (p.type === "halfTurns") {
    if (p.halfTurns < 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "halfTurns",
        value: p.halfTurns,
        reason: "a log roll turns one half turn or more",
        fix: "give a count of at least one",
      });
    return p.halfTurns;
  }
  const along: number =
    (p.to.x - pelvis.x) * travel.x + (p.to.z - pelvis.z) * travel.z;
  if (along <= step / 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "to",
      value: p.to,
      reason: `the place lies ${(along * 1000).toFixed(0)} mm toward the side rolled to, less than half a half turn's ${((step / 2) * 1000).toFixed(0)} mm`,
      fix: "name a place farther along the side rolled toward",
    });
  const raw: number = Math.max(1, Math.round(along / step));
  if (p.end === undefined) return raw;
  const flips: boolean = (p.end === "supine") !== Math.abs(turn) < 90;
  if ((raw % 2 === 1) === flips) return raw;
  return raw - 1 >= 1 &&
    Math.abs(along - (raw - 1) * step) <= Math.abs(along - (raw + 1) * step)
    ? raw - 1
    : raw + 1;
}

/*
 * The parameters as authored or saved, the destination's tag optional.
 */
interface IRawInput extends Pick<
  IAutoMovieMotionHumanLogRoll,
  "toward" | "end" | "manner"
> {
  type?: string;
  halfTurns?: number;
  to?: IAutoMovieVector3;
}
