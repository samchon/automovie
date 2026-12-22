import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanProfile } from "./IHumanProfile";
import type { IHumanRigFrame } from "./IHumanRigFrame";
import { frameHumanRigLine } from "./frameHumanRigLine";

/** Place the sketches of a part on its rig points. */
export function placeHumanLoftPart(
  part: IHumanLoftPart, joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { path, front, symmetric, detail, profiles, corners, ends } = part;
  const points: AutoMovieVector3Tuple[] = path.map(({ joint, offset }) => {
    const at: AutoMovieVector3Tuple | undefined = joints[joint];
    if (!at) throw new RangeError(`Missing joint: ${joint}`);
    return offset ? V.add(at, offset) : at;
  });
  const across: ReturnType<typeof frameHumanRigLine> | null = points.length > 1 ? frameHumanRigLine({ points, front }) : null;
  const frame = (plane: IHumanProfile["plane"]): IHumanRigFrame => {
    if (plane.type === "placed") return {
      origin: V.add(points[0]!, plane.origin), side: plane.side, front: plane.front, along: V.cross(plane.side, plane.front),
    };
    if (!across) throw new RangeError("A sketch across a path needs two rig points.");
    return across(plane);
  };
  const tip = (segment: number, fraction: number): IHumanRigFrame =>
    across?.({ segment, fraction }) ?? { origin: points[0]!, side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] };
  const put = (
    { origin, side, front: ahead, along }: IHumanRigFrame, [s, f, a]: readonly [number, number, number],
  ): AutoMovieVector3Tuple => V.combine([[1, origin], [s, side], [f, ahead], [a, along]]);
  const drawn: AutoMovieVector3Tuple[][] = profiles.map((profile) => {
    const plane: IHumanRigFrame = frame(profile.plane);
    const row: AutoMovieVector3Tuple[] = profile.points.map(([s, f, rise = 0]) => put(plane, [s, f, rise]));
    return symmetric === "around" ? [...row, ...row.slice(1, -1).reverse().map(reflect)] : row;
  });
  const rows: AutoMovieVector3Tuple[][] = symmetric === "along"
    ? [...drawn.slice(1).reverse().map((row) => row.map(reflect)), ...drawn] : drawn;
  let trust: number[][] | undefined;
  if (profiles.some((profile) => profile.trust)) {
    const half: number[][] = profiles.map((profile) => {
      const row: number[] = profile.trust ? [...profile.trust] : profile.points.map(() => 1);
      return symmetric === "around" ? [...row, ...row.slice(1, -1).reverse()] : row;
    });
    trust = symmetric === "along" ? [...half.slice(1).reverse(), ...half] : half;
  }
  if (!ends) return { detail, rows, corners, trust };
  const end: AutoMovieVector3Tuple = put(tip(points.length - 2, 1), ends.end);
  if (symmetric !== "along" && !ends.start) throw new RangeError("A part that is not symmetric along its path needs a start.");
  const start: AutoMovieVector3Tuple = ends.start ? put(tip(0, 0), ends.start) : reflect(end);
  return { detail, rows, corners, trust, start, end };
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-x, y, z];
}
