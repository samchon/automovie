import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMattress } from "../../models/furniture/AutoMovieArchetypeMattress";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { bentByShare } from "../bending-parts/bentByShare";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { BED_DRESS } from "./BED_DRESS";
import type { IBedInputs } from "./IBedInputs";
import { MATTRESS_COLOR } from "./MATTRESS_COLOR";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/** A mattress resting directly on the floor. With a stated `footLift` its foot edge bends up. */
export function createMattressArchetype(
  { detail, ...params }: AutoMovieArchetypeMattress.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMattress.Affordance,
  IBedInputs.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const lift = bentByShare<IBedInputs.Dimension>({
    name: "footLift",
    part: "mattress",
    about: { x: 1, y: 0, z: 0 },
    sag: params.footLift,
    start: scaled(difference<never>(1, FLAP), length),
    length: scaled(FLAP, length),
    held: "first",
  });

  return dressModel<AutoMovieArchetypeMattress.Affordance, IBedInputs.Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "mattress",
    draw: drawBed("mattress", params, seed),
    parts: [
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: params.color ?? MATTRESS_COLOR,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "mattress", align: { y: "min" } },
      },
    ],
    sites: touching([
      ...declareBedSites("mattress", width, length),
      ...(params.footLift === undefined ? [] : CORNERS).map((
        [id, side, inward],
      ) => ({
        id,
        at: {
          part: "mattress",
          align: { x: side, y: "min", z: "max" },
          offset: { x: scaled<never>(inward, INSET.side), z: scaled<never>(-1, INSET.end) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
      } as const)),
    ]),
    ...(lift.bends === undefined ? {} : { bends: lift.bends }),
    rig: {
      ...lift.rig,
      symmetries: sidesAlike([
        ["leftSide", "rightSide"],
        ...(params.footLift === undefined ? [] : [["frontLeftGrip", "frontRightGrip"]] as const),
      ]),
    },
    physics: { mass, material: "composite", acoustic: "soft" },
  }, detail, BED_DRESS.mattress);
}

/** The share of the length that bends as the foot edge is lifted, an estimate. */
const FLAP: number = 0.4;

/** Metres from the side and from the foot end to the middle of a hand under a corner, chosen. */
const INSET = { side: 0.25, end: 0.05 } as const;

const CORNERS = [
  ["frontLeftGrip", "max", -1],
  ["frontRightGrip", "min", 1],
] as const;
