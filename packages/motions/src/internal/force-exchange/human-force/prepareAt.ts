import type {
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieMotionHumanSustainedForceValue,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A sustained force's value at a film second.
 *
 * @param force The force.
 * @returns The reader of world newtons; zero outside its span.
 */
export function prepareAt(
  force: IAutoMovieMotionHumanSustainedForce,
): (t: number) => IAutoMovieVector3 {
  const { start, end }: IAutoMovieMotionHumanSustainedForce = force;
  const value: IAutoMovieMotionHumanSustainedForceValue = force.force;
  const read: (t: number) => IAutoMovieVector3 =
    value.type === "rule"
      ? (t: number): IAutoMovieVector3 => value.read(t)
      : (): IAutoMovieVector3 => value.value;
  return (t: number): IAutoMovieVector3 =>
    start <= t && t < end ? read(t) : { x: 0, y: 0, z: 0 };
}
