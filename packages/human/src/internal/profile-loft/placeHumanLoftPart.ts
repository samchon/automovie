import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanRigFrame } from "./IHumanRigFrame";
import { frameHumanRigLine } from "./frameHumanRigLine";

/** Place the sketches of a part on its rig points. */
export function placeHumanLoftPart(
  part: IHumanLoftPart, joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { path, front, symmetric, detail, profiles } = part;
  const points: AutoMovieVector3Tuple[] = path.map(({ joint, offset }) => {
    const at: AutoMovieVector3Tuple | undefined = joints[joint];
    if (!at) throw new RangeError(`Missing joint: ${joint}`);
    return offset ? V.add(at, offset) : at;
  });
  const frame = frameHumanRigLine({ points, front });
  const put = (
    { origin, side, front: ahead, along }: IHumanRigFrame, [s, f, a]: readonly [number, number, number],
  ): AutoMovieVector3Tuple => V.combine([[1, origin], [s, side], [f, ahead], [a, along]]);
  const drawn: AutoMovieVector3Tuple[][] = profiles.map((profile) => {
    const plane: IHumanRigFrame = frame(profile);
    const row: AutoMovieVector3Tuple[] = profile.points.map(([s, f]) => put(plane, [s, f, 0]));
    return symmetric === "around" ? [...row, ...row.slice(1, -1).reverse().map(reflect)] : row;
  });
  const end: AutoMovieVector3Tuple = put(frame({ segment: points.length - 2, fraction: 1 }), part.end);
  if (symmetric === "along")
    return { detail, rows: [...drawn.slice(1).reverse().map((row) => row.map(reflect)), ...drawn], start: reflect(end), end };
  if (!part.start) throw new RangeError("A part that is not symmetric along its path needs a start.");
  return { detail, rows: drawn, start: put(frame({ segment: 0, fraction: 0 }), part.start), end };
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-x, y, z];
}
