import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BEVERAGE_SINGLE_USE_BUILD } from "./BEVERAGE_SINGLE_USE_BUILD";
import { BEVERAGE_SINGLE_USE_UNITS } from "./BEVERAGE_SINGLE_USE_UNITS";
import { TAKEAWAY_CUP_COLORS } from "./TAKEAWAY_CUP_COLORS";
import { declareTakeawayLid } from "./declareTakeawayLid";

/** The lid of a takeaway cup by itself, its skirt standing at `Y` zero. */
export function createTakeawayLid(
  params: AutoMovieArchetypeBeverageSingleUse.ILidParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBeverageSingleUse.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, build, color, ...fixed } = params;
  const made = { ...BEVERAGE_SINGLE_USE_BUILD.lid, ...build };
  const skirt = scaled<Dimension>(made.skirt, quantity<Dimension>("lidHeight"));
  const straw: boolean = params.strawDiameter !== undefined;
  const lid = declareTakeawayLid({
    rim: skirt,
    straw,
    build: made,
    color: color ?? TAKEAWAY_CUP_COLORS.lid,
  });
  return {
    type: "model",
    location,
    id: id ?? "takeawayLid",
    name: "takeaway cup's lid",
    draw: {
      family: "beverageSingleUse",
      units: BEVERAGE_SINGLE_USE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "takeawayLid",
          options: {
            takeawayCup: {},
            takeawayLid: {
              limits: authoredLimits(BEVERAGE_SINGLE_USE_UNITS, {
                rimDiameter: "The rim it fits is a positive diameter.",
                wallThickness: "The lid's wall has a positive thickness.",
                lidHeight: "The lid rises above the rim.",
                sipDiameter: "The sip hole is a positive size.",
                mass: "The lid has a positive mass.",
                ...(straw
                  ? { strawDiameter: "The straw is a positive diameter." }
                  : {}),
              }),
            },
            beverageCan: {},
          },
        },
      },
      constraints: lid.constraints,
    },
    parts: lid.parts,
    connections: lid.connections,
    relations: lid.relations,
    sites: touching([
      {
        id: "body",
        symmetry: "round",
        at: {
          part: "lidSkirt",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: sum<Dimension>(
          quantity<Dimension>("rimDiameter"),
          scaled(2, quantity<Dimension>("wallThickness")),
        ),
        length: skirt,
      },
      ...lid.sites,
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeBeverageSingleUse.Dimension;
