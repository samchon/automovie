import type {
  IAutoMovieCrowdAgent,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A reader of an obstacle's velocity at a second, by a central difference of its motion
 * over a millisecond; zero for a still one.
 */
export function prepareVelocity({
  motion,
}: IAutoMovieCrowdAgent.IObstacle): (t: number) => IAutoMovieVector3 {
  if (motion === undefined)
    return (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 });
  const h: number = 5e-4;
  const span: number = 2 * h;
  return (t: number): IAutoMovieVector3 => {
    const a: IAutoMovieVector3 = motion(t - h).position;
    const b: IAutoMovieVector3 = motion(t + h).position;
    return { x: (b.x - a.x) / span, y: 0, z: (b.z - a.z) / span };
  };
}
