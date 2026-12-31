import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeRigSite } from "../clip-fitting/placeRigSite";
import { frameOfLink } from "../frame-moving/frameOfLink";
import type { IPasses } from "../leg-solving/IPasses";
import { SMALL } from "../pose-solve/SMALL";

/**
 * Give a part whose chain is straight in its start the posture in which it was solved last, to begin its search there.
 *
 * A straight chain that may bend to either side shows none, so two neighbouring moments could fold it to
 * different sides and the way between them would lead through its full length. The departure still counts from
 * the start. So the posture decides the side alone, and a joint that nothing asks for goes back to where it starts.
 *
 * A chain that is bent in its start, or that can bend to one side alone, has its side already.
 *
 * @param pose Every body where the part starts.
 * @param stood The last solved values of the coordinates that start at their rest, by body.
 * @returns `null` where no chain of the part needs it.
 */
export function standFolded(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  sweepTree: IPasses["sweepTree"],
  pose: IAutoMovieResolvedPose,
  { unknowns }: Pick<IAutoMovieResolvedPart, "unknowns">,
  stood: ReadonlyMap<number, ReadonlyMap<number, number>>,
): IAutoMovieResolvedPose | null {
  const folded: Map<number, Float64Array> = new Map();
  for (const { body, coordinates } of unknowns) {
    const known: ReadonlyMap<number, number> | undefined = stood.get(body);
    const start: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
      (one) => one.body === body,
    );
    if (known === undefined || start === undefined) continue;
    const { rig } = bodies[body]!;
    const hinges: readonly number[] = Array.from(coordinates).filter(
      (coordinate) => {
        const { link, unit, least, most } = rig.coordinates[coordinate]!;
        const value: number = start.values[coordinate]!;
        const bend: number = (known.get(coordinate) ?? value) - value;
        return unit === "deg" && link > 0 && rig.links[link]!.count === 1 &&
          Math.abs(bend) * (Math.PI / 180) > SMALL && least < value && value < most &&
          coordinates.some((other) => rig.coordinates[other]!.link === rig.links[link]!.parent);
      },
    );
    if (hinges.length === 0) continue;
    const swept = sweepTree({ rig, pose: start, want: {} });
    if (
      !swept.success ||
      !hinges.some((one) => isStraight(rig, swept.value.frames, rig.coordinates[one]!.link))
    )
      continue;
    const values: Float64Array = start.values.slice();
    for (const coordinate of coordinates) {
      const value: number | undefined = known.get(coordinate);
      if (value !== undefined) values[coordinate] = value;
    }
    folded.set(body, values);
  }
  return folded.size === 0
    ? null
    : {
        bodies: pose.bodies.map((one) => {
          const values: Float64Array | undefined = folded.get(one.body);
          return values === undefined ? one : { ...one, values };
        }),
      };
}

/** Whether all that a link leads to lies in line with its joint and the joint before it. */
function isStraight(
  rig: IAutoMovieResolvedRig,
  frames: Float64Array,
  link: number,
): boolean {
  const { links } = rig;
  const { position: joint } = frameOfLink(frames, link);
  const upper: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    joint,
    frameOfLink(frames, links[link]!.parent).position,
  );
  const next: readonly number[] = [...links.keys()].filter(
    (one) => links[one]!.parent === link,
  );
  const lower: readonly IAutoMovieVector3[] = (next.length > 0
    ? next.map((one) => frameOfLink(frames, one).position)
    : [...rig.sites.keys()].filter((one) => rig.sites[one]!.link === link).map((one) =>
        placeRigSite(rig, frames, one).position))
    .map((one) => AutoMovieGeometryVector3.subtract(one, joint))
    .filter((one) => AutoMovieGeometryVector3.length(one) > 0);
  return AutoMovieGeometryVector3.length(upper) > 0 && lower.length > 0 && lower.every((one) =>
    AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(upper, one)) <= SMALL * AutoMovieGeometryVector3.length(upper) * AutoMovieGeometryVector3.length(one));
}
