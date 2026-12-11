import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { UP } from "../reference-frames/UP";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

type Cue =
  | "kick"
  | "handsDown"
  | "inverted"
  | "firstHandUp"
  | "release"
  | "firstFootDown"
  | "feetDown"
  | "relax";

/** Lay each tumbling skill's contact order, flights and keyed poses on one clock. */
export function prepareTumblingCourse(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.Tumble>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.planted(context);
  const p: IAutoMovieMotionHumanGymnastics.Tumble = context.params;
  if (AutoMovieEngineQuaternion.rotateVectorY(
    AutoMovieMotionHumanPose.heading(p.inverted.posture),
    UP,
  ) >= 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "inverted.posture",
      value: p.inverted.posture,
      reason: "the two-palm key must turn the athlete upside down",
      fix: "author an inverted pose reached on both palms",
    });
  const vault: boolean = p.kind === "handspringVault";
  const sideways: boolean = p.kind === "cartwheel" || p.kind === "roundOff";
  const lead: AutoMovieHumanSide = p.kind === "handspringVault" ? "left" : p.lead;
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const beats: readonly (readonly [Cue, IAutoMovieMotionHumanGymnastics.IBeat])[] = [
    ["kick", p.kick],
    ["handsDown", p.handsDown],
    ["inverted", p.inverted],
    ...(p.kind === "cartwheel"
      ? [["firstHandUp", p.firstHandUp], ["firstFootDown", p.firstFootDown]] as const
      : [["release", p.release]] as const),
    ["feetDown", p.feetDown],
    ["relax", p.relax],
  ];
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: beats.map(([cue, beat], index) => ({
      name: index === 0 ? "approach" as const : beats[index - 1]![0],
      length: HumanMotionBound.above(
        `${cue}.seconds`, beat.seconds, 0, "s",
      ),
      fixed: true,
      event: false,
    })),
    names: { end: "relax" as const },
  });
  const contacts: readonly IAutoMovieMotionHumanBase.ISupportContact<Cue>[] = [
    {
      ...AutoMovieMotionHumanFoot.entryContact<Cue>(context, lead),
      end: vault ? "kick" : "handsDown",
    },
    { ...AutoMovieMotionHumanFoot.entryContact<Cue>(context, trail), end: "kick" },
    {
      effector: { type: "hand", side: lead, surface: "palm" },
      target: p.hands[lead],
      start: "handsDown",
      end: p.kind === "cartwheel" ? "firstHandUp" : "release",
    },
    {
      effector: { type: "hand", side: trail, surface: "palm" },
      target: p.hands[trail],
      start: sideways ? "inverted" : "handsDown",
      end: p.kind === "cartwheel" ? "firstFootDown" : "release",
    },
    {
      effector: { type: "foot", side: trail, point: "sole" },
      target: p.feet[trail],
      start: p.kind === "cartwheel" ? "firstFootDown" : "feetDown",
    },
    {
      effector: { type: "foot", side: lead, point: "sole" },
      target: p.feet[lead],
      start: "feetDown",
    },
  ];
  const flights: readonly IAutoMovieMotionHumanBase.ISupportFlight<Cue>[] = [
    ...(vault ? [{ start: "kick", end: "handsDown" }] as const : []),
    ...(p.kind === "cartwheel" ? [] : [{ start: "release", end: "feetDown" }] as const),
  ];
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.support(context, {
    phases,
    contacts,
    flights,
    keys: beats.map(([time, { posture }]) => ({ time, posture })),
    balance: "free",
    ends: "standing",
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base,
    parts: [],
    family: p.kind,
    decisive: p.kind === "cartwheel" ? "inverted" : "feetDown",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    }),
  });
}
