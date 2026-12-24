import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { CANOE_PADDLE_BANDS } from "./CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_REFERENCE } from "./CANOE_PADDLE_REFERENCE";
import { CANOE_PADDLE_UNITS } from "./CANOE_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";

type Affordance = AutoMovieArchetypeCanoePaddle.Affordance;
type Dimension = AutoMovieArchetypeCanoePaddle.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** A single-blade wooden canoe paddle with a transverse T-grip. */
export function createCanoePaddleArchetype(
  params: AutoMovieArchetypeCanoePaddle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const wood: string = "#b7854d";
  const { bands, limits } = statedOrPublished<Dimension>(
    CANOE_PADDLE_BANDS,
    CANOE_PADDLE_UNITS,
    params,
  );
  const draw: IAutoMovieModelDraw<Dimension> = withReference<Dimension>(
    {
      family: "canoePaddle",
      units: CANOE_PADDLE_UNITS,
      seed,
      fixed: params,
      bands,
      limits,
      // @todo The compiler has no check that a grip's extent lies wholly on its
      // carrier. Once it has, the lower grip is declared on the shaft and the
      // first two sums go.
      constraints: [
        {
          terms: { length: 1, bladeLength: -1, gripSetback: -1, gripLength: -0.5, topGripDiameter: -1 },
          minimum: 0,
          reason: "The lower hand holds the shaft below the T-grip.",
        },
        {
          terms: { gripSetback: 1, gripLength: -0.5 },
          minimum: 0,
          reason: "The lower hand holds the shaft above the blade.",
        },
        {
          terms: { bladeWidth: 0.47, shaftDiameter: -0.75 },
          minimum: 0,
          reason: "The blade is wider than the shaft it grows out of.",
        },
      ],
    },
    CANOE_PADDLE_REFERENCE,
  );
  const length: Expr = own("length");
  const topRadius: Expr = scaled(0.5, own("topGripDiameter"));
  const tip: Expr = scaled(-0.5, length);
  const shoulder: Expr = sum(tip, own("bladeLength"));
  const top: Expr = difference(scaled(0.5, length), topRadius);
  // The shaft's two ends, read in the model's axes.
  const throat = { part: "shaft", align: { y: "min" }, axes: "model" } as const;
  const crown = { part: "shaft", align: { y: "max" }, axes: "model" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "canoePaddle",
    name: "canoe paddle",
    draw,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: scaled(0.5, own("shaftDiameter")),
          from: { part: null, offset: { x: shoulder } },
          to: { part: null, offset: { x: top } },
        },
        color: wood,
      },
      {
        id: "top-grip",
        shape: {
          type: "strut",
          radius: topRadius,
          // Across the shaft's top end.
          from: { ...crown, offset: { z: scaled(-0.5, own("topGripLength")) } },
          to: { ...crown, offset: { z: scaled(0.5, own("topGripLength")) } },
        },
        color: "#5d3c25",
      },
      ...declarePaddleBlade<Dimension>({
        id: "blade",
        shoulder,
        direction: -1,
        length: own("bladeLength"),
        width: own("bladeWidth"),
        thickness: own("bladeThickness"),
        shaft: own("shaftDiameter"),
        ridge: own("bladeRidge"),
        color: wood,
      }),
    ],
    sites: touching([
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: own("shaftDiameter"),
        length: difference(top, shoulder),
      },
      {
        id: "shaftGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...throat,
          offset: { x: own("gripSetback") },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: own("shaftDiameter"),
        length: own("gripLength"),
      },
      {
        id: "topGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...crown,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: own("topGripDiameter"),
        length: own("topGripLength"),
      },
      {
        id: "bladeTip",
        kind: "surface",
        at: {
          part: null,
          offset: { x: tip },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: scaled(0.66, own("bladeWidth")),
        depth: own("bladeThickness"),
      },
    ]),
    physics: { mass: own("mass"), material: "wood" },
  };
}
