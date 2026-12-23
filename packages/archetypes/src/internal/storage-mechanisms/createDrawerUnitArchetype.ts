import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { boxPart } from "../device-parts/boxPart";
import { declareHollowCase } from "./declareHollowCase";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/** Thickness of a drawer's bottom and walls, authored, metres. */
const WALL: number = 0.012;

/**
 * The space a slide takes between a drawer and the case, its height and the
 * thickness of each of its three members, metres. The thickness is authored.
 *
 * @reference Accuride, 3832E technical sheet,
 *   https://res.cloudinary.com/amerhart/image/upload/Documents/Product/3832E%20Technical%20Sheet.pdf:
 *   a side space of 12.7 mm, a height of 45.7 mm and slides about as long as
 *   their travel.
 */
const SLIDE = { space: 0.0127, height: 0.0457, member: 0.004 } as const;

/** Each side of a drawer: its sign along `X`, its outer and its inner edge. */
const SIDES = [
  ["Left", 1, "max", "min"],
  ["Right", -1, "min", "max"],
] as const;

/**
 * A front's thickness, how far a pull stands off it and how thick its bar is,
 * and a pull's length, authored, metres.
 */
const PANEL: number = 0.02;
const PULL: number = 0.012;
const GRIP: number = 0.12;

/**
 * A chest of three drawers with bar pulls, or the HON 510's four drawers. No
 * source read places the filing cabinet's handles.
 *
 * Each drawer is an open box that hangs on a slide of three members a side: the
 * track on the case, the runner on the drawer, and a member between them that
 * comes out half as far as the drawer and so keeps hold of both.
 */
export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const draw = drawStorage(params.kind, params, seed);
  type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeStorage.Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const travel = { dimension: "travel" } as const;
  const chest = params.kind === "chest";
  const drawers = chest ? 3 : 4;
  const pitch = { operator: "/", left: height, right: drawers } as const;
  const carcass = { operator: "-", left: depth, right: PANEL } as const;
  const inner = { operator: "-", left: width, right: 2 * PANEL } as const;
  const boxWidth = {
    operator: "-",
    left: inner,
    right: 2 * SLIDE.space,
  } as const;
  const boxHeight = { operator: "-", left: pitch, right: 0.06 } as const;
  const boxDepth = { operator: "-", left: depth, right: 2 * PANEL + 0.01 } as const;
  const wallHeight = { operator: "-", left: boxHeight, right: WALL } as const;
  const slideLength = chest ? travel : boxDepth;
  const frontWidth = { operator: "-", left: width, right: 0.02 } as const;
  const frontHeight = { operator: "-", left: pitch, right: 0.02 } as const;
  const rear = { operator: "*", left: depth, right: -0.5 } as const;
  const front = {
    operator: "-",
    left: { operator: "/", left: depth, right: 2 },
    right: PANEL,
  } as const;
  const lining = chest ? "#c9a77c" : "#a3acb4";
  const shell = declareHollowCase<AutoMovieArchetypeStorage.Dimension>(
    { width, height, depth: carcass, panel: PANEL },
    { y: 0, z: rear },
    { color: chest ? "#9b7a55" : "#8f979e" },
  );
  const member = (id: string) =>
    boxPart<AutoMovieArchetypeStorage.Dimension>(
      id,
      SLIDE.member,
      SLIDE.height,
      slideLength,
      "#b9bcc2",
    );
  const slides = ["slideLeft", "slideRight"];
  const drawer = [
    "box",
    "boxLeft",
    "boxRight",
    "boxRear",
    "runnerLeft",
    "runnerRight",
    "front",
    ...(chest ? ["pull"] : []),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: chest ? "chest of drawers" : "filing cabinet",
    draw,
    parts: [
      ...shell.parts,
      boxPart("box", boxWidth, WALL, boxDepth, lining),
      boxPart("boxRear", boxWidth, wallHeight, WALL, lining),
      ...SIDES.flatMap(([side]) => [
        boxPart<AutoMovieArchetypeStorage.Dimension>(
          `box${side}`,
          WALL,
          wallHeight,
          { operator: "-", left: boxDepth, right: WALL },
          lining,
        ),
        member(`track${side}`),
        member(`slide${side}`),
        member(`runner${side}`),
      ]),
      {
        id: "front",
        shape: {
          type: "box",
          width: frontWidth,
          height: frontHeight,
          depth: PANEL,
        },
        color: chest ? "#b08a60" : "#8f979e",
      },
      ...(chest
        ? [
            {
              id: "pull",
              shape: {
                type: "strut",
                radius: PULL / 2,
                from: {
                  part: "front",
                  align: { z: "max" },
                  offset: { x: -GRIP / 2, z: PULL },
                },
                to: {
                  part: "front",
                  align: { z: "max" },
                  offset: { x: GRIP / 2, z: PULL },
                },
              },
              color: "#55595f",
            } satisfies Node<IAutoMovieModelElement>,
          ]
        : []),
    ],
    // The drawers stand a pitch apart up the case's front, each in its own
    // half-pitch.
    repeats: [
      {
        parts: [...drawer, ...slides, "trackLeft", "trackRight"],
        at: { part: null, offset: { z: front } },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: height,
          space: "around",
        },
        count: drawers,
        first: 1,
        joints: [
          {
            id: "drawer",
            kind: "slider",
            at: {
              part: null,
              offset: { z: chest ? PANEL + PULL : PANEL },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            travel,
            carries: drawer,
          },
          {
            id: "slide",
            kind: "slider",
            at: {
              part: "slideLeft",
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            travel: { operator: "/", left: travel, right: 2 },
            follows: { type: "stroke", id: "drawer" },
            carries: slides,
            // It stands on a member it moves, so it names what it rides.
            rides: null,
          },
        ],
        sites: chest
          ? [
              {
                id: "pull",
                kind: "handle",
                symmetry: "none",
                at: {
                  part: "front",
                  align: { z: "max" },
                  offset: { z: PULL },
                  facing: {
                    out: { x: 0, y: 0, z: 1 },
                    along: { x: 1, y: 0, z: 0 },
                  },
                },
                grip: "power",
                aperture: PULL,
                length: GRIP,
              },
            ]
          : [],
      },
    ],
    connections: [
      ...shell.connections,
      {
        parent: {
          part: null,
          offset: { y: { operator: "*", left: boxHeight, right: -0.5 } },
        },
        child: { part: "box", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "box", align: { y: "max", z: "min" } },
        child: { part: "boxRear", align: { y: "min", z: "min" } },
      },
      ...SIDES.flatMap(
        ([side, sign, outer, within]): Node<IAutoMovieModelConnection>[] => [
          {
            parent: { part: "box", align: { x: outer, y: "max", z: "max" } },
            child: { part: `box${side}`, align: { x: outer, y: "min", z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: { operator: "*", left: inner, right: 0.5 * sign } },
            },
            child: { part: `track${side}`, align: { x: outer, z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: {
                x: {
                  operator: "*",
                  left: { operator: "-", left: inner, right: SLIDE.space },
                  right: 0.5 * sign,
                },
              },
            },
            child: { part: `slide${side}`, align: { z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: { operator: "*", left: boxWidth, right: 0.5 * sign } },
            },
            child: { part: `runner${side}`, align: { x: within, z: "max" } },
          },
        ],
      ),
      {
        parent: { part: null },
        child: { part: "front", align: { z: "min" } },
      },
    ],
    sites: declareStorageFaces(width, height, depth),
    physics: {
      mass,
      material: "composite",
      acoustic: chest ? "wood" : "metal",
    },
  };
}
