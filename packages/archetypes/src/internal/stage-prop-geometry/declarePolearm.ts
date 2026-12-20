import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { POLEARM_HEAD_THICKNESS } from "./POLEARM_HEAD_THICKNESS";

type Dimension = AutoMovieArchetypePolearm.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A round shaft on its butt, with a flat head on a spear or a lance. The head
 * weighs its measured mass and the shaft the rest. A lance's shaft is the
 * measured overall length less its head.
 */
export function declarePolearm(
  params: AutoMovieArchetypePolearm.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypePolearm.Affordance, Dimension> {
  const { kind } = params;
  const bare: boolean = kind === "staff";
  const length: Quantity = { dimension: "length" };
  const diameter: Quantity = { dimension: "diameter" };
  const radius: Quantity = { operator: "*", left: diameter, right: 0.5 };
  const headMass: Quantity = { dimension: "headMass" };
  const mass: Quantity = { dimension: "mass" };
  const headLength: Quantity = { dimension: "headLength" };
  const headWidth: Quantity = { dimension: "headWidth" };
  // The head's measured mass as a share of the whole, the shaft taking the rest.
  const headShare: Quantity = { operator: "/", left: headMass, right: mass };
  const shaftShare: Quantity = { operator: "-", left: 1, right: headShare };
  const top = { part: bare ? "shaft" : "head", align: { y: "max" } } as const;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw,
    parts: [
      {
        id: "shaft",
        color: "#b98d5b",
        ...(bare ? {} : { share: shaftShare }),
        shape: { type: "cylinder", radius, height: length },
      },
      ...(bare
        ? []
        : ([
            {
              id: "head",
              color: "#c9ccd1",
              share: headShare,
              shape: {
                type: "box",
                width: {
                  operator: "*",
                  left: headWidth,
                  right: POLEARM_HEAD_THICKNESS,
                },
                height: headLength,
                depth: headWidth,
              },
            },
          ] as const)),
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(bare
        ? []
        : ([
            {
              parent: { part: "shaft", align: { y: "max" } },
              child: { part: "head", align: { y: "min" } },
            },
          ] as const)),
    ],
    sites: [
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: { part: "shaft", facing: behind },
        grip: "two-hand",
        aperture: diameter,
        length,
      },
      ...(kind === "lance"
        ? ([
            {
              id: "grip",
              kind: "handle",
              symmetry: "round",
              at: { part: "shaft", facing: behind },
              grip: "power",
              aperture: diameter,
            },
          ] as const)
        : []),
      { id: "tip", kind: "surface", direction: "along", at: top },
      { id: "point", kind: "surface", direction: "along", at: top },
      {
        id: "butt",
        kind: "surface",
        direction: "along",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: {
      mass,
      material: bare ? "wood" : "composite",
      acoustic: bare ? "wood" : "metal",
    },
  };
}
