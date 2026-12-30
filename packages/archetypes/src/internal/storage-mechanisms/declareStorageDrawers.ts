import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { stroked } from "../rig-ties/stroked";
import type { IStorageCase } from "./IStorageCase";
import type { IStorageParts } from "./IStorageParts";
import { STORAGE_PULL } from "./STORAGE_PULL";
import { STORAGE_ROUGHNESS } from "./STORAGE_ROUGHNESS";
import { declareBarPull } from "./declareBarPull";

type Dimension = AutoMovieArchetypeStorage.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** Each side of a drawer: its sign along `X`, its outer and its inner edge. */
const SIDES = [
  ["Left", 1, "max", "min"],
  ["Right", -1, "min", "max"],
] as const;

/**
 * Equal drawers over the whole front, each with a bar pull.
 *
 * Each drawer is an open box that hangs on a slide of three members a side: the
 * track on the case, the runner on the drawer, and a member between them that
 * comes out half as far as the drawer and so keeps hold of both.
 */
export function declareStorageDrawers(
  { foot, below, tall, inner, floor, colors, finish }: IStorageCase,
  count: number,
): IStorageParts {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const panel = quantity<Dimension>("panel");
  const leaf = quantity<Dimension>("leaf");
  const wall = quantity<Dimension>("wall");
  const travel = quantity<Dimension>("travel");
  const slideSpace = quantity<Dimension>("slideSpace");
  const pitch: Value = { operator: "/", left: tall, right: count };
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
  const board = (
    id: string,
    across: Value,
    high: Value,
    deep: Value,
    color: string,
  ): Node<IAutoMovieModelElement> => ({
    ...boxPart<Dimension>(id, across, high, deep, color),
    ...finish,
  });
  const member = (id: string): Node<IAutoMovieModelElement> => ({
    ...boxPart<Dimension>(
      id,
      quantity<Dimension>("slideMember"),
      quantity<Dimension>("slideHeight"),
      quantity<Dimension>("slideLength"),
      colors.slides,
    ),
    surface: "steel",
    roughness: STORAGE_ROUGHNESS.slides,
  });
  const pull = declareBarPull<Dimension>(
    "pull",
    { part: "front" },
    "x",
    STORAGE_PULL,
    colors.pulls,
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
    parts: [
      board("box", boxWidth, wall, boxDepth, colors.lining),
      board("boxRear", boxWidth, wallHeight, wall, colors.lining),
      ...SIDES.flatMap(([side]) => [
        board(
          `box${side}`,
          wall,
          wallHeight,
          difference(boxDepth, wall),
          colors.lining,
        ),
        member(`track${side}`),
        member(`slide${side}`),
        member(`runner${side}`),
      ]),
      board(
        "front",
        difference(width, gap),
        difference(pitch, gap),
        leaf,
        colors.front,
      ),
      ...pull.parts,
    ],
    fits: [pull.fit],
    // The drawers stand a pitch apart up the case's front, each in its own
    // half-pitch.
    repeats: [
      {
        parts: [...drawer, ...slides, "trackLeft", "trackRight"],
        at: {
          part: null,
          offset: {
            y: sum(foot, below),
            z: difference(scaled(0.5, depth), leaf),
          },
        },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: tall,
          space: "around",
        },
        count,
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
            carries: slides,
            // It stands on a member it moves, so it names what it rides.
            rides: null,
          },
        ],
        couplings: [stroked<Dimension>("slide", "drawer")],
        sites: touching([{ id: "pull", ...pull.handle }]),
      },
    ],
    connections: [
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
              offset: { x: scaled(scaled<never>(0.5, sign), inner) },
            },
            child: { part: `track${side}`, align: { x: outer, z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: scaled(scaled<never>(0.5, sign), difference(inner, slideSpace)) },
            },
            child: { part: `slide${side}`, align: { z: "max" } },
          },
          {
            parent: {
              part: null,
              offset: { x: scaled(scaled<never>(0.5, sign), boxWidth) },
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
    joints: [],
    sites: [],
    relations: [
      pull.relation,
      {
        type: "apart",
        things: box,
        from: ["side-left", "side-right", "back", floor.part, "roof"],
      },
    ],
  };
}
