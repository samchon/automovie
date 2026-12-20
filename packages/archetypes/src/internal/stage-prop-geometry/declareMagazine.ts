import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { MAGAZINE_ROUNDS } from "./MAGAZINE_ROUNDS";

type Dimension = AutoMovieArchetypeMagazine.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * One box upright on its base plate, its feed lips on top. A loaded magazine
 * weighs its measured rounds more.
 */
export function declareMagazine(
  params: AutoMovieArchetypeMagazine.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMagazine.Affordance, Dimension> {
  const length: Quantity = { dimension: "length" };
  const width: Quantity = { dimension: "width" };
  const depth: Quantity = { dimension: "depth" };
  const mass: Quantity = { dimension: "mass" };
  const carried: Quantity =
    params.loaded === true
      ? { operator: "+", left: mass, right: MAGAZINE_ROUNDS[params.kind] }
      : mass;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? `${params.kind}Magazine`,
    name: `${params.kind} magazine`,
    draw,
    parts: [
      {
        id: "body",
        color: "#2c2f33",
        shape: { type: "box", width, height: length, depth },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    sites: [
      { id: "feed", kind: "socket", at: { part: "body", align: { y: "max" } } },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "power",
        aperture: width,
        length,
      },
      {
        id: "base",
        kind: "surface",
        at: {
          part: "body",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
        depth,
      },
    ],
    physics: {
      mass: carried,
      material: "composite",
      acoustic: "metal",
    },
  };
}
