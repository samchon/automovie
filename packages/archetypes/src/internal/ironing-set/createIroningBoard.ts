import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { IRONING_SET_UNITS } from "./IRONING_SET_UNITS";

type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Affordance = AutoMovieArchetypeIroningSet.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Element = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  Dimension
>;

const METAL: string = "#aeb4bb";
const CLOTH: string = "#cdd8e6";
const RUBBER: string = "#2d3034";

/**
 * A standing ironing board, its tapered nose toward `+Z`, on two frames crossed
 * at a pin, with a rest plate for the iron behind its square end.
 *
 * The outer frame turns about its rear foot, and the inner one about the pin.
 * Each frame's top bar bears the board, so lowering the board folds both.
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
  const diameter = quantity<Dimension>("legDiameter");
  const radius = scaled(0.5, diameter);
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const under = difference<Dimension>(height, thickness);
  const bearing = difference<Dimension>(under, radius);
  const rear = scaled(-0.44, length);
  const front = scaled(0.16, length);
  const middle = scaled(-0.14, length);
  const pin = scaled(0.5, under);
  const shoulder = difference<Dimension>(halfLength, nose);
  const tip = scaled(0.2, width);
  const outer = scaled(0.34, width);
  const inner = scaled(0.24, width);
  const outline = [
    { x: scaled(-1, halfWidth), y: halfLength },
    { x: halfWidth, y: halfLength },
    { x: halfWidth, y: scaled(-1, shoulder) },
    { x: tip, y: scaled(-1, halfLength) },
    { x: scaled(-1, tip), y: scaled(-1, halfLength) },
    { x: scaled(-1, halfWidth), y: scaled(-1, shoulder) },
  ];
  const bar = (
    name: string,
    half: Bind,
    y: Bind,
    z: Bind,
    color: string,
  ): Element => ({
    id: name,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x: scaled(-1, half), y, z } },
      to: { part: null, offset: { x: half, y, z } },
    },
    color,
    surface: color === RUBBER ? "rubber" : "steel",
  });
  const leg = (name: string, x: Bind, low: Bind, high: Bind): Element => ({
    id: name,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x, y: radius, z: low } },
      to: { part: null, offset: { x, y: bearing, z: high } },
    },
    color: METAL,
    surface: "steel",
  });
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
          terms: { height: 1, boardThickness: -1, legDiameter: -3 },
          minimum: 0,
          reason: "The folded frames lie between floor and top.",
        },
        {
          terms: { boardWidth: 0.1, legDiameter: -1 },
          minimum: 0,
          reason: "The inner frame passes between the outer tubes.",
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
      leg("outerLegLeft", outer, rear, front),
      leg("outerLegRight", scaled(-1, outer), rear, front),
      bar("outerTop", outer, bearing, front, METAL),
      bar("outerFoot", halfWidth, radius, rear, RUBBER),
      leg("innerLegLeft", inner, front, rear),
      leg("innerLegRight", scaled(-1, inner), front, rear),
      bar("innerTop", inner, bearing, rear, METAL),
      bar("innerFoot", halfWidth, radius, front, RUBBER),
      bar("crossPin", outer, pin, middle, METAL),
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
    joints: [
      {
        id: "boardHeight",
        kind: "slider",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        carries: ["top", "restPlate"],
        rides: null,
      },
      {
        id: "outerFrame",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: radius, z: rear },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: {
          point: { part: "outerTop" },
          plane: { part: null, offset: { y: scaled(2.5, diameter) } },
        },
        follows: {
          type: "level",
          id: "boardHeight",
          point: { part: "outerTop" },
          against: {
            part: "top",
            axes: "model",
            offset: { y: scaled(-0.5, sum<Dimension>(thickness, diameter)) },
          },
          step: 1,
        },
        carries: [
          "outerLegLeft",
          "outerLegRight",
          "outerTop",
          "outerFoot",
          "crossPin",
        ],
        rides: null,
      },
      {
        id: "innerFrame",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: pin, z: middle },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        follows: { type: "ratio", id: "outerFrame", ratio: 2 },
        carries: ["innerLegLeft", "innerLegRight", "innerTop", "innerFoot"],
        rides: "outerFrame",
      },
    ],
    sites: [
      {
        id: "boardTop",
        kind: "surface",
        at: {
          part: null,
          offset: { y: height, z: scaled(-0.5, nose) },
        },
        width,
        depth: difference(length, nose),
        rides: "boardHeight",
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
        rides: "boardHeight",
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
      rests: "rubber",
    },
  };
}
