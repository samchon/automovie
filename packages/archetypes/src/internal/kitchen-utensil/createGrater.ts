import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { declareKitchenDraw } from "./declareKitchenDraw";

/**
 * A box grater standing on its open base, its cutting face toward `+Z`: a
 * raised tooth stands out over the lower edge of each opening. The openings
 * stand in equal steps across the face and up it.
 */
export function createGrater(
  params: AutoMovieArchetypeKitchenUtensil.IGraterParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    columns = 3,
    rows = 5,
    colors,
    ...fixed
  } = params;
  const painted = { ...KITCHEN_UTENSIL_COLORS, ...colors };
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
  const stepX = quotient<never>(1, sum<never>(columns, 1));
  const stepY = quotient<never>(1, sum<never>(rows, 1));
  type Scope = Dimension | IAutoMovieCountedGroup.Index;
  const x = scaled<Scope>(
    difference<Scope>(scaled<Scope>({ dimension: "{column.next}" }, stepX), 0.5), width,
  );
  const y = scaled<Scope>(scaled<Scope>({ dimension: "{row.next}" }, stepY), height);
  const plate = (
    name: string,
    across: Node<IAutoMovieModelElement>["shape"],
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: across,
    color: painted.steel,
    surface: "steel",
  });
  const sizing = declareKitchenDraw({
    kind: "grater",
    seed,
    fixed,
    // Estimates, which stand until the author states the sizes.
    open: {
      toothRise: [
        scaled(0.2, quantity<Dimension>("holeHeight")),
        "Each tooth stands out of the face.",
      ],
      toothWidth: [
        scaled(0.8, quantity<Dimension>("holeWidth")),
        "Each tooth has a positive width.",
      ],
    },
    reasons: {
      width: "The grater has a positive width.",
      depth: "The grater has a positive depth.",
      height: "The grater rises from its open base.",
      wallThickness: "The sheet has a positive thickness.",
      holeWidth: "Each opening has a positive width.",
      holeHeight: "Each opening has a positive height.",
      handleRise: "The handle arches above the top.",
      handleDiameter: "The handle is a positive diameter.",
      ...(fixed.gripRoom === undefined
        ? {}
        : { gripRoom: "Fingers have a thickness." }),
      mass: "The grater has a positive mass.",
    },
    // The first two rows divide the face among its openings.
    constraints: [
      {
        terms: { width: stepX, holeWidth: -1 },
        minimum: 0,
        reason: "The openings stand apart across the face.",
      },
      {
        terms: { height: stepY, holeHeight: -1 },
        minimum: 0,
        reason: "The openings stand apart up the face.",
      },
      {
        terms: {
          handleRise: 1,
          handleDiameter: -0.5,
          ...(fixed.gripRoom === undefined ? {} : { gripRoom: -1 }),
        },
        minimum: 0,
        reason: "The fingers pass under the top handle.",
      },
      {
        terms: { width: 1, handleDiameter: -4 },
        minimum: 0,
        reason: "The top handle runs straight between its two bends.",
      },
    ],
  });
  const draw = {
    ...sizing,
    units: { ...sizing.units, columns: "" as const, rows: "" as const },
    fixed: { ...sizing.fixed, columns, rows },
    limits: {
      ...sizing.limits,
      columns: countLimit<Dimension>(1, "A grater has a column of openings.", MOST_COPIES),
      rows: countLimit<Dimension>(1, "A grater has a row of openings.", MOST_COPIES),
    },
  };
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "box grater",
    draw,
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
          depth: wall,
        },
        color: painted.steel,
        surface: "steel",
      },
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
        id: "topGrip",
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
        color: painted.handle,
        surface: "plastic",
      },
    ],
    groups: [{
      index: "column",
      count: {
        name: "columns", value: columns, least: 1, most: MOST_COPIES,
        reason: "A grater has a column of openings.",
      },
      each: {
        parts: [
          plate("tooth{column}", {
            type: "plate",
            width: quantity<Dimension>("toothWidth"),
            thickness: wall,
            from: { part: null },
            to: {
              part: null,
              offset: { y: holeHeight, z: quantity<Dimension>("toothRise") },
            },
            lies: "above",
          }),
        ],
        repeats: [{
          parts: ["tooth{column}"],
          at: {
            part: null,
            offset: {
              x,
              y: difference(scaled(stepY, height), holeHeight),
              z: face,
            },
          },
          course: { type: "line" as const, along: "y" as const, align: "min" as const },
          count: rows,
          spacing: scaled(stepY, height),
        }],
        groups: [{
          index: "row",
          count: {
            name: "rows", value: rows, least: 1, most: MOST_COPIES,
            reason: "A grater has a row of openings.",
          },
          each: {
            holes: {
              grateFace: [[
                { x: difference(x, holeWidth), y: difference(y, holeHeight) },
                { x: sum(x, holeWidth), y: difference(y, holeHeight) },
                { x: sum(x, holeWidth), y: sum(y, holeHeight) },
                { x: difference(x, holeWidth), y: sum(y, holeHeight) },
              ]],
            },
          },
        }],
      },
    }],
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
    sites: touching([
      {
        id: "grip",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: arch },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: quantity<Dimension>("handleDiameter"),
        length: scaled(2, difference<Dimension>(reach, scaled(2, handleRadius))),
      },
      {
        id: "grateFace",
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
        id: "rest",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
