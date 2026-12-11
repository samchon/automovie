import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePlanarSupport } from "../../kinematics/AutoMovieEnginePlanarSupport";
import { readPlanarSupportRadialExtent } from "./readPlanarSupportRadialExtent";

/** Forward closure when all native joint intervals are singletons. */
export function readLockedPlanarSupport(
  props: AutoMovieEnginePlanarSupport.IProps,
  roundoff: number,
  angleRoundoff: number,
): AutoMovieEnginePlanarSupport.IPose | undefined {
  const { root, links, joints, terminal } = props;
  const first: number = joints[0].minimum;
  const second: number = first + joints[1].minimum;
  const third: number = second + joints[2].minimum;
  const fourth: number = third + joints[3].minimum;
  const directions: AutoMovieEnginePlanarSupport.IPose["directions"] = [first, second, third, fourth];
  const side: number = Math.sin(joints[1].minimum);
  const bend: -1 | 1 = Math.abs(side) <= angleRoundoff ? props.bend ?? -1 : side > 0 ? -1 : 1;
  if (props.bend !== undefined && props.bend !== bend) return undefined;

  const floor: number = props.floor - root.y;
  let y: number = 0;
  let z: number = 0;
  const output: IAutoMovieVector3[] = [];
  for (const [i, link] of links.entries()) {
    const direction: number = directions[i]!;
    const sine: number = Math.sin(direction);
    const next: number = y - link.length * Math.cos(direction);
    const bottom: number = Math.min(y, next) - readPlanarSupportRadialExtent(link, sine);
    if (bottom < floor - roundoff) return undefined;
    if (i === 3 && Math.abs(bottom - floor - (terminal.lift ?? 0)) > roundoff)
      return undefined;
    y = next;
    z += link.length * sine;
    output.push({ x: root.x, y: root.y + y, z: root.z + z });
  }
  if (z < terminal.minimum - root.z - roundoff || z > terminal.maximum - root.z + roundoff)
    return undefined;
  const end: IAutoMovieVector3 = output[3]!;
  return {
    points: [
      { ...root }, output[0]!, output[1]!, output[2]!,
      { ...end, z: Math.max(terminal.minimum, Math.min(terminal.maximum, end.z)) },
    ],
    directions,
    bend,
  };
}
