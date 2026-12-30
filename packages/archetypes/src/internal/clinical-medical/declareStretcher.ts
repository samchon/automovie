import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { sheetOf } from "../yielding-parts/sheetOf";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";
import { stretcherCanvas } from "./stretcherCanvas";
import { stretcherEnds } from "./stretcherEnds";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** Turns a round part's own `+Y` to the model's `+Z`. */
const FORWARD = { x: 90 } as const;

const POLES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/**
 * A carrying stretcher with its head at `-Z`: two poles through the sleeves of
 * a canvas, held apart by a bar at each end, four hand grips beyond the canvas
 * and four feet under the poles.
 *
 * With its `sag` stated the canvas hangs between the poles as the channel `load`
 * says, flat at 0 and in a parabola across at 1. The bed's surface goes down with it.
 */
export function declareStretcher(
  params: AutoMovieArchetypeClinicalMedical.IStretcherParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.stretcher, ...params.build };
  const colors = { ...CLINICAL_COLORS.stretcher, ...params.colors };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const poleDiameter = quantity<Dimension>("poleDiameter");
  const handleLength = quantity<Dimension>("handleLength");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled(0.5, poleDiameter);
  const poleY = sum(quantity<Dimension>("footHeight"), radius);
  const ends = stretcherEnds<Dimension>(length, handleLength, build);
  const corners = POLES.flatMap((pole) =>
    ends.map(({ end, start, spreader }) => ({
      id: `${pole.side}${end}Grip` as const,
      part: `${pole.side}${end}Handle`,
      x: scaled(pole.sign, scaled(0.5, width)),
      gripZ: start,
      footZ: spreader,
    })),
  );
  const canvasLow = sum(poleY, radius);
  const sag = params.sheet === undefined && params.sag !== undefined
    ? quantity<Dimension>("sag")
    : undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stretcher",
    name: "stretcher",
    draw,
    stands: true,
    parts: [
      {
        ...(sag === undefined
          ? boxPart<Dimension>("canvas", width, thickness, length, colors.canvas)
          : { id: "canvas", shape: stretcherCanvas<Dimension>(length, width, thickness, 0), color: colors.canvas }),
        ...sheetOf(params.sheet, "z", corners.map(({ id }) => id)),
      },
      ...POLES.flatMap(({ side, sign }) => {
        const x = scaled(sign, scaled(0.5, width));
        return [
          rodPart<Dimension>(
            `${side}Pole`,
            radius,
            { x, y: poleY, z: ends[0].tip },
            { x, y: poleY, z: ends[1].tip },
            colors.poles,
            false,
          ),
          roundPart<Dimension>(
            `${side}Sleeve`,
            sum(radius, thickness),
            scaled(build.sleeve, length),
            colors.canvas,
            radius,
          ),
        ];
      }),
      ...ends.map(({ end, spreader }) => {
        const at = { y: poleY, z: spreader };
        return rodPart<Dimension>(
          `spreader${end}`,
          scaled(build.bar, radius),
          { x: scaled(-0.5, width), ...at },
          { x: scaled(0.5, width), ...at },
          colors.spreaders,
          false,
        );
      }),
      ...corners.flatMap(({ part, x, footZ }) => [
        roundPart<Dimension>(
          `${part}Grip`,
          scaled(build.grip, radius),
          scaled(build.gripLength, handleLength),
          colors.grips,
          radius,
        ),
        rodPart<Dimension>(
          `${part}Foot`,
          scaled(build.foot, radius),
          { x, y: 0, z: footZ },
          { x, y: poleY, z: footZ },
          colors.spreaders,
          false,
        ),
      ]),
    ],
    // The spreaders and the feet end in the poles' axes, through the canvas's sleeves.
    fits: [
      {
        parts: [
          ...POLES.flatMap(({ side }) => [`${side}Pole`, `${side}Sleeve`]),
          ...ends.map(({ end }) => `spreader${end}`),
          ...corners.map(({ part }) => `${part}Foot`),
        ],
        depth: radius,
      },
      { parts: ["canvas", ...POLES.map(({ side }) => `${side}Sleeve`)], depth: thickness },
    ],
    connections: [
      placeAt("canvas", { y: canvasLow }, { y: "min" }),
      ...POLES.map(({ side, sign }) =>
        placeAt<Dimension>(
          `${side}Sleeve`,
          {
            x: scaled(sign, scaled(0.5, width)),
            y: poleY,
            z: scaled(-0.5, scaled(build.sleeve, length)),
          },
          undefined,
          FORWARD,
        ),
      ),
      ...corners.map(({ part, x, gripZ }) =>
        placeAt<Dimension>(
          `${part}Grip`,
          { x, y: poleY, z: gripZ },
          undefined,
          FORWARD,
        ),
      ),
    ],
    ...(sag === undefined
      ? {}
      : {
          formings: [
            {
              id: "slinging",
              part: "canvas",
              by: { of: "load" },
              rows: [
                { at: 0 },
                {
                  at: 1,
                  shape: stretcherCanvas<Dimension>(length, width, thickness, sag),
                  sites: [
                    {
                      site: "top",
                      at: {
                        part: null,
                        offset: { y: difference<Dimension>(sum(canvasLow, thickness), sag) },
                      },
                    },
                  ],
                },
              ],
            },
          ],
        }),
    rig: {
      ...(sag === undefined
        ? {}
        : {
            channels: [
              {
                id: "load",
                unit: "share" as const,
                range: { least: 0, most: 1 },
                rest: 0,
              },
            ],
          }),
      symmetries: sidesAlike([
        ["leftHeadGrip", "rightHeadGrip"],
        ["leftFootGrip", "rightFootGrip"],
      ]),
    },
    sites: touching([
      ...corners.map(({ id, part }) => ({
        id,
        symmetry: "round" as const,
        at: {
          part: `${part}Grip`,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: scaled(build.grip, poleDiameter),
        length: scaled(build.gripLength, handleLength),
      })),
      {
        id: "top",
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
