import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { STORAGE_PULL } from "./STORAGE_PULL";
import { declareBarPull } from "./declareBarPull";
import { declareHollowCase } from "./declareHollowCase";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

type Dimension = AutoMovieArchetypeStorage.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Each side of a drawer: its sign along `X`, its outer and its inner edge. */
const SIDES = [
  ["Left", 1, "max", "min"],
  ["Right", -1, "min", "max"],
] as const;

/**
 * A chest or a filing cabinet of equal drawers, each with a bar pull.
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
  Dimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
  const chest: boolean = params.kind === "chest";
  const drawers: number = params.drawers ?? (chest ? 3 : 4);
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const panel = quantity<Dimension>("panel");
  const leaf = quantity<Dimension>("leaf");
  const wall = quantity<Dimension>("wall");
  const travel = quantity<Dimension>("travel");
  const slideSpace = quantity<Dimension>("slideSpace");
  const pitch: Value = { operator: "/", left: height, right: drawers };
  const inner: Value = difference(width, scaled(2, panel));
  const boxWidth: Value = difference(inner, scaled(2, slideSpace));
  const boxHeight: Value = difference(
    pitch,
    scaled(2, quantity<Dimension>("boxRoom")),
  );
  const boxDepth: Value = difference(
    difference(depth, leaf),
    sum(panel, quantity<Dimension>("rearGap")),
  );
  const wallHeight: Value = difference(boxHeight, wall);
  const gap: Value = scaled(2, quantity<Dimension>("reveal"));
  const lining: string = chest ? "#c9a77c" : "#a3acb4";
  const shell = declareHollowCase<Dimension>(
    { width, height, depth: difference(depth, leaf), panel },
    { y: 0, z: scaled(-0.5, depth) },
    { color: chest ? "#9b7a55" : "#8f979e" },
  );
  const member = (id: string) =>
    boxPart<Dimension>(
      id,
      quantity<Dimension>("slideMember"),
      quantity<Dimension>("slideHeight"),
      quantity<Dimension>("slideLength"),
      "#b9bcc2",
    );
  const pull = declareBarPull<Dimension>(
    "pull",
    { part: "front" },
    "x",
    STORAGE_PULL,
  );
  const slides = ["slideLeft", "slideRight"];
  const box = ["box", "boxLeft", "boxRight", "boxRear"];
  const drawer = [
    ...box,
    "runnerLeft",
    "runnerRight",
    "front",
    ...pull.parts.map(({ id }) => id),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: chest ? "chest of drawers" : "filing cabinet",
    draw: drawStorage(params.kind, params, seed, drawers),
    parts: [
      ...shell.parts,
      boxPart<Dimension>("box", boxWidth, wall, boxDepth, lining),
      boxPart<Dimension>("boxRear", boxWidth, wallHeight, wall, lining),
      ...SIDES.flatMap(([side]) => [
        boxPart<Dimension>(
          `box${side}`,
          wall,
          wallHeight,
          difference(boxDepth, wall),
          lining,
        ),
        member(`track${side}`),
        member(`slide${side}`),
        member(`runner${side}`),
      ]),
      boxPart<Dimension>(
        "front",
        difference(width, gap),
        difference(pitch, gap),
        leaf,
        chest ? "#b08a60" : "#8f979e",
      ),
      ...pull.parts,
    ],
    // The drawers stand a pitch apart up the case's front, each in its own
    // half-pitch.
    repeats: [
      {
        parts: [...drawer, ...slides, "trackLeft", "trackRight"],
        at: { part: null, offset: { z: difference(scaled(0.5, depth), leaf) } },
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
              offset: {
                z: sum(
                  leaf,
                  sum(
                    quantity<Dimension>("pullClearance"),
                    scaled(0.5, quantity<Dimension>("pullDiameter")),
                  ),
                ),
              },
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
        sites: touching([{ id: "pull", ...pull.handle }]),
      },
    ],
    connections: [
      ...shell.connections,
      {
        parent: { part: null, offset: { y: scaled(-0.5, boxHeight) } },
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
              offset: { x: scaled(0.5 * sign, inner) },
            },
            child: { part: `track${side}`, align: { x: outer, z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: scaled(0.5 * sign, difference(inner, slideSpace)) },
            },
            child: { part: `slide${side}`, align: { z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: scaled(0.5 * sign, boxWidth) },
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
    sites: touching(declareStorageFaces(width, height, depth)),
    relations: [
      pull.relation,
      {
        type: "apart",
        things: box,
        from: ["side-left", "side-right", "back", "bottom", "roof"],
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: chest ? "wood" : "metal",
    },
  };
}
