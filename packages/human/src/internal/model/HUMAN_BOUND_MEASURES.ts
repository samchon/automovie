import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanInput,
} from "@automovie/interface";

/** What a joint needs beside its radius before a drawing can be bound to it. */
export const HUMAN_BOUND_MEASURES: Partial<Record<
  AutoMovieHumanJointName,
  keyof Pick<IAutoMovieHumanInput.IObservation, "section" | "wristRadius" | "foot">
>> = {
  hips: "section",
  spine: "section",
  chest: "section",
  leftHand: "wristRadius",
  rightHand: "wristRadius",
  leftFoot: "foot",
  rightFoot: "foot",
};
