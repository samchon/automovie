import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigLink } from "@automovie/interface";
import { AutoMoviePhysicsFluidDrag } from "@automovie/physics";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Let the wind push each limb with the leaves that its beam declares.
 *
 * A rig has no solid for leaves. So the link of the limb is pushed as much harder as its solids and leaves
 * together show more than the solids alone, both at the drag of 1 that the declaration of a beam counts with.
 *
 * That is exact at rest for a stream along the way in which the limb bends. From any other side the solids
 * show another area, and the leaves count in proportion to it. They push where the solids are and not evenly along the
 * limb.
 *
 * @param links The links of the rig. A measured drag on them holds the leaves already and stays.
 * @returns `links` itself when no limb has leaves to add.
 */
export function modelLeaves(
  source: Pick<IModelSource, "affordances">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): readonly IAutoMovieRigLink[] {
  const areas: ReadonlyMap<string, number> = new Map(
    source.affordances.flatMap(({ id, beam }): readonly (readonly [string, number])[] =>
      (beam !== undefined && beam.leaves > 0 ? [[id, beam.leaves * (beam.drag ?? 1)]] : [])),
  );
  if (areas.size === 0 || links.some(({ flow }) => flow?.drag !== undefined)) return links;
  const drags: Map<string, number> = new Map();
  let known: ReadonlyMap<string, IAutoMovieRigLink> | undefined;
  for (const { id, child, motion } of tree.joints) {
    const area: number | undefined = areas.get(id);
    const frame = tree.frames.get(child);
    if (area === undefined || frame === undefined || motion.type !== "axes" || motion.axes.length === 0) continue;
    known ??= new Map(links.map((link) => [link.id, link]));
    const link: IAutoMovieRigLink | undefined = known.get(child);
    // A limb reaches out along the X of its joint.
    const shown: number = link === undefined ? 0 : AutoMoviePhysicsFluidDrag.measureArea({
      links: [link],
      frames: tree.frames,
      out: AutoMovieGeometryQuaternion.rotateVector(
        frame.rotation,
        AutoMovieGeometryVector3.cross(motion.axes[0]!.direction, { x: 1, y: 0, z: 0 }),
      ),
      flow: { drag: 1 },
    }).value;
    const drag: number = (shown + area) / shown;
    if (shown > 0 && !AutoMovieGeometryMath.overflowsBinary64(drag)) drags.set(child, drag);
    else
      report.push(rigFinding({
        kind: "missing",
        severity: "warning",
        segments: ["joints", id, "beam", "leaves"],
        value: area,
        expected: "A limb with a solid that meets the wind which bends it",
        reason: `The limb of "${id}" shows ${shown} square metres where the wind bends it, so its leaves have nothing to push. The wind passes them.`,
        fix: "Give a part that the joint carries a solid.",
      }));
  }
  return drags.size === 0
    ? links
    : links.map((link): IAutoMovieRigLink => {
        const drag: number | undefined = drags.get(link.id);
        return drag === undefined ? link : { ...link, flow: { ...link.flow, drag } };
      });
}
