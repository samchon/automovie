import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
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
  const radius: number = 0.5 * diameter;
  // The head's measured mass as a share of the whole, the shaft taking the rest.
  const head = bare
    ? null
    : {
        share: headMass / mass,
        rest: 1 - headMass / mass,
        width: POLEARM_HEAD_THICKNESS * headWidth,
      };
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
        ...(head === null ? {} : { share: head.rest }),
        shape: { type: "cylinder", radius, height: length },
      },
      ...(head === null
        ? []
        : ([
            {
              id: "head",
              color: "#c9ccd1",
              share: head.share,
              shape: {
                type: "box",
                width: head.width,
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
