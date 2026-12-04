import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadTapeSource } from "@automovie/interface";
import { AutoMovieHumanHeadTapeStation } from "../../../generation/AutoMovieHumanHeadTapeStation";

export function plane(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  front: number,
  back: number,
): IAutoMovieHumanHeadTapeSource.IPlane {
  if (
    front < back || back < reader.source.domain[0] || front > reader.source.domain[1]
  )
    throw new Error(
      "Head tape needs ordered original stations inside its domain",
    );
  const p: AutoMovieVector3Tuple = AutoMovieHumanHeadTapeStation.prepare(
    reader,
    front,
  ).point(0);
  const q: AutoMovieVector3Tuple = AutoMovieHumanHeadTapeStation.prepare(
    reader,
    back,
  ).point(Math.PI);
  if (p[0] <= q[0] || p[1] < q[1])
    throw new Error(
      "Head tape has no front-higher positive sagittal anchor span",
    );
  const b: number = (p[1] - q[1]) / (p[0] - q[0]);
  return {
    a: p[1] - b * p[0],
    b,
    front: p,
    back: q,
    range: { start: back, end: front },
  };
}
