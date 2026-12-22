import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

const STEEL = "#8a8f96";

/**
 * A foot pedal and its floor frame, toe toward `+Z`: the parts `<id>Plate`, on
 * its hinge at the heel, `<id>Heel` behind the hinge, `<id>RailLeft` and
 * `<id>RailRight` beside the plate and `<id>ToeBar` across them.
 *
 * @param id The pedal's name.
 * @param size Length of the plate and height of its middle.
 * @param at The hinge's place on the floor plan.
 * @returns Its parts and their places.
 */
export function declareFootPedal<D extends string>(
  id: string,
  size: Readonly<Record<"length" | "height", Bind<D>>>,
  at: Readonly<Record<"x" | "z", Bind<D>>>,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const share = (value: number) => scaled(value, size.length);
  const radius = share(0.02);
  const corner = (side: 1 | -1, along: number) => ({
    x: sum(at.x, share(0.24 * side)),
    y: radius,
    z: sum(at.z, share(along)),
  });
  return {
    parts: [
      bevelledBlock(
        `${id}Plate`,
        { x: share(0.4), y: share(0.05), z: size.length },
        share(0.01),
        "#55595f",
      ),
      boxPart(`${id}Heel`, share(0.52), size.height, share(0.12), "#2b2b2e"),
      rodPart(`${id}RailLeft`, radius, corner(1, -0.02), corner(1, 1.05), STEEL, false),
      rodPart(
        `${id}RailRight`,
        radius,
        corner(-1, -0.02),
        corner(-1, 1.05),
        STEEL,
        false,
      ),
      rodPart(
        `${id}ToeBar`,
        radius,
        corner(-1, 1.05),
        corner(1, 1.05),
        STEEL,
        true,
      ),
    ],
    connections: [
      placeAt(`${id}Plate`, { ...at, y: size.height }, { z: "min" }),
      placeAt(
        `${id}Heel`,
        { x: at.x, z: sum(at.z, share(-0.02)) },
        { y: "min", z: "max" },
      ),
    ],
  };
}
