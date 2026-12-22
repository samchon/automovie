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
  return {
    detail,
    rows: profiles.map((profile) => {
      const plane: IHumanRigFrame = frame(profile);
      const row: AutoMovieVector3Tuple[] = profile.points.map(([s, f]) => put(plane, [s, f, 0]));
      if (!symmetric) return row;
      const other: AutoMovieVector3Tuple[] = row.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z]);
      return [...row, ...other];
    }),
    start: put(frame({ segment: 0, fraction: 0 }), part.start),
    end: put(frame({ segment: points.length - 2, fraction: 1 }), part.end),
  };
}
