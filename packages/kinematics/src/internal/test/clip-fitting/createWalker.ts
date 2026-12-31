import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IWalk } from "./IWalk";

/**
 * A rig with the legs of a walker: hinges, one site under each leg and one end for each.
 *
 * @param turned The attitude of the own axes of a link in the common pose, by its number.
 *   Absent, all are upright. It changes no place, only the frames and axes of the rig.
 */
export function createWalker(legs: readonly IWalk.ILeg[], turned: (link: number) => IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity): IAutoMovieRig {
  const axes: readonly IAutoMovieQuaternion[] = Array.from({ length: 1 + 2 * legs.length }, (_, link) => (link ? turned(link) : AutoMovieGeometryQuaternion.identity()));
  const back = (link: number): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.inverse(axes[link]!);
  const inside = (link: number, position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): IAutoMovieRigidTransform => ({
    position: AutoMovieGeometryQuaternion.rotateVector(back(link), position),
    rotation: AutoMovieGeometryQuaternion.multiply(back(link), rotation),
  });
  const joint = (id: string, parent: string, link: number, frame: IAutoMovieRigidTransform): IAutoMovieRigJoint => ({
    id, parent, child: id, frame,
    motion: {
      type: "axes",
      axes: [{ id: "bend", motion: "turn", direction: AutoMovieGeometryQuaternion.rotateVector(back(link), { x: 1, y: 0, z: 0 }), range: { least: -170, most: 170 }, rest: 0 }],
    },
  });
  return {
    type: "rig", id: "walker", materials: [],
    links: ["carrier", ...legs.flatMap(({ id }) => [`${id}-upper`, `${id}-lower`])].map((id) => ({ id, mass: null, solids: [] })),
    joints: legs.flatMap(({ id, hip, upper }, index) => [
      joint(`${id}-upper`, "carrier", 2 * index + 1, inside(0, hip, axes[2 * index + 1]!)),
      joint(`${id}-lower`, `${id}-upper`, 2 * index + 2, inside(2 * index + 1, { x: 0, y: -upper, z: 0 }, axes[2 * index + 2]!)),
    ]),
    sites: legs.map(({ id, lower }, index) => ({
      id: `${id}-tip`, surface: { type: "point" },
      on: { type: "link", id: `${id}-lower`, frame: inside(2 * index + 2, { x: 0, y: -lower, z: 0 }, { x: 1, y: 0, z: 0, w: 0 }) },
    })),
    ends: legs.map(({ id, hip, upper, lower }) => ({
      id, from: "carrier", site: `${id}-tip`,
      rest: { position: { x: hip.x, y: hip.y - upper - lower, z: hip.z }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    })),
  };
}
