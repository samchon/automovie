import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTurnOver,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { KEYS } from "./turn-over/KEYS";
import { QUARTER } from "./turn-over/QUARTER";
import { TURNS } from "./turn-over/TURNS";
import { support } from "./turn-over/support";
import { toward } from "./turn-over/toward";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * A turn over's act: the quarter turns' keys over the lying base, resting on
 * the support with the pelvis kept in place, then the position held.
 * Parameter context: The authored position, side, hold, support and manner.
 * Returns: The act.
 * When the hold is negative, the body is not lying, or the support names no
 * lying surface of its prop.
 */
export function turnOver(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanTurnOver = context.params;
  const hold: number = HumanMotionBound.least(
    "hold",
    p.hold ?? 0,
    0,
    "s",
  );
  if (context.entry.base.kind !== "lying")
    throw createHumanMotionAbort({
      kind: "base",
      axis: "to",
      value: p.to,
      reason: "a body turns over only while lying",
      fix: "lie down first",
    });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const from: IAutoMovieMotionHumanPose.ILying = AutoMovieMotionHumanPose.lain(
    entry,
  );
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
  const pelvis: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: "hips" },
  })(0).position;
  const keys: IAutoMovieMotionHumanPose.IKey<string>[] = Array.from(
    { length: quarters + 1 },
    (_: unknown, k: number): IAutoMovieMotionHumanPose.IKey<string> => ({
      time: k === 0 ? "turning" : k === quarters ? p.to : instants[k - 1]!,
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {
      any: [
        { window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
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
  });
}
