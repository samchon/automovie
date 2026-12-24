import type {
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import type { ICarrierBox } from "./ICarrierBox";
import { environmentFrame } from "./environmentFrame";

/** Prepare boxes that are asked for how deep they stand in each other, however they are turned. */
export function carrierBoxes(extents: readonly IAutoMovieModelProducts.IExtent[]): ICarrierBox[] {
  const cores: ISeparationCore[] = extents.map(({ min, max }) =>
    prepareSeparationCore({
      id: "",
      material: "",
      kind: "box",
      transform: environmentFrame({
        x: (min.x + max.x) / 2,
        y: (min.y + max.y) / 2,
        z: (min.z + max.z) / 2,
      }),
      halfExtents: {
        x: (max.x - min.x) / 2,
        y: (max.y - min.y) / 2,
        z: (max.z - min.z) / 2,
      },
    }));
  const work = createSeparationWorkspace(cores);
  const found: ISeparation = createSeparation();
  const place = ({ position, rotation }: IAutoMovieRigidTransform): Float64Array =>
    Float64Array.of(position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w);
  const boxes: ICarrierBox[] = extents.map(({ min, max }, i) => ({
    reach: Math.hypot(
      Math.max(-min.x, max.x),
      Math.max(-min.y, max.y),
      Math.max(-min.z, max.z),
    ),
    depth: (at, other, stands) => {
      const { x, y, z } = at.position;
      const { position } = stands;
      if (
        Math.hypot(x - position.x, y - position.y, z - position.z) >= boxes[i]!.reach + other.reach
      )
        return 0;
      return separateCores(cores[i]!, place(at), 0, cores[boxes.indexOf(other)]!, place(stands), 0, 0, work, found)
        ? Math.max(0, -found.distance)
        : 0;
    },
  }));
  return boxes;
}
