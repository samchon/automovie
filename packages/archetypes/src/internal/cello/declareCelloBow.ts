import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { CELLO_BOW_BUILD } from "./CELLO_BOW_BUILD";
import { CELLO_BOW_COLORS } from "./CELLO_BOW_COLORS";

type Dimension = AutoMovieArchetypeCello.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

/**
 * A cello bow lying along `X`, hair down and the frog at `-X`, its end screw
 * behind the frog. The hair runs from the frog to the tip's head.
 */
export function declareCelloBow(
  params: AutoMovieArchetypeCello.IBowParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const build = { ...CELLO_BOW_BUILD, ...params.build };
  const colors = { ...CELLO_BOW_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const stickDiameter = quantity<Dimension>("stickDiameter");
  const hairDrop = quantity<Dimension>("hairDrop");
  const frogLength = quantity<Dimension>("frogLength");
  const front = scaled(0.5, length);
  const back = scaled(-0.5, length);
  const screw = scaled(build.screw.length, frogLength);
  const frogX = sum(back, screw);
  const hairX = sum(frogX, frogLength);
  const headWidth = scaled(build.head, stickDiameter);
  const hairLength = difference(difference(front, headWidth), hairX);
  const thin = scaled(build.hair.thick, stickDiameter);
  const axisY = sum(hairDrop, scaled(0.5, stickDiameter));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "celloBow",
    name: "cello bow",
    draw,
    stands: true,
    parts: [
      {
        id: "stick",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5, stickDiameter) },
            {
              y: difference(length, screw),
              outer: scaled(scaled<Dimension>(0.5, build.taper), stickDiameter),
            },
          ],
        },
        color: colors.stick,
      },
      roundPart("screw", scaled(build.screwRadius, stickDiameter), screw, colors.screw),
      roundPart(
        "winding",
        scaled(scaled<Dimension>(0.5, build.winding.thick), stickDiameter),
        scaled(build.winding.length, frogLength),
        colors.winding,
        scaled(scaled<Dimension>(0.5, build.windingBore), stickDiameter),
      ),
      boxPart(
        "hair",
        hairLength,
        thin,
        scaled(build.hair.wide, stickDiameter),
        colors.hair,
      ),
      bevelledBlock(
        "frog",
        { x: frogLength, y: hairDrop, z: scaled(build.frogWidth, stickDiameter) },
        scaled(build.bevel, stickDiameter),
        colors.frog,
      ),
      bevelledBlock(
        "tipHead",
        {
          x: headWidth,
          y: sum(hairDrop, scaled(build.tipOver, stickDiameter)),
          z: stickDiameter,
        },
        scaled(build.bevel, stickDiameter),
        colors.tip,
      ),
    ],
    connections: [
      placeAt("stick", { x: frogX, y: axisY }, undefined, ALONG),
      placeAt("screw", { x: back, y: axisY }, undefined, ALONG),
      placeAt("winding", { x: hairX, y: axisY }, undefined, ALONG),
      placeAt("hair", { x: hairX }, { x: "min", y: "min" }),
      placeAt("frog", { x: frogX }, { x: "min", y: "min" }),
      placeAt("tipHead", { x: front }, { x: "max", y: "min" }),
    ],
    fits: [
      {
        enabled: { operator: ">", left: 1, right: build.windingBore },
        parts: ["stick", "winding"],
        depth: scaled(difference<Dimension>(1, build.windingBore), scaled(0.5, stickDiameter)),
      },
      { parts: ["stick", "tipHead"], depth: scaled(build.tipOver, stickDiameter) },
    ],
    joints: [
      {
        // The screw turns alone. The hair is drawn tight, as it is played.
        id: "screwTurn",
        kind: "hinge",
        at: {
          part: "screw",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: build.screw.turn,
        reverse: build.screw.turn,
        carries: ["screw"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "frog",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: sum(hairDrop, stickDiameter),
        length: frogLength,
      },
      {
        id: "hair",
        symmetry: "none",
        at: {
          part: "hair",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thin,
        length: hairLength,
      },
      ...(
        [
          ["hairFrog", "min"],
          ["hairTip", "max"],
        ] as const
      ).map(
        ([id, x]) =>
          ({
            id,
            holds: { turnY: { type: "open" } },
            symmetry: "round",
            at: {
              part: "hair",
              align: { x, y: "min" },
              facing: { out: { x: 0, y: -1, z: 0 }, along: "x" },
            },
          }) as const,
      ),
      {
        id: "tip",
        at: {
          part: "tipHead",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
