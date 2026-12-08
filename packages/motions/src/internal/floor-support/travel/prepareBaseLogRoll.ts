import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHeldBase } from "../../entry-support/prepareHeldBase";
import { HALF } from "./HALF";
import { LOG } from "./LOG";
import { admit } from "./admit";
import { count } from "./count";

/** Prepare the original floor template's long-axis keys on its occurrence clock. */
export function prepareBaseLogRoll(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLogRoll,
): IAutoMovieMotionHumanLogRoll.IPrepared {
  if (context.entry.base.kind !== "lying")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "toward",
      value: props.toward,
      reason: "a log roll starts lying",
      fix: "lie down first",
    });
  const p: IAutoMovieMotionHumanLogRoll = admit(props);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const from: IAutoMovieMotionHumanPose.ILying = AutoMovieMotionHumanPose.lain(
    entry,
  );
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
  const pelvis: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: "hips" },
  })(0).position;
  const halves: number = count(p, from.turn, step, pelvis, travel);
  if (!Number.isSafeInteger(halves) || halves < 1 || halves >= 0xffff_ffff)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "halfTurns",
      value: halves,
      reason: "a log roll requires a whole number of half turns",
      fix: "give a positive whole count or a closer floor point",
    });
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
  const part: IAutoMovieMotionHumanLogRoll.IPrepared["part"] = AutoMovieMotionHumanPose.keys(
    context,
    {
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
    },
  );
  const base: IAutoMovieMotionHumanLogRoll.IPrepared["base"] = {
    ...prepareHeldBase(context, { phases }, "lying"),
    // The rolling collider replaces the initial fixed body contact.
    contacts: [],
    ends: context.entry.base,
  };
  return { phases, base, part };
}
