import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { performLayered } from "../layered-action/performLayered";
import { footPlaces } from "../workout-planning/standing-exercise/footPlaces";

/** Pass from the feet to the palms and toes, down onto the chest, and jump. */
export function burpee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.IBurpee>,
): ReturnType<typeof performLayered> {
  const { count, timing, palms, toes, floor, footLift, crouch, plank, bottom }: IAutoMovieMotionHumanConditioning.IBurpee =
    context.params;
  const reps: readonly number[] = Array.from(
    { length: count },
    (_, index) => index + 1,
  );
  return performLayered<string>(context, {
    timing: {
      phases: reps.flatMap((n) => [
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
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: [
          ...(["left", "right"] as const).flatMap(
            (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
              ...footPlaces(
                side,
                reps.flatMap((n) => [
                  { leave: `palms${n}`, time: `tucked${n}` },
                  { leave: `takeoff${n}`, time: `landed${n}` },
                ]),
                "ball",
              ).map((foot) => ({ ...foot, lift: footLift })),
              ...reps.flatMap(
                (n): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
                  {
                    effector: { type: "hand", side, surface: "palm" },
                    target: palms[side],
                    start: `palms${n}`,
                    end: `tucked${n}`,
                  },
                  {
                    effector: { type: "foot", side, point: "toe" },
                    target: toes[side],
                    start: `plank${n}`,
                    end: `pressed${n}`,
                    lift: footLift,
                  },
                ],
              ),
            ],
          ),
          ...reps.map(
            (n): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
              effector: { type: "region", region: "sternum" },
              target: floor,
              start: `chest${n}`,
              end: `press${n}`,
            }),
          ),
        ],
        keys: reps.flatMap(
          (n): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
            { time: `palms${n}`, posture: flatHanded(crouch) },
            { time: `plank${n}`, posture: flatHanded(plank) },
            { time: `chest${n}`, posture: flatHanded(bottom) },
            { time: `press${n}`, posture: flatHanded(bottom) },
            { time: `pressed${n}`, posture: flatHanded(plank) },
            { time: `tucked${n}`, posture: flatHanded(crouch) },
            {
              time: `takeoff${n}`,
              posture: { both: { shoulder: 180, raise: 0, elbow: 0 } },
            },
            { time: `landed${n}`, posture: {} },
            { time: `absorbed${n}`, posture: flatHanded(crouch) },
            { time: n === count ? "end" : `lower${n + 1}`, posture: {} },
          ],
        ),
        balance: "free",
        ends: "standing",
        flights: reps.map((n) => ({
          start: `takeoff${n}`,
          end: `landed${n}`,
        })),
      }),
    ],
    decisive: `landed${count}`,
  });
}

/** The authored shape with both hands laid flat unless it poses them. */
function flatHanded(
  pose: IAutoMovieMotionHumanLieDown.IPose,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return {
    ...pose,
    joints: {
      ...HumanHandShape("left", "flat"),
      ...HumanHandShape("right", "flat"),
      ...pose.joints,
    },
    yaw: 0,
    lift: 0,
  };
}
