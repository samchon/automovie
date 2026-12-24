import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** Turns a round part's own `+Y` to the model's `+Z`. */
const FORWARD = { x: 90 } as const;

const POLES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

const ENDS = [
  { end: "Head", sign: -1 },
  { end: "Foot", sign: 1 },
] as const;

/**
 * A carrying stretcher with its head at `-Z`: two poles through the sleeves of
 * a canvas, held apart by a bar at each end, four hand grips beyond the canvas
 * and four feet under the poles.
 */
export function declareStretcher(
  params: AutoMovieArchetypeClinicalMedical.IStretcherParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.stretcher, ...params.build };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const poleDiameter = quantity<Dimension>("poleDiameter");
  const handleLength = quantity<Dimension>("handleLength");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled(0.5, poleDiameter);
  const poleY = sum(quantity<Dimension>("footHeight"), radius);
  const far = (sign: 1 | -1) =>
    sum(scaled(0.5 * sign, length), scaled(sign, handleLength));
  const corners = POLES.flatMap((pole) =>
    ENDS.map((end) => ({
      id: `${pole.side}${end.end}Handle` as const,
      x: scaled(0.5 * pole.sign, width),
      // A grip runs along its pole from this end.
      gripZ:
        end.sign === 1
          ? sum<Dimension>(scaled(0.5, length), scaled(0.15, handleLength))
          : sum<Dimension>(scaled(-0.5, length), scaled(-0.95, handleLength)),
      footZ: scaled(build.spreaders * end.sign, length),
    })),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stretcher",
    name: "stretcher",
    draw,
    stands: true,
    parts: [
      // @todo A sheet hangs from its sites and carries nothing. Once a cloth bears
      // a load and folds, one replaces this board, and hinges in the two bars let
      // the poles together.
      boxPart("canvas", width, thickness, length, build.canvasColor),
      ...POLES.flatMap(({ side, sign }) => {
        const x = scaled(0.5 * sign, width);
        return [
          rodPart<Dimension>(
            `${side}Pole`,
            radius,
            { x, y: poleY, z: far(-1) },
            { x, y: poleY, z: far(1) },
            build.poleColor,
            false,
          ),
          roundPart<Dimension>(
            `${side}Sleeve`,
            sum(radius, thickness),
            scaled(build.sleeve, length),
            build.canvasColor,
            radius,
          ),
        ];
      }),
      ...ENDS.map(({ end, sign }) => {
        const at = { y: poleY, z: scaled(build.spreaders * sign, length) };
        return rodPart<Dimension>(
          `spreader${end}`,
          scaled(build.bar / 2, poleDiameter),
          { x: scaled(-0.5, width), ...at },
          { x: scaled(0.5, width), ...at },
          build.spreaderColor,
          false,
        );
      }),
      ...corners.flatMap(({ id, x, footZ }) => [
        roundPart<Dimension>(
          `${id}Grip`,
          scaled(build.grip / 2, poleDiameter),
          scaled(0.8, handleLength),
          build.gripColor,
          radius,
        ),
        rodPart<Dimension>(
          `${id}Foot`,
          scaled(build.foot / 2, poleDiameter),
          { x, y: 0, z: footZ },
          { x, y: poleY, z: footZ },
          build.spreaderColor,
          false,
        ),
      ]),
    ],
    connections: [
      placeAt("canvas", { y: sum(poleY, radius) }, { y: "min" }),
      ...POLES.map(({ side, sign }) =>
        placeAt<Dimension>(
          `${side}Sleeve`,
          {
            x: scaled(0.5 * sign, width),
            y: poleY,
            z: scaled(-build.sleeve / 2, length),
          },
          undefined,
          FORWARD,
        ),
      ),
      ...corners.map(({ id, x, gripZ }) =>
        placeAt<Dimension>(
          `${id}Grip`,
          { x, y: poleY, z: gripZ },
          undefined,
          FORWARD,
        ),
      ),
    ],
    sites: touching([
      ...corners.map(({ id }) => ({
        id,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `${id}Grip`,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: scaled(build.grip, poleDiameter),
        length: scaled(0.8, handleLength),
      })),
      {
        id: "bedSurface",
        kind: "surface",
        at: {
          part: "canvas",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: length,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "aluminium" },
  };
}
