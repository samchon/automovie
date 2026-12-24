import type {
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";

type Point = IAutoMovieVector3;
type Triple = [number, number, number];

/** Skeleton points use left/up/forward metres. Rings retain forward/up/left metres. */
const canonical = {
  unitsPerMetre: 1,
  point: (v: Point): Point => ({ ...v }),
  direction: (v: Point): Point => ({ ...v }),
  ring: (v: Point): Triple => [v.z, v.y, v.x],
};

const millimetres: typeof canonical = {
  unitsPerMetre: 1000,
  point: (v) => ({ x: v.z / 1000, y: v.y / 1000, z: v.x / 1000 }),
  direction: (v) => ({ x: v.z, y: v.y, z: v.x }),
  ring: (v) => [v.x / 1000, v.y / 1000, v.z / 1000],
};

/** An unknown lateral convention cannot establish which hand a point belongs to. */
export function humanObservationFrame(
  frame: IAutoMovieHumanInput.IObservation["frame"],
): typeof canonical | null {
  if (frame === "left-up-forward-m") return canonical;
  if (frame === "forward-up-left-mm") return millimetres;
  return null;
}
