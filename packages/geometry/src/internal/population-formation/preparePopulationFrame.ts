import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Carry points between the frame of a population and the frame about it. */
export function preparePopulationFrame({
  anchor,
  facingDeg,
}: Pick<IAutoMoviePopulationPlacement, "anchor" | "facingDeg">): {
  world: (point: IAutoMovieVector3) => IAutoMovieVector3;
  local: (point: { x: number; z: number }) => IAutoMovieVector3;
} {
  const radians: number = (facingDeg * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  const { x: ax, y: ay, z: az } = anchor;
  return {
    world: ({ x, y, z }): IAutoMovieVector3 => ({
      x: ax + x * cosine + z * sine,
      y: ay + y,
      z: az - x * sine + z * cosine,
    }),
    // A plan alone: it lies at the height of the anchor.
    local: ({ x, z }): IAutoMovieVector3 => ({
      x: (x - ax) * cosine - (z - az) * sine,
      y: 0,
      z: (x - ax) * sine + (z - az) * cosine,
    }),
  };
}
