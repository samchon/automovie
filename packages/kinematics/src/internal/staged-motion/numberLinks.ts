import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { ITravelBody } from "./ITravelBody";

/**
 * Write the links of all bodies in one list. The root of a held body hangs on the link
 * that holds it. A link that came off hangs on nothing.
 *
 * @param bodies The bodies, a holder before what it holds.
 * @param first Number of the first link of each body, by the body's number.
 */
export function numberLinks(
  bodies: readonly Pick<ITravelBody, "rig" | "curves" | "first">[],
  first: Int32Array,
): readonly AutoMoviePhysicsClearancePreparing.ILink[] {
  return bodies.flatMap(({ rig, curves, first: root }) => {
    const declared: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
      rig.rig.links.map((link) => [link.id, link]),
    );
    return rig.links.map(({ id, parent, joint }, link) => {
      const { solids } = declared.get(id)!;
      if (curves.parted?.some((one) => one.link === link))
        return { parent: -1, line: null, solids };
      return {
        parent: parent >= 0
          ? root + parent
          : curves.carrier >= 0
            ? first[curves.carrier]! + curves.link
            : -1,
        line: joint >= 0 ? lineOf(rig, joint) : null,
        solids,
      };
    });
  });
}

/** The one line about which a joint turns, or `null` when it slides, has more than one axis or none. */
function lineOf(
  rig: IAutoMovieResolvedRig,
  joint: number,
): IAutoMovieVector3 | null {
  const { motion } = rig.rig.joints![joint]!;
  if (motion.type !== "axes" || motion.axes.length !== 1) return null;
  const [axis] = motion.axes;
  return axis!.motion === "turn" ? axis!.direction : null;
}
