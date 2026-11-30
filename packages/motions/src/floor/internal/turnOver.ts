import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnOver,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { lieDownPoses } from "../../compose/floor/lieDownPoses";

/*
 * Turn over while lying. The body turns about its own long axis
 * (`AutoMovieMotionHumanPose.lying`) from the position it lies in to the
 * requested one, a quarter turn at a time, through each side posture between;
 * a turn between the back and the front passes the `via` side. The limbs go
 * from one quarter's posture to the next (`lieDown`'s postures: the arms and
 * the uppermost knee come over first in the side posture, provisional angles),
 * the pelvis keeps its place over the support and the lowest collider rests on
 * the floor or the named surface at every second (`AutoMovieMotionHumanPose.keys`
 * with a support and a pivot). Each quarter turn takes about a second
 * (`QUARTER`, provisional), varied by the performer's skill, style and seed.
 * A body not lying is refused.
 *
 * Events: `turning` at the start, the position turned to (`supine`,
 * `lateralLeft`, `prone` or `lateralRight`) and `settled` when the turn ends.
 */
export const turnOver: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTurnOver> =
  AutoMovieMotionHumanAuthoring.law({
    name: "turnOver",
    interrupts: {
      any: [
        { window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

/*
 * Seconds of each quarter turn, read at the performer's skill and scattered
 * per performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
 */
const QUARTER: IAutoMovieMotionHumanVariation.IRange = {
  key: "turnOver.quarter",
  novice: 1,
  elite: 1,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of a lying adult's quarter turn onto the next side, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

/*
 * The named lying positions' turns about the long axis, degrees
 * (`IAutoMovieMotionHumanPose.ILying.turn`).
 */
const TURNS: Readonly<Record<IAutoMovieMotionHumanTurnOver.Position, number>> =
  {
    supine: 0,
    lateralLeft: 90,
    prone: 180,
    lateralRight: -90,
  };

/*
 * The limb postures at each quarter turn, from the back over the left side.
 */
const KEYS: readonly IAutoMovieMotionHumanPosture["joints"][] = [
  lieDownPoses.POSES.supine.joints,
  lieDownPoses.POSES.lateralLeft.joints,
  lieDownPoses.POSES.prone.joints,
  lieDownPoses.POSES.lateralRight.joints,
];

/*
 * A turn over's act: the quarter turns' keys over the lying base, resting on
 * the support with the pelvis kept in place, then the position held.
 * Parameter context: The authored position, side, hold, support and manner.
 * Returns: The act.
 * When the hold is negative, the body is not lying, or the support names no
 * lying surface of its prop.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanTurnOver = context.params;
  const hold: number = HumanBound.least("hold", p.hold ?? 0, 0, "s");
  if (context.entry.base.kind !== "lying")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "to",
      value: p.to,
      reason: "a body turns over only while lying",
      fix: "lie down first",
    });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const from: IAutoMovieMotionHumanPose.ILying = AutoMovieMotionHumanPose.lain(entry);
  const delta: number = toward(from.turn, TURNS[p.to], p.via ?? "left") - from.turn;
  const quarters: number = Math.max(1, Math.ceil(Math.abs(delta) / 90 - 1e-6));
  const instants: string[] = Array.from(
    { length: quarters - 1 },
    (_: unknown, k: number): string => `quarter${k + 1}`,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "turning", length: { type: "range", range: QUARTER } },
        ...instants.map(
          (name: string): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name,
            length: { type: "range", range: QUARTER },
            event: false,
          }),
        ),
        { name: p.to, length: 0 },
        { name: "settled", length: hold, still: true },
      ],
    });
  // Each quarter's key: the entry as it lay, then the side postures turned
  // to on the way, the last exactly at the position named; every key places
  // the pelvis where it lay.
  const pelvis: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: "hips" },
    seconds: 0,
  }).position;
  const keys: IAutoMovieMotionHumanPose.IKey<string>[] = Array.from(
    { length: quarters + 1 },
    (_: unknown, k: number): IAutoMovieMotionHumanPose.IKey<string> => ({
      at: k === 0 ? "turning" : k === quarters ? p.to : instants[k - 1]!,
      lying: { yaw: from.yaw, turn: from.turn + (delta * k) / quarters },
      posture: {
        ...entry,
        root: { x: pelvis.x, y: entry.root.y, z: pelvis.z },
        joints:
          k === 0
            ? entry.joints
            : KEYS[
                (((Math.round(from.turn / 90) + Math.sign(delta) * k) % 4) + 4) %
                  4
              ]!,
        limbs: {},
      },
    }),
  );
  return {
    phases,
    base: AutoMovieMotionHumanBase.lie(context, { phases }),
    decisive: p.to,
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
        support: support(context, p.on),
        pivot: "hips",
      }),
    ],
  };
}

/*
 * The turn the body ends at: the named position's turn nearest the current
 * one, a half turn going over the named side.
 */
function toward(
  current: number,
  named: number,
  via: AutoMovieHumanSide,
): number {
  const nearest: number = [-2, -1, 0, 1, 2]
    .map((k: number): number => named + 360 * k)
    .reduce((a: number, b: number): number =>
      Math.abs(b - current) < Math.abs(a - current) - 1e-6 ? b : a,
    );
  if (Math.abs(Math.abs(nearest - current) - 180) > 1e-6) return nearest;
  return via === "left" ? current + 180 : current - 180;
}

/*
 * The surface the body lies on: the named prop's lying surface, or the floor
 * under the body.
 */
function support(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>,
  on: IAutoMovieMotionHumanTurnOver.IOn | undefined,
): IAutoMovieMotionFrameTarget {
  if (on === undefined)
    return { type: "surface", under: context.entry.posture.root };
  const id: string = on.surface ?? "surface";
  if (
    context
      .prop(on.prop)
      .prop.affordances?.some(
        (a: IAutoMovieAffordance): boolean => a.id === id && a.kind === "surface",
      ) !== true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: id,
      reason: `the prop declares no lying surface named ${id}`,
      fix: "name the bed's lying surface",
    });
  return { type: "site", entity: on.prop, site: id };
}
