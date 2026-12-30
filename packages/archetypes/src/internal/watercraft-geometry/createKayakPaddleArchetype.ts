import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { turnedBar } from "../profile-loft/turnedBar";
import type { IPaddleBladeBuild } from "./IPaddleBladeBuild";
import { KAYAK_PADDLE_BANDS } from "./KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_BUILD } from "./KAYAK_PADDLE_BUILD";
import { KAYAK_PADDLE_COLORS } from "./KAYAK_PADDLE_COLORS";
import { KAYAK_PADDLE_PAIRS } from "./KAYAK_PADDLE_PAIRS";
import { KAYAK_PADDLE_REFERENCE } from "./KAYAK_PADDLE_REFERENCE";
import { KAYAK_PADDLE_UNITS } from "./KAYAK_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";
import { drawPaddleBlade } from "./drawPaddleBlade";

/** A straight kayak paddle whose two halves turn against each other at a ferrule. */
export function createKayakPaddleArchetype(
  { detail, ...params }: AutoMovieArchetypeKayakPaddle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const colors = { ...KAYAK_PADDLE_COLORS, ...params.colors };
  const { blade, ferrule } = { ...KAYAK_PADDLE_BUILD, ...params.build };
  const draw: IAutoMovieModelDraw<Dimension> = withReference<Dimension>(
    {
      family: "kayakPaddle",
      units: KAYAK_PADDLE_UNITS,
      seed,
      fixed: params,
      bands: KAYAK_PADDLE_BANDS,
      // These two sums keep the grips on the shaft.
      constraints: [
        {
          terms: { length: 1, bladeLength: -2, gripSpacing: -1, gripLength: -1 },
          minimum: 0,
          reason: "Both hands hold the shaft between the blades.",
        },
        {
          terms: { gripSpacing: 1, gripLength: -1, ferruleLength: -1 },
          minimum: 0,
          reason: "Each hand holds its own half of the shaft beside the ferrule.",
        },
        {
          terms: { bladeWidth: blade.round.half, shaftDiameter: scaled<never>(-1, blade.root) },
          minimum: 0,
          reason: "The blade is wider than the shaft it grows out of.",
        },
      ],
    },
    KAYAK_PADDLE_REFERENCE,
  );
  const length: Expr = own("length");
  const diameter: Expr = own("shaftDiameter");
  const shoulder: Expr = difference(scaled(0.5, length), own("bladeLength"));
  /** The ferrule's end from the paddle's middle. */
  const sleeve: Expr = scaled(0.5, own("ferruleLength"));
  const at = (x: Expr): Anchor => ({ part: null, offset: { x } });
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  const blades = sides.map(
    ([side, sign]): IPaddleBladeBuild<Dimension> => ({
      id: `${side}-blade`,
      outline: blade,
      shoulder: scaled(sign, shoulder),
      direction: sign,
      length: own("bladeLength"),
      width: own("bladeWidth"),
      thickness: own("bladeThickness"),
      shaft: diameter,
      ridge: own("bladeRidge"),
      color: colors.blade,
      roughness: ROUGHNESS,
    }),
  );
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? "kayakPaddle",
    name: "kayak paddle",
    draw,
    parts: [
      ...sides.flatMap(([side, sign], index): Part[] => [
        {
          // From the middle out to the blade.
          id: `${side}-shaft`,
          shape: {
            type: "strut",
            radius: scaled(0.5, diameter),
            from: at(0),
            to: at(scaled(sign, shoulder)),
          },
          color: colors.shaft,
          roughness: ROUGHNESS,
        },
        ...declarePaddleBlade(blades[index]!),
      ]),
      {
        // The sleeve on the left half that the right half turns in.
        id: "ferrule",
        shape: {
          type: "strut",
          radius: scaled(scaled<never>(0.5, ferrule), diameter),
          from: at(scaled(-0.5, own("ferruleLength"))),
          to: at(scaled(0.5, own("ferruleLength"))),
        },
        color: colors.ferrule,
        roughness: ROUGHNESS,
      },
    ],
    fits: [
      {
        parts: ["ferrule", "left-shaft", "right-shaft"],
        depth: scaled(0.5, diameter),
      },
    ],
    // Only the right blade can feather, so the two halves have different carriers.
    rig: { restPairs: [...KAYAK_PADDLE_PAIRS] },
    joints: [
      {
        // The right half's turn about the shaft, which feathers its blade.
        id: "feather",
        kind: "hinge",
        at: { part: "right-shaft", align: { y: "min" } },
        reverse: own("featherTurn"),
        travel: own("featherTurn"),
        carries: ["right-shaft", "right-blade-left", "right-blade-right"],
        rides: null,
      },
    ],
    sites: touching(sides.flatMap(
      ([side, sign]): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelSite<Affordance>,
        Dimension
      >[] => [
        {
          // From the ferrule's end out to the blade.
          id: `${side}ShaftGrip`,
          symmetry: "round",
          at: {
            part: `${side}-shaft`,
            align: { y: "min" },
            axes: "model",
            offset: { x: scaled(scaled<never>(0.5, sign), sum(shoulder, sleeve)) },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -sign, y: 0, z: 0 },
            },
          },
          aperture: diameter,
          length: difference(shoulder, sleeve),
        },
        {
          id: `${side}Grip`,
          symmetry: "round",
          at: {
            part: `${side}-shaft`,
            align: { y: "min" },
            axes: "model",
            offset: { x: scaled(scaled<never>(0.5, sign), own("gripSpacing")) },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -sign, y: 0, z: 0 },
            },
          },
          aperture: diameter,
          length: own("gripLength"),
        },
        {
          id: `${side}Tip`,
          at: {
            part: `${side}-shaft`,
            align: { y: "min" },
            axes: "model",
            offset: { x: scaled(scaled<never>(0.5, sign), length) },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          width: scaled(scaled<never>(2, blade.tip.half), own("bladeWidth")),
          depth: own("bladeThickness"),
        },
      ],
    )),
    physics: { mass: own("mass"), material: "composite", acoustic: "plastic" },
  };
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      ...blades.flatMap((one) => drawPaddleBlade(one)),
      {
        part: "ferrule",
        form: turnedBar(own("ferruleLength"), scaled(scaled<never>(0.5, ferrule), diameter)),
      },
    ],
  });
}

/** A dull moulded finish. A design choice. */
const ROUGHNESS: number = 0.5;

type Affordance = AutoMovieArchetypeKayakPaddle.Affordance;
type Dimension = AutoMovieArchetypeKayakPaddle.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
