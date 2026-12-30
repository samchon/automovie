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
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { IRONING_BOARD_BUILD } from "./IRONING_BOARD_BUILD";
import { IRONING_SET_COLORS } from "./IRONING_SET_COLORS";
import { IRONING_SET_UNITS } from "./IRONING_SET_UNITS";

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
  const { kind: _kind, location, id, build, colors: chosen, ...fixed } = params;
  const form = { ...IRONING_BOARD_BUILD, ...build };
  const colors = { ...IRONING_SET_COLORS.ironingBoard, ...chosen };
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
  const rear = scaled(-1, quantity<Dimension>("rearFoot"));
  const front = quantity<Dimension>("frontFoot");
  // The frames cross at their middles, so the inner one turns twice as far.
  const middle = scaled(0.5, sum<Dimension>(front, rear));
  const pin = scaled(0.5, under);
  const shoulder = difference<Dimension>(halfLength, nose);
  const noseWidth = quantity<Dimension>("noseWidth");
  const restWidth = quantity<Dimension>("restWidth");
  const tip = scaled(0.5, noseWidth);
  const outer = scaled(0.5, quantity<Dimension>("outerFrameWidth"));
  const inner = scaled(0.5, quantity<Dimension>("innerFrameWidth"));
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
    surface: "steel" | "rubber",
  ): Element => ({
    id: name,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x: scaled(-1, half), y, z } },
      to: { part: null, offset: { x: half, y, z } },
    },
    color: surface === "rubber" ? colors.foot : colors.frame,
    surface,
  });
  const leg = (name: string, x: Bind, low: Bind, high: Bind): Element => ({
    id: name,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x, y: radius, z: low } },
      to: { part: null, offset: { x, y: bearing, z: high } },
    },
    color: colors.frame,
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
      // Estimates, which stand until the author states the sizes.
      laws: {
        noseWidth: scaled(0.4, width),
        restWidth: scaled(0.6, width),
        rearFoot: scaled(0.44, length),
        frontFoot: scaled(0.16, length),
        outerFrameWidth: scaled(0.68, width),
        innerFrameWidth: scaled(0.48, width),
      },
      limits: authoredLimits<Dimension>(IRONING_SET_UNITS, {
        noseWidth: "The nose ends in a positive width.",
        restWidth: "The rest holds an iron.",
        rearFoot: "The rear feet stand behind the board's middle.",
        frontFoot: "The front feet stand ahead of the board's middle.",
        outerFrameWidth: "The outer legs stand apart.",
        innerFrameWidth: "The inner legs stand apart.",
      }),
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
      // Each row divides the board's length, width or height.
      constraints: [
        {
          terms: { boardLength: 1, noseLength: -1 },
          minimum: 0,
          reason: "The nose is part of the board's length.",
        },
        {
          terms: { height: 1, boardThickness: -1, legDiameter: scaled<never>(-1, sum<never>(form.folded, 0.5)) },
          minimum: 0,
          reason: "The folded frames lie between floor and top.",
        },
        {
          terms: { boardWidth: 1, outerFrameWidth: -1 },
          minimum: 0,
          reason: "The frames bear the board from below.",
        },
        {
          terms: { boardLength: 0.5, rearFoot: -1 },
          minimum: 0,
          reason: "The frames bear the board from below.",
        },
        {
          terms: { boardLength: 0.5, frontFoot: -1 },
          minimum: 0,
          reason: "The frames bear the board from below.",
        },
      ],
    },
    // The inner frame passes between the outer tubes, standing and folded.
    relations: [
      {
        type: "apart",
        things: ["innerLegLeft", "innerLegRight"],
        from: ["outerLegLeft", "outerLegRight"],
      },
    ],
    parts: [
      {
        id: "top",
        shape: { type: "extrusion", outer: outline, depth: thickness },
        color: colors.cloth,
        surface: "fabric",
      },
      {
        id: "restPlate",
        shape: {
          type: "box",
          width: restWidth,
          height: scaled(form.rest, thickness),
          depth: rest,
        },
        color: colors.frame,
        surface: "steel",
      },
      leg("outerLegLeft", outer, rear, front),
      leg("outerLegRight", scaled(-1, outer), rear, front),
      bar("outerTop", outer, bearing, front, "steel"),
      bar("outerFoot", halfWidth, radius, rear, "rubber"),
      leg("innerLegLeft", inner, front, rear),
      leg("innerLegRight", scaled(-1, inner), front, rear),
      bar("innerTop", inner, bearing, rear, "steel"),
      bar("innerFoot", halfWidth, radius, front, "rubber"),
      bar("crossPin", outer, pin, middle, "steel"),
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
    // Each frame's legs meet its top bar, foot bar and the cross pin on their axes.
    fits: [
      {
        parts: [
          "outerLegLeft",
          "outerLegRight",
          "outerTop",
          "outerFoot",
          "crossPin",
        ],
        depth: radius,
      },
      {
        parts: [
          "innerLegLeft",
          "innerLegRight",
          "innerTop",
          "innerFoot",
          "crossPin",
        ],
        depth: radius,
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
          plane: { part: null, offset: { y: scaled(form.folded, diameter) } },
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
        carries: ["innerLegLeft", "innerLegRight", "innerTop", "innerFoot"],
        rides: "outerFrame",
      },
    ],
    sites: touching([
      {
        id: "boardTop",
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
        at: {
          part: null,
          offset: {
            y: height,
            z: difference(halfLength, scaled(0.5, nose)),
          },
        },
        width: noseWidth,
        depth: nose,
        rides: "boardHeight",
      },
      {
        id: "ironRest",
        at: { part: "restPlate", align: { y: "max" } },
        width: restWidth,
        depth: rest,
      },
    ]),
    rig: {
      couplings: [
        {
          type: "linkage",
          id: "outerRest",
          leader: { of: "boardHeight" },
          follower: { of: "outerFrame" },
          point: { part: "outerTop" },
          against: {
            part: "top",
            axes: "model",
            offset: { y: scaled(-0.5, sum<Dimension>(thickness, diameter)) },
          },
          along: { x: 0, y: 1, z: 0 },
        },
        geared<Dimension>("innerFrame", "outerFrame", 2),
      ],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "rubber",
    },
  };
}
type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Affordance = AutoMovieArchetypeIroningSet.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Element = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  Dimension
>;
