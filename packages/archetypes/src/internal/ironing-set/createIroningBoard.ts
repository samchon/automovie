import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { IRONING_SET_UNITS } from "./IRONING_SET_UNITS";

type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Affordance = AutoMovieArchetypeIroningSet.Affordance;

const METAL: string = "#aeb4bb";
const CLOTH: string = "#cdd8e6";

/**
 * A standing ironing board at one set height, its tapered nose toward `+Z`, on
 * two crossed legs with a rest plate for the iron behind its square end.
 */
export function createIroningBoard(
  params: AutoMovieArchetypeIroningSet.IBoardParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const height = quantity<Dimension>("height");
  const length = quantity<Dimension>("boardLength");
  const width = quantity<Dimension>("boardWidth");
  const thickness = quantity<Dimension>("boardThickness");
  const nose = quantity<Dimension>("noseLength");
  const rest = quantity<Dimension>("restLength");
  const legRadius = scaled(0.5, quantity<Dimension>("legDiameter"));
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const under = difference<Dimension>(height, thickness);
  const spread = scaled(0.3, length);
  const side = scaled(0.3, width);
  const shoulder = difference<Dimension>(halfLength, nose);
  const tip = scaled(0.2, width);
  const outline = [
    { x: scaled(-1, halfWidth), y: halfLength },
    { x: halfWidth, y: halfLength },
    { x: halfWidth, y: scaled(-1, shoulder) },
    { x: tip, y: scaled(-1, halfLength) },
    { x: scaled(-1, tip), y: scaled(-1, halfLength) },
    { x: scaled(-1, halfWidth), y: scaled(-1, shoulder) },
  ];
  const leg = (
    name: string,
    x: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    low: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    high: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: {
      type: "strut",
      radius: legRadius,
      from: { part: null, offset: { x, y: legRadius, z: low } },
      to: { part: null, offset: { x, y: under, z: high } },
    },
    color: METAL,
    surface: "steel",
  });
  const foot = (
    name: string,
    z: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: {
      type: "strut",
      radius: legRadius,
      from: { part: null, offset: { x: scaled(-1, halfWidth), y: legRadius, z } },
      to: { part: null, offset: { x: halfWidth, y: legRadius, z } },
    },
    color: METAL,
    surface: "steel",
  });
  const back = scaled(-1, spread);
  return {
    type: "model",
    location,
    id: id ?? "ironingSet",
    name: "ironingBoard",
    draw: {
      family: "ironingSet",
      units: IRONING_SET_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "ironingBoard",
          options: {
            clothesIron: {},
            ironingBoard: {
              limits: authoredLimits(IRONING_SET_UNITS, {
                height: "The board stands above the floor.",
                boardLength: "The board has a positive length.",
                boardWidth: "The board has a positive width.",
                boardThickness: "The top has a positive thickness.",
                noseLength: "The nose tapers over a positive length.",
                legDiameter: "The legs are positive tubes.",
                restLength: "The rest holds an iron.",
                mass: "The board has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: { boardLength: 1, noseLength: -1 },
          minimum: 0,
          reason: "The nose is part of the board's length.",
        },
        {
          terms: { height: 1, boardThickness: -1, legDiameter: -1 },
          minimum: 0,
          reason: "The legs stand between floor and top.",
        },
      ],
    },
    parts: [
      {
        id: "top",
        shape: { type: "extrusion", outer: outline, depth: thickness },
        color: CLOTH,
        surface: "fabric",
      },
      leg("legLeft", side, back, spread),
      leg("legRight", scaled(-1, side), spread, back),
      foot("footBack", back),
      foot("footFront", spread),
      {
        id: "restPlate",
        shape: {
          type: "box",
          width: scaled(0.6, width),
          height: scaled(0.25, thickness),
          depth: rest,
        },
        color: METAL,
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: sum(under, scaled(0.5, thickness)) },
          turn: { x: -90 },
        },
        child: { part: "top" },
      },
      {
        parent: {
          part: null,
          offset: { y: under, z: scaled(-1, halfLength) },
        },
        child: { part: "restPlate", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "boardTop",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width,
        depth: difference(length, nose),
      },
      {
        id: "taperedNose",
        kind: "surface",
        at: {
          part: null,
          offset: {
            y: height,
            z: difference(halfLength, scaled(0.5, nose)),
          },
        },
        width: scaled(0.4, width),
        depth: nose,
      },
      {
        id: "ironRest",
        kind: "surface",
        at: { part: "restPlate", align: { y: "max" } },
        width: scaled(0.6, width),
        depth: rest,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
