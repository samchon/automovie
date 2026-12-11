import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SIDES } from "../reference-frames/SIDES";
import { standingExerciseFeet } from "../workout-planning/standing-exercise/standingExerciseFeet";
import { standingWorkoutUpright } from "../workout-planning/standing-workout/standingWorkoutUpright";

/** Transfer from feet to palms and toes, bear the chest, then tuck and jump. */
export function prepareBurpee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.IBurpee>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  for (const side of SIDES) AutoMovieMotionHumanEntry.free(context, { side, axis: "palms" });
  const { count, timing, palms, toes, floor, footLift, crouch, plank, bottom } = context.params;
  const { above, integer } = AutoMovieMotionHumanRefusal.Bound;
  const reps: number[] = Array.from({ length: integer("count", count) }, (_, index: number): number => index + 1);
  for (const [name, seconds] of Object.entries(timing)) above(`timing.${name}`, seconds, 0, "s");
  above("footLift", footLift, 0, "m");
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: reps.flatMap((n: number): IAutoMovieMotionHumanPhases.IPhase[] => [
      { name: `lower${n}`, length: timing.enter, fixed: true },
      { name: `palms${n}`, length: timing.stretch, fixed: true },
      { name: `plank${n}`, length: timing.lower, fixed: true },
      { name: `chest${n}`, length: timing.hold, fixed: true },
      { name: `press${n}`, length: timing.press, fixed: true },
      { name: `pressed${n}`, length: timing.tuck, fixed: true },
      { name: `tucked${n}`, length: timing.drive, fixed: true },
      { name: `takeoff${n}`, length: timing.fly, fixed: true },
      { name: `landed${n}`, length: timing.absorb, fixed: true },
      { name: `absorbed${n}`, length: timing.return, fixed: true },
    ]),
  });
  const home = standingWorkoutUpright(context.entry.posture.joints);
  const shape = (pose: IAutoMovieMotionHumanLieDown.IPose): IAutoMovieMotionHumanExerciseKey.IKey =>
    ({ ...pose, yaw: 0, lift: 0 });
  const down = shape(crouch);
  const long = shape(plank);
  const chest = shape(bottom);
  const rise = standingWorkoutUpright({
    ...home.joints,
    leftUpperArm: [180, 0, 0], rightUpperArm: [180, 0, 0],
    leftLowerArm: [0, 0, 0], rightLowerArm: [0, 0, 0],
  });
  const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = SIDES.flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
      ...standingExerciseFeet(context, side, reps.flatMap((n: number) => [
        { leave: `palms${n}`, time: `tucked${n}` },
        { leave: `takeoff${n}`, time: `landed${n}` },
      ]), "ball").map((contact) => ({ ...contact, lift: footLift })),
      ...reps.flatMap((n: number): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
        { effector: { type: "hand", side, surface: "palm" }, target: palms[side], start: `palms${n}`, end: `tucked${n}` },
        { effector: { type: "foot", side, point: "toe" }, target: toes[side], start: `plank${n}`, end: `pressed${n}`, lift: footLift },
      ]),
    ],
  );
  contacts.push(...reps.map((n: number): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
    effector: { type: "region", region: "sternum" },
    target: floor,
    start: `chest${n}`, end: `press${n}`,
  })));
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases, contacts, ends: "standing", balance: "free",
      keys: reps.flatMap((n: number): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
        { time: `palms${n}`, posture: down },
        { time: `plank${n}`, posture: long },
        { time: `chest${n}`, posture: chest },
        { time: `press${n}`, posture: chest },
        { time: `pressed${n}`, posture: long },
        { time: `tucked${n}`, posture: down },
        { time: `takeoff${n}`, posture: rise },
        { time: `landed${n}`, posture: home },
        { time: `absorbed${n}`, posture: down },
        { time: n === count ? "end" : `lower${n + 1}`, posture: home },
      ]),
      flights: reps.map((n: number) => ({ start: `takeoff${n}`, end: `landed${n}` })),
    }),
    parts: [],
    decisive: `landed${count}`,
  });
}
