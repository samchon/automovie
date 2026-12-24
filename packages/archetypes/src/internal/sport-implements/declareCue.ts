import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelShapeTube,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A butt that narrows to the joint and a shaft that narrows from it to the tip,
 * lying along X with the joint at the origin. Either half is declared alone when
 * the author takes the cue apart.
 */
export function declareCue(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeCue.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCue.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.cue, ...params.colors };
  const butt = quantity<Dimension>("butt");
  const joint = quantity<Dimension>("joint");
  const buttLength = quantity<Dimension>("buttLength");
  const collar = quantity<Dimension>("collar");
  const pin = scaled(0.5, quantity<Dimension>("pin"));
  const tip = scaled(0.5, quantity<Dimension>("tip"));
  const leather = quantity<Dimension>("leather");
  const ferrule = quantity<Dimension>("ferrule");
  const y = scaled(0.5, butt);
  const neck = scaled(0.5, joint);
  const shaftLength = difference(quantity<Dimension>("length"), buttLength);
  /** Where the leather, the ferrule and the thin end of the shaft begin. */
  const leatherAt = difference(shaftLength, leather);
  const ferruleAt = difference(leatherAt, ferrule);
  const thinAt = difference(ferruleAt, quantity<Dimension>("taper"));
  const shaftSpan = difference(ferruleAt, collar);
  /** How much of the shaft's taper is left at its middle, from 1 at the joint. */
  const middleTaper = {
    operator: "max",
    left: 0,
    right: difference(1, {
      operator: "/",
      left: scaled(0.5, shaftSpan),
      right: difference(thinAt, collar),
    }),
  } as const;
  const along = { x: 1, y: 0, z: 0 };
  const turned = (
    id: string,
    color: string,
    from: Bind<number>,
    stations: readonly Bind<IAutoMovieModelShapeTube.IStation>[],
    surface: "wood" | "steel" | "leather" | "plastic" = "wood",
  ): ILength => ({
    from,
    part: {
      id,
      color,
      surface,
      shape: { type: "tube", stations },
    },
  });
  const rear: ILength[] = [
    turned("butt", colors.butt, scaled(-1, buttLength), [
      { y: 0, outer: y },
      { y: difference(buttLength, collar), outer: neck },
    ]),
    turned(
      "buttCollar",
      colors.joint,
      scaled(-1, collar),
      [
        { y: 0, outer: neck },
        { y: collar, outer: neck },
      ],
      "steel",
    ),
    turned(
      "pin",
      colors.pin,
      0,
      [
        { y: 0, outer: pin },
        { y: collar, outer: pin },
      ],
      "steel",
    ),
  ];
  const fore: ILength[] = [
    turned(
      "shaftCollar",
      colors.joint,
      0,
      [
        { y: 0, outer: neck, inner: pin },
        { y: collar, outer: neck, inner: pin },
      ],
      "steel",
    ),
    turned("shaft", colors.shaft, collar, [
      { y: 0, outer: neck },
      { y: difference(thinAt, collar), outer: tip },
      { y: difference(ferruleAt, collar), outer: tip },
    ]),
    turned(
      "ferrule",
      colors.ferrule,
      ferruleAt,
      [
        { y: 0, outer: tip },
        { y: ferrule, outer: tip },
      ],
      "plastic",
    ),
    turned(
      "tip",
      colors.tip,
      leatherAt,
      [
        { y: 0, outer: tip },
        { y: leather, outer: tip },
      ],
      "leather",
    ),
  ];
  const hasButt = params.piece !== "shaft";
  const hasShaft = params.piece !== "butt";
  const lengths = [...(hasButt ? rear : []), ...(hasShaft ? fore : [])];
  const sites: Node<IAutoMovieModelSite<AutoMovieArchetypeCue.Affordance>>[] = [
    ...(hasButt
      ? ([
          {
            id: "butt",
            symmetry: "round",
            at: {
              part: "butt",
              align: { y: "center" },
              axes: "model",
              facing: { out: { x: 0, y: 0, z: 1 }, along },
            },
            // The butt's thickness at its middle.
            aperture: scaled(0.5, sum(butt, joint)),
            length: difference(buttLength, collar),
          },
        ] satisfies Node<IAutoMovieModelSite<AutoMovieArchetypeCue.Affordance>>[])
      : []),
    ...(hasShaft
      ? ([
          {
            id: "shaft",
            symmetry: "round",
            at: {
              part: "shaft",
              align: { y: "center" },
              axes: "model",
              facing: { out: { x: 0, y: 0, z: 1 }, along },
            },
            // The shaft's thickness at its middle.
            aperture: scaled(
              2,
              sum(tip, {
                operator: "*",
                left: difference(neck, tip),
                right: middleTaper,
              }),
            ),
            length: shaftSpan,
          },
          {
            id: "tip",
            at: {
              part: "tip",
              align: { y: "max" },
              axes: "model",
              facing: { out: along, along: { x: 0, y: 0, z: 1 } },
            },
          },
        ] satisfies Node<IAutoMovieModelSite<AutoMovieArchetypeCue.Affordance>>[])
      : []),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cue",
    name: "pool cue",
    draw,
    parts: lengths.map(({ part }) => part),
    // Every length's own `+Y` runs along the cue toward the tip.
    connections: lengths.map(
      ({ part, from }): Node<IAutoMovieModelConnection> => ({
        parent: { part: null, offset: { x: from, y }, turn: { z: -90 } },
        child: { part: part.id },
      }),
    ),
    sites: touching(sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
type Dimension = AutoMovieArchetypeCue.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** One turned length, from this far along the cue. */
interface ILength {
  part: Node<IAutoMovieModelElement>;
  from: Bind<number>;
}
