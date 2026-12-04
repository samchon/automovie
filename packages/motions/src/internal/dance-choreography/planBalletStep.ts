import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallet,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionClockInstant,
} from "@automovie/interface";

import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import type { IBalletStepAdmitted } from "./IBalletStepAdmitted";
import { admitBalletStep } from "./admitBalletStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareDanceBeats } from "./prepareDanceBeats";
import { DANCE_BPM } from "./DANCE_BPM";
import { prepareBalletPositionTrajectory } from "./prepareBalletPositionTrajectory";
import { prepareBalletPirouetteTrajectory } from "./prepareBalletPirouetteTrajectory";
import { prepareBalletJeteTrajectory } from "./prepareBalletJeteTrajectory";
import { danceFootworkCompose } from "./danceFootworkCompose";

/**
 * Plan a ballet position, pirouette or grand jeté to an authored beat.
 *
 * Positions use the five numbered stances. Turns use one or two rotations.
 * Turnout and the leap's split are bounded by signed default hip limits in
 * degrees. Hip turnout is one component of whole-leg turnout, as measured
 * by Quanbeck et al. (2017, DOI 10.1080/02640414.2016.1164335).
 *
 * @param context The dancer, figure parameters and optional cue track.
 * @returns The plan with its beat events and bearing contacts.
 * @throws {AutoMovieMotionHumanRefusal} For turnout or split outside the hip
 *   limits, position outside one to five, turns outside one or two, or
 *   inadmissible beat timing.
 */
export function planBalletStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallet.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanBallet.IParams = context.params;
  const hips: Record<AutoMovieHumanSide, AutoMovieHumanoidBone> = {
    left: "leftUpperLeg",
    right: "rightUpperLeg",
  };
  const outward: number = Math.min(
    AutoMovieMotionHumanLimits.limit({ bone: hips.left, motion: "external" }) ?? 0,
    AutoMovieMotionHumanLimits.limit({ bone: hips.right, motion: "external" }) ?? 0,
  );
  const { turnout, turns }: IBalletStepAdmitted = admitBalletStep(p, outward);
  if (p.kind === "grandJete") {
    const leading: AutoMovieHumanSide = p.side ?? "right";
    const reach: number =
      (AutoMovieMotionHumanLimits.limit({ bone: hips[leading], motion: "flexion" }) ?? 0) +
      // The extension's limit is signed (the range's low end): the split
      // adds its magnitude.
      Math.abs(
        AutoMovieMotionHumanLimits.limit({
          bone: hips[leading === "left" ? "right" : "left"],
          motion: "extension",
        }) ?? 0,
      );
    const split: number = p.split ?? 150;
    if (split <= 0 || split > reach)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "split",
        value: split,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: reach,
          unit: "degrees",
        },
        reason: `a split of ${split} degrees exceeds the hips' flexion and extension, ${reach.toFixed(0)} degrees together`,
        fix: `split at most ${reach.toFixed(0)} degrees`,
      });
  }
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    p.count ?? 4,
  );
  const beats: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
    context,
    p.bpm ?? DANCE_BPM,
    p.kind === "position"
      ? count + 1
      : p.kind === "pirouette"
        ? 2 + turns
        : 2,
    p.lock,
  );
  const trajectory: IAutoMovieMotionHumanDanceTrajectory =
    p.kind === "position"
      ? prepareBalletPositionTrajectory(context, beats, turnout)
      : p.kind === "pirouette"
        ? prepareBalletPirouetteTrajectory(context, beats, turnout)
        : prepareBalletJeteTrajectory(context, beats);
  const marked: IAutoMovieMotionClockInstant[] = [
    ...trajectory.instants,
    ...Array.from(
      { length: beats.count },
      (_: unknown, i: number): number => i + 1,
    )
      .filter((k: number): boolean => beats.at(k) <= trajectory.end)
      .map(
        (k: number): IAutoMovieMotionClockInstant => ({
          name: `beat${k}`,
          time: beats.at(k),
        }),
      ),
  ];
  return danceFootworkCompose(
    context.body,
    context.entry.posture,
    {
      ...trajectory,
      instants: marked.some(
        (i: IAutoMovieMotionClockInstant): boolean => i.name === "relax",
      )
        ? marked
        : [...marked, { name: "relax", time: beats.at(beats.count) }],
    },
    { kind: "ground" },
  );
}
