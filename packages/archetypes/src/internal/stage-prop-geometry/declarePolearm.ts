import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../weapons/AutoMovieArchetypePolearm";
import { POLEARM_HEAD_THICKNESS } from "./POLEARM_HEAD_THICKNESS";
import { POLEARM_LANCE_LENGTH } from "./POLEARM_LANCE_LENGTH";

/**
 * A round shaft on its butt, with a flat head on a spear or a lance. The head
 * weighs its measured mass and the shaft the rest. A lance's shaft is the
 * measured overall length less its head.
 */
export function declarePolearm(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePolearm.Dimension>,
  params: AutoMovieArchetypePolearm.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePolearm.Affordance,
  AutoMovieArchetypePolearm.Dimension
> {
  const { kind } = params;
  const { headLength, headWidth, headMass, diameter, mass, ...drawn } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypePolearm.Dimension, number>
    >;
  const length: number =
    kind === "lance" ? POLEARM_LANCE_LENGTH - headLength : drawn.length;
  const bare: boolean = kind === "staff";
  const top = { part: bare ? "shaft" : "head", align: { y: "max" } } as const;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    id: params.id,
    name: kind,
    dimensions,
    derived: { length },
    parts: [
      {
        id: "shaft",
        color: "#b98d5b",
        ...(bare ? {} : { share: 1 - headMass / mass }),
        shape: { type: "cylinder", radius: diameter / 2, height: length },
      },
      ...(bare
        ? []
        : ([
            {
              id: "head",
              color: "#c9ccd1",
              share: headMass / mass,
              shape: {
                type: "box",
                width: headWidth * POLEARM_HEAD_THICKNESS,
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
