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
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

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
  /** What a pole shows of its handle at either end of the grip, of its length. */
  const bare = (1 - build.gripLength) / 4;
  const radius = scaled(0.5, poleDiameter);
  const poleY = sum(quantity<Dimension>("footHeight"), radius);
  const far = (sign: 1 | -1) =>
    sum(scaled(0.5 * sign, length), scaled(sign, handleLength));
  const corners = POLES.flatMap((pole) =>
    ENDS.map((end) => ({
      id: `${pole.side}${end.end}Grip` as const,
      part: `${pole.side}${end.end}Handle`,
      x: scaled(0.5 * pole.sign, width),
      // A grip runs along its pole from this end.
      gripZ:
        end.sign === 1
          ? sum<Dimension>(
              scaled(0.5, length),
              scaled(1 - build.gripLength - bare, handleLength),
            )
          : sum<Dimension>(scaled(-0.5, length), scaled(bare - 1, handleLength)),
      footZ: scaled(build.spreaders * end.sign, length),
    })),
  );
  const canvasLow = sum(poleY, radius);
  const { sag } = params;
  /** The canvas across the poles under a share of its load. */
  const slung = (load: number) => {
    const [west, east] = [
      scaled<Dimension>(-0.5, width),
      scaled<Dimension>(0.5, width),
    ];
    // As many edges with and without a load, so that the canvas passes from one to the other.
    const hang = { bow: { x: 0, y: -load * (sag ?? 0) }, segments: 8 };
    return {
      type: "extrusion",
      outer: [
        { x: west, y: 0 },
        hang,
        { x: east, y: 0 },
        { x: east, y: thickness },
        hang,
        { x: west, y: thickness },
      ],
      depth: length,
    } as const;
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stretcher",
    name: "stretcher",
    draw,
    stands: true,
    parts: [
      sag === undefined
        ? boxPart<Dimension>("canvas", width, thickness, length, colors.canvas)
        : { id: "canvas", shape: slung(0), color: colors.canvas },
      ...POLES.flatMap(({ side, sign }) => {
        const x = scaled(0.5 * sign, width);
        return [
          rodPart<Dimension>(
            `${side}Pole`,
            radius,
            { x, y: poleY, z: far(-1) },
            { x, y: poleY, z: far(1) },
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
      ...ENDS.map(({ end, sign }) => {
        const at = { y: poleY, z: scaled(build.spreaders * sign, length) };
        return rodPart<Dimension>(
          `spreader${end}`,
          scaled(build.bar / 2, poleDiameter),
          { x: scaled(-0.5, width), ...at },
          { x: scaled(0.5, width), ...at },
          colors.spreaders,
          false,
        );
      }),
      ...corners.flatMap(({ part, x, footZ }) => [
        roundPart<Dimension>(
          `${part}Grip`,
          scaled(build.grip / 2, poleDiameter),
          scaled(build.gripLength, handleLength),
          colors.grips,
          radius,
        ),
        rodPart<Dimension>(
          `${part}Foot`,
          scaled(build.foot / 2, poleDiameter),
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
          ...ENDS.map(({ end }) => `spreader${end}`),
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
            x: scaled(0.5 * sign, width),
            y: poleY,
            z: scaled(-build.sleeve / 2, length),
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
                  shape: slung(1),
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
