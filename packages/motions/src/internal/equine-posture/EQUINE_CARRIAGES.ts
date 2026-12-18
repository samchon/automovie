import type { IAutoMovieMotionEquine } from "@automovie/interface";

/** Each carriage's neck and head pitch, degrees, positive lowering: authored. */
export const EQUINE_CARRIAGES: Readonly<
  Record<IAutoMovieMotionEquine.Carriage, readonly [number, number]>
> = {
  doze: [25, 10],
  flehmen: [-10, -40],
  yawn: [5, -25],
};
