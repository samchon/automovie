import type {
  IAutoMovieCrowdAgent,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A reader of an obstacle's footprint in the world at a second: as given when still,
 * placed by its motion when moving (its own x to its left, z ahead).
 */
export function prepareFootprint({
  footprint,
  motion,
}: IAutoMovieCrowdAgent.IObstacle): (t: number) => IAutoMovieVector3[] {
  if (motion === undefined) return (): IAutoMovieVector3[] => [...footprint];
  return (t: number): IAutoMovieVector3[] => {
    const { position, yaw }: IAutoMovieCrowdAgent.IObstaclePlacement =
      motion(t);
    const h: number = (yaw * Math.PI) / 180;
    const cos: number = Math.cos(h);
    const sin: number = Math.sin(h);

    // Its own x is its left and its z ahead: (cos h, -sin h) and (sin h, cos h) in the world.
    return footprint.map(
      (c: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: position.x + c.x * cos + c.z * sin,
        y: 0,
        z: position.z - c.x * sin + c.z * cos,
      }),
    );
  };
}
