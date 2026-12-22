import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanProfile } from "./IHumanProfile";
import type { IHumanRigFrame } from "./IHumanRigFrame";
import { frameHumanRigLine } from "./frameHumanRigLine";

/** Frames of a part's sketches and of the rig points that carry its two ends. */
export function frameHumanLoftPart(
  { path, front }: Pick<IHumanLoftPart, "path" | "front">, joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
): { sketch(plane: IHumanProfile["plane"]): IHumanRigFrame; tip(segment: number, fraction: number): IHumanRigFrame; last: number } {
  const points: AutoMovieVector3Tuple[] = path.map(({ joint, offset }) => {
    const at: AutoMovieVector3Tuple | undefined = joints[joint];
    if (!at) throw new RangeError(`Missing joint: ${joint}`);
    return offset ? V.add(at, offset) : at;
  });
  const across: ReturnType<typeof frameHumanRigLine> | null = points.length > 1 ? frameHumanRigLine({ points, front }) : null;
  return {
    last: points.length - 2,
    sketch(plane) {
      if (plane.type === "placed") return {
        origin: V.add(points[0]!, plane.origin), side: plane.side, front: plane.front, along: V.cross(plane.side, plane.front),
      };
      if (!across) throw new RangeError("A sketch across a path needs two rig points.");
      return across(plane);
    },
    tip: (segment, fraction) =>
      across?.({ segment, fraction }) ?? { origin: points[0]!, side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] },
  };
}
