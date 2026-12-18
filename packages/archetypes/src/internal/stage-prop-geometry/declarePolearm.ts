import { AutoMovieCoreModelCompiler } from "@automovie/core";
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
    kind === "lance"
      ? AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: POLEARM_LANCE_LENGTH },
              { factor: -1, powers: { headLength: 1 } },
            ],
          },
          { headLength },
        )
      : drawn.length;
  const bare: boolean = kind === "staff";
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter },
  );
  // The head's measured mass as a share of the whole, the shaft taking the rest.
  const head = bare
    ? null
    : (() => {
        const share: number = AutoMovieCoreModelCompiler.derive(
          { terms: [{ factor: 1, powers: { headMass: 1, mass: -1 } }] },
          { headMass, mass },
        );
        return {
          share,
          rest: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: 1 }, { factor: -1, powers: { share: 1 } }] },
            { share },
          ),
          width: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: POLEARM_HEAD_THICKNESS, powers: { headWidth: 1 } },
              ],
            },
            { headWidth },
          ),
        };
      })();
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
