import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanRigFrame } from "./IHumanRigFrame";
import { frameHumanLoftPart } from "./frameHumanLoftPart";

/** Place the sketches of a part on its rig points. */
export function placeHumanLoftPart(
  part: IHumanLoftPart, joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { symmetric, detail, profiles, corners, ends } = part;
  const frame: ReturnType<typeof frameHumanLoftPart> = frameHumanLoftPart(part, joints);
  const put = (
    { origin, side, front: ahead, along }: IHumanRigFrame, [s, f, a]: readonly [number, number, number],
  ): AutoMovieVector3Tuple => V.combine([[1, origin], [s, side], [f, ahead], [a, along]]);
  const drawn: AutoMovieVector3Tuple[][] = profiles.map((profile) => {
    const plane: IHumanRigFrame = frame.sketch(profile.plane);
    const row: AutoMovieVector3Tuple[] = profile.points.map(([s, f, rise = 0]) => put(plane, [s, f, rise]));
    return symmetric === "around" ? [...row, ...row.slice(1, -1).reverse().map(reflect)] : row;
  });
  const rows: AutoMovieVector3Tuple[][] = symmetric === "along"
    ? [...drawn.slice(1).reverse().map((row) => row.map(reflect)), ...drawn] : drawn;
  if (!ends) return { detail, rows, corners };
  const end: AutoMovieVector3Tuple = put(frame.tip(frame.last, 1), ends.end);
  if (symmetric !== "along" && !ends.start) throw new RangeError("A part that is not symmetric along its path needs a start.");
  const start: AutoMovieVector3Tuple = ends.start ? put(frame.tip(0, 0), ends.start) : reflect(end);
  return { detail, rows, corners, start, end };
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-x, y, z];
}
