import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import type { ISpan } from "./ISpan";
import type { IThinWidth } from "./IThinWidth";
import { thinEdge } from "./thinEdge";

/**
 * Prepare the widths of a solid that would fall through a division of the surface.
 *
 * @param own The box around the solid in its own axes, about the origin of its link.
 * @param size Edge of the surface that its other widths need, metres.
 * @param reach How far from the surface along its normal the solid still counts, metres.
 * @returns Gives them for a place of the link. Most solids have none.
 */
export function prepareThinWidths(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
  own: ISpan,
  size: number,
  reach: number,
): (place: IAutoMovieRigidTransform) => readonly IThinWidth[] {
  const widths: readonly number[] = own.most.map((value, axis) => value - own.least[axis]!);
  const widest: number = Math.max(...widths);
  // Both widths across the axis of a round solid are one.
  const rod: boolean = solid.kind === "capsule" || solid.kind === "cylinder";
  const thin: IAxis[] = [];
  for (const [axis, width] of widths.entries()) {
    const edge: number = thinEdge(width, widest);
    if (edge >= size || (rod && axis === 2)) continue;
    const round: boolean = rod && axis === 0;
    thin.push({
      along: rotateVector(solid.transform.rotation, UNITS[round ? 1 : axis]!),
      round,
      half: width / 2,
      size: edge,
    });
  }
  if (thin.length === 0) return () => NONE;
  const middle: IAutoMovieVector3 = rotateVector(solid.transform.rotation, {
    x: (own.least[0]! + own.most[0]!) / 2,
    y: (own.least[1]! + own.most[1]!) / 2,
    z: (own.least[2]! + own.most[2]!) / 2,
  });
  return ({ position, rotation }) => {
    const at: IAutoMovieVector3 = add(position, rotateVector(rotation, middle));
    return thin.map(({ along, ...rest }) => ({
      ...rest,
      middle: at,
      along: rotateVector(rotation, along),
      reach,
    }));
  };
}

/** A thin width in the axes of the link. */
type IAxis = Pick<IThinWidth, "along" | "round" | "half" | "size">;

const NONE: readonly IThinWidth[] = [];

/** The axes of a solid. */
const UNITS: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
