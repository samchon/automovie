import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * The line of aim over a handgun's part `barrel` and the barrel's muzzle.
 *
 * @param radius From the rear sight to the front sight.
 * @param behind The rear sight's distance behind the breech.
 * @param height The line of aim above the barrel's line.
 * @param bore The depth of a muzzle-loader's bore, whose muzzle is a socket.
 */
export function declareHandgunSights(
  radius: Quantity,
  behind: number,
  height: Quantity,
  bore?: Quantity,
): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<"sight" | "frontSight" | "muzzle">,
  Dimension
>[] {
  const breech = {
    part: "barrel",
    align: { y: "min" },
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  return [
    {
      id: "sight",
      kind: "surface",
      at: { ...breech, offset: { y: height, z: -behind } },
    },
    {
      id: "frontSight",
      kind: "surface",
      at: {
        ...breech,
        offset: {
          y: height,
          z: behind === 0
            ? radius
            : { operator: "-", left: radius, right: behind },
        },
      },
    },
    {
      id: "muzzle",
      kind: bore === undefined ? "surface" : "socket",
      depth: bore,
      direction: "along",
      at: {
        part: "barrel",
        align: { y: "max" },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
    },
  ];
}
type Dimension = AutoMovieArchetypeHandgun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
