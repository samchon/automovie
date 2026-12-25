import type {
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";

type Point = IAutoMovieVector3;
type Triple = [number, number, number];

/** Points, directions and rings all use left/up/forward, in metres where they are places. */
const canonical = {
  unitsPerMetre: 1,
  point: (v: Point): Point => ({ ...v }),
  direction: (v: Point): Point => ({ ...v }),
  ring: (v: Point): Triple => [v.x, v.y, v.z],
};

const millimetres: typeof canonical = {
  unitsPerMetre: 1000,
  point: (v) => ({ x: v.z / 1000, y: v.y / 1000, z: v.x / 1000 }),
  direction: (v) => ({ x: v.z, y: v.y, z: v.x }),
  ring: (v) => [v.z / 1000, v.y / 1000, v.x / 1000],
};

/** An unknown lateral convention cannot establish which hand a point belongs to. */
export function humanObservationFrame(
  frame: IAutoMovieHumanInput.IObservation["frame"],
): typeof canonical | null {
  if (frame === "left-up-forward-m") return canonical;
  if (frame === "forward-up-left-mm") return millimetres;
  return null;
}
