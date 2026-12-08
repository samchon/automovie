import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The neck and head joints that follow the guard facing. */
export const HUMAN_GUARD_TURNED_JOINTS: readonly {
  bone: "neck" | "head";
  angles: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly [number, number, number] | undefined;
}[] = [
  { bone: "neck", angles: (posture) => posture.joints.neck },
  { bone: "head", angles: (posture) => posture.joints.head },
];
