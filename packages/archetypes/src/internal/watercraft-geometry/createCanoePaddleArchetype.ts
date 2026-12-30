import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { turnedBar } from "../profile-loft/turnedBar";
import { CANOE_PADDLE_BANDS } from "./CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_BUILD } from "./CANOE_PADDLE_BUILD";
import { CANOE_PADDLE_COLORS } from "./CANOE_PADDLE_COLORS";
import { CANOE_PADDLE_REFERENCE } from "./CANOE_PADDLE_REFERENCE";
import { CANOE_PADDLE_UNITS } from "./CANOE_PADDLE_UNITS";
import type { IPaddleBladeBuild } from "./IPaddleBladeBuild";
import { declarePaddleBlade } from "./declarePaddleBlade";
import { drawPaddleBlade } from "./drawPaddleBlade";

/** A single-blade wooden canoe paddle with a transverse T-grip. */
export function createCanoePaddleArchetype(
  { detail, ...params }: AutoMovieArchetypeCanoePaddle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const colors = { ...CANOE_PADDLE_COLORS, ...params.colors };
  const { blade } = { ...CANOE_PADDLE_BUILD, ...params.build };
  const draw: IAutoMovieModelDraw<Dimension> = withReference<Dimension>(
    {
      family: "canoePaddle",
      units: CANOE_PADDLE_UNITS,
      seed,
      fixed: params,
      bands: CANOE_PADDLE_BANDS,
      // The first two sums keep the lower grip on the shaft.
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
          terms: { bladeWidth: blade.round.half, shaftDiameter: scaled<never>(-1, blade.root) },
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
  const wet: IPaddleBladeBuild<Dimension> = {
    id: "blade",
    outline: blade,
    shoulder,
    direction: -1,
    length: own("bladeLength"),
    width: own("bladeWidth"),
    thickness: own("bladeThickness"),
    shaft: own("shaftDiameter"),
    ridge: own("bladeRidge"),
    color: colors.blade,
    roughness: ROUGHNESS,
  };
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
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
        color: colors.shaft,
        roughness: ROUGHNESS,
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
        color: colors.grip,
        roughness: ROUGHNESS,
      },
      ...declarePaddleBlade(wet),
    ],
    sites: touching([
      {
        id: "shaft",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: own("shaftDiameter"),
        length: difference(top, shoulder),
      },
      {
        id: "shaftGrip",
        symmetry: "round",
        at: {
          ...throat,
          offset: { x: own("gripSetback") },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: own("shaftDiameter"),
        length: own("gripLength"),
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          ...crown,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: own("topGripDiameter"),
        length: own("topGripLength"),
      },
      {
        id: "tip",
        at: {
          part: null,
          offset: { x: tip },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: scaled(scaled<never>(2, blade.tip.half), own("bladeWidth")),
        depth: own("bladeThickness"),
      },
    ]),
    physics: { mass: own("mass"), material: "wood" },
  };
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      ...drawPaddleBlade(wet),
      { part: "top-grip", form: turnedBar(own("topGripLength"), topRadius) },
    ],
  });
}

/** Oiled wood. A design choice. */
const ROUGHNESS: number = 0.6;

type Affordance = AutoMovieArchetypeCanoePaddle.Affordance;
type Dimension = AutoMovieArchetypeCanoePaddle.Dimension;

type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
