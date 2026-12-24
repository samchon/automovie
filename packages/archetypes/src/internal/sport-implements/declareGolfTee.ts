import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeGolfTee.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Flat sides of the turned wood. */
const SIDES: number = 16;

const WOOD: string = "#dca96c";

/**
 * A stem from the turf that flares to a level seat, a low lip round the seat,
 * and the spike below the turf where the author states one.
 */
export function declareGolfTee(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeGolfTee.IParams,
): IAutoMovieModelDeclaration<"seat", Dimension> {
  const height = quantity<Dimension>("height");
  const stem = quantity<Dimension>("stem");
  const head = quantity<Dimension>("head");
  const seat = quantity<Dimension>("seat");
  const lip = quantity<Dimension>("lip");
  const flare = quantity<Dimension>("flare");
  const buried = quantity<Dimension>("buried");
  /** The flare's radius at the seat, on its straight way from the stem to the lip. */
  const brim: Bind<number> = sum(stem, {
    operator: "/",
    left: { operator: "*", left: difference(head, stem), right: flare },
    right: sum(flare, lip),
  });
  const spike = params.buried !== undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "golfTee",
    name: "golf tee",
    draw,
    parts: [
      {
        id: "tee",
        color: WOOD,
        shape: {
          type: "tube",
          segments: SIDES,
          stations: [
            { y: 0, outer: stem },
            { y: difference(height, flare), outer: stem },
            { y: height, outer: brim },
          ],
        },
      },
      {
        id: "lip",
        color: WOOD,
        shape: {
          type: "tube",
          segments: SIDES,
          stations: [
            { y: 0, outer: brim, inner: seat },
            {
              y: lip,
              outer: head,
              inner: difference(head, quantity<Dimension>("lipWidth")),
            },
          ],
        },
      },
      ...(spike
        ? ([
            {
              id: "spike",
              color: WOOD,
              shape: {
                type: "tube",
                segments: SIDES,
                stations: [
                  { y: 0, outer: quantity<Dimension>("point") },
                  { y: buried, outer: stem },
                ],
              },
            },
          ] satisfies Node<IAutoMovieModelElement>[])
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "tee" } },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "lip" },
      },
      ...(spike
        ? ([
            {
              parent: { part: null, offset: { y: scaled(-1, buried) } },
              child: { part: "spike" },
            },
          ] satisfies Node<IAutoMovieModelConnection>[])
        : []),
    ],
    sites: touching([
      {
        id: "seat",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width: scaled(2, seat),
        depth: scaled(2, seat),
      },
    ]),
    physics: { density: params.density, material: "wood" },
  };
}
