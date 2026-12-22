import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareKitchenDraw } from "./declareKitchenDraw";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const STEEL: string = "#c3c7cc";

/** The columns of openings by their place across the face, a share of `width`. */
const COLUMNS = [
  { id: "toothRight", share: -0.25 },
  { id: "toothMiddle", share: 0 },
  { id: "toothLeft", share: 0.25 },
] as const;

/** Openings in each column, equal steps up the face. */
const ROWS = [1, 2, 3, 4, 5] as const;

/**
 * A box grater standing on its open base, its cutting face toward `+Z`: a
 * raised tooth stands out over the lower edge of each opening.
 */
export function createGrater(
  params: AutoMovieArchetypeKitchenUtensil.IGraterParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wallThickness");
  const halfWidth = scaled(0.5, width);
  const halfDepth = scaled(0.5, depth);
  const holeWidth = scaled(0.5, quantity<Dimension>("holeWidth"));
  const holeHeight = scaled(0.5, quantity<Dimension>("holeHeight"));
  const face = difference<Dimension>(halfDepth, scaled(0.5, wall));
  const side = difference<Dimension>(halfWidth, scaled(0.5, wall));
  const rise = quantity<Dimension>("handleRise");
  const handleRadius = scaled(0.5, quantity<Dimension>("handleDiameter"));
  const reach = difference<Dimension>(halfWidth, scaled(2, handleRadius));
  const arch = sum<Dimension>(height, rise);
  const openings = COLUMNS.flatMap((column) =>
    ROWS.map((row) => {
      const x = scaled(column.share, width);
      const y = scaled(row / 6, height);
      return [
        { x: difference(x, holeWidth), y: difference(y, holeHeight) },
        { x: sum(x, holeWidth), y: difference(y, holeHeight) },
        { x: sum(x, holeWidth), y: sum(y, holeHeight) },
        { x: difference(x, holeWidth), y: sum(y, holeHeight) },
      ];
    }),
  );
  const plate = (
    name: string,
    across: Node<IAutoMovieModelElement>["shape"],
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: across,
    color: STEEL,
    surface: "steel",
  });
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "box grater",
    draw: declareKitchenDraw({
      kind: "grater",
      seed,
      fixed,
      reasons: {
        width: "The grater has a positive width.",
        depth: "The grater has a positive depth.",
        height: "The grater rises from its open base.",
        wallThickness: "The sheet has a positive thickness.",
        holeWidth: "Each opening has a positive width.",
        holeHeight: "Each opening has a positive height.",
        handleRise: "The handle arches above the top.",
        handleDiameter: "The handle is a positive diameter.",
        mass: "The grater has a positive mass.",
      },
      constraints: [
        {
          terms: { width: 0.2, holeWidth: -1 },
          minimum: 0,
          reason: "The openings stand apart across the face.",
        },
        {
          terms: { height: 0.12, holeHeight: -1 },
          minimum: 0,
          reason: "The openings stand apart up the face.",
        },
        {
          terms: { handleRise: 1, handleDiameter: -0.5 },
          minimum: 0.035,
          reason: "The fingers pass under the top handle.",
        },
      ],
    }),
    parts: [
      {
        id: "grateFace",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, halfWidth), y: 0 },
            { x: halfWidth, y: 0 },
            { x: halfWidth, y: height },
            { x: scaled(-1, halfWidth), y: height },
          ],
          holes: openings,
          depth: wall,
        },
        color: STEEL,
        surface: "steel",
      },
      ...COLUMNS.map((column) =>
        plate(column.id, {
          type: "plate",
          width: scaled(1.6, holeWidth),
          thickness: wall,
          from: { part: null },
          to: {
            part: null,
            offset: { y: holeHeight, z: scaled(0.4, holeHeight) },
          },
          lies: "above",
        }),
      ),
      plate("back", { type: "box", width, height, depth: wall }),
      plate("sideLeft", {
        type: "box",
        width: wall,
        height,
        depth: difference(depth, scaled(2, wall)),
      }),
      plate("sideRight", {
        type: "box",
        width: wall,
        height,
        depth: difference(depth, scaled(2, wall)),
      }),
      plate("top", {
        type: "box",
        width: difference(width, scaled(2, wall)),
        height: wall,
        depth: difference(depth, scaled(2, wall)),
      }),
      {
        id: "topHandle",
        shape: {
          type: "path",
          radius: handleRadius,
          round: true,
          points: [
            { x: reach, y: height, z: 0 },
            { x: reach, y: difference(arch, handleRadius), z: 0 },
            { x: difference(reach, scaled(2, handleRadius)), y: arch, z: 0 },
            { x: difference(scaled(2, handleRadius), reach), y: arch, z: 0 },
            { x: scaled(-1, reach), y: difference(arch, handleRadius), z: 0 },
            { x: scaled(-1, reach), y: height, z: 0 },
          ],
        },
        color: "#2b2f33",
        surface: "plastic",
      },
    ],
    repeats: COLUMNS.map((column) => ({
      parts: [column.id],
      at: {
        part: null,
        offset: {
          x: scaled(column.share, width),
          y: difference(scaled(ROWS[0] / 6, height), holeHeight),
          z: face,
        },
      },
      course: { type: "line" as const, along: "y" as const, align: "min" as const },
      count: ROWS.length,
      spacing: scaled(1 / 6, height),
    })),
    connections: [
      {
        parent: { part: null, offset: { z: face } },
        child: { part: "grateFace", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { z: scaled(-1, face) } },
        child: { part: "back", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: side } },
        child: { part: "sideLeft", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: scaled(-1, side) } },
        child: { part: "sideRight", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "top", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "topHandle",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: arch },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: quantity<Dimension>("handleDiameter"),
        length: scaled(2, difference<Dimension>(reach, scaled(2, handleRadius))),
      },
      {
        id: "grateFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: "grateFace",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
      {
        id: "base",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
