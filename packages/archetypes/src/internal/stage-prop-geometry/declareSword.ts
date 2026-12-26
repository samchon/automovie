import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { CREATE_SWORD_SHAPES_NAMES } from "./CREATE_SWORD_SHAPES_NAMES";
import { swordBladeSections } from "./swordBladeSections";

/**
 * A ground blade above a guard, a grip and a pommel, balanced at its measured
 * point.
 *
 * The blade leaves the guard along `+Y` and bends back toward `-Z` by the shape's
 * `curve`. Its length is the straight distance from the guard to the point.
 */
export function declareSword(
  params: AutoMovieArchetypeSword.IParams,
  shape: AutoMovieArchetypeSword.IShape,
  colors: Readonly<Record<AutoMovieArchetypeSword.Colored, string>>,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const bladeLength = quantity<Dimension>("bladeLength");
  const bladeWidth = quantity<Dimension>("bladeWidth");
  const hiltLength = quantity<Dimension>("hiltLength");
  const { bow, fuller, guardForm, guardHeight } = shape;
  const pommelHeight: number = shape.cap ?? 2 * shape.pommel;
  const grip: Bind = difference(hiltLength, guardHeight + pommelHeight);
  const radius: number = 0.5 * shape.guard;

  const guard = (): Node<IAutoMovieModelElement>["shape"] => {
    switch (guardForm) {
      case "disc":
        return { type: "cylinder", radius, height: guardHeight };
      case "cup":
        // The bowl opens toward the pommel and closes round the grip's end.
        return {
          type: "tube",
          stations: [
            { y: -shape.cupDepth, outer: radius, inner: radius - guardHeight },
            {
              y: -guardHeight,
              outer: 0.5 * (radius + 0.5 * shape.grip),
              inner: 0.5 * shape.grip,
            },
            {
              y: 0,
              outer: 0.5 * (radius + 0.5 * shape.grip) - guardHeight,
              inner: 0,
            },
          ],
        };
      case "cross":
        return {
          type: "box",
          width: shape.guardWidth,
          height: guardHeight,
          depth: shape.guard,
        };
    }
  };

  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "blade",
      color: colors.blade,
      shape: { type: "loft", outer: swordBladeSections(shape) },
    },
    {
      id: "guard",
      color: colors.guard,
      share: shape.hilt[0],
      shape: guard(),
    },
    {
      id: "grip",
      color: colors.grip,
      share: shape.hilt[1],
      shape: { type: "cylinder", radius: 0.5 * shape.grip, height: grip },
    },
    {
      id: "pommel",
      color: colors.pommel,
      share: shape.hilt[2],
      shape:
        shape.cap === null
          ? { type: "sphere", radius: shape.pommel }
          : { type: "cylinder", radius: shape.pommel, height: shape.cap },
    },
  ];
  if (bow !== null) {
    // Down before the knuckles from the guard and in to the pommel.
    const knee = {
      part: null,
      offset: { y: scaled(-bow.knee, hiltLength), z: bow.reach },
    } as const;
    parts.push(
      {
        id: "bow",
        color: colors.guard,
        share: 0.5 * bow.share,
        shape: {
          type: "strut",
          radius: bow.radius,
          round: true,
          from: { part: null, offset: { y: -0.5 * guardHeight, z: bow.reach } },
          to: knee,
        },
      },
      {
        id: "bowEnd",
        color: colors.guard,
        share: 0.5 * bow.share,
        shape: {
          type: "strut",
          radius: bow.radius,
          round: true,
          from: knee,
          to: {
            part: null,
            offset: {
              y: sum(scaled(-1, hiltLength), 0.5 * pommelHeight),
              z: shape.pommel,
            },
          },
        },
      },
    );
  }

  const connections: Node<IAutoMovieModelConnection>[] = [
    {
      // The turn that lays the point back by the curve.
      parent:
        shape.curve > 0
          ? {
              part: null,
              until: {
                about: { x: -1, y: 0, z: 0 },
                point: { x: 0, y: bladeLength, z: 0 },
                plane: {
                  part: null,
                  offset: { z: -shape.curve },
                  facing: { out: { x: 0, y: 0, z: -1 } },
                },
              },
            }
          : { part: null },
      child: { part: "blade" },
    },
    {
      parent: { part: null },
      child:
        guardForm === "cup" ? { part: "guard" } : { part: "guard", align: { y: "max" } },
    },
    {
      parent: { part: null, offset: { y: -guardHeight } },
      child: { part: "grip", align: { y: "max" } },
    },
    {
      parent: { part: "grip", align: { y: "min" } },
      child: { part: "pommel", align: { y: "max" } },
    },
  ];

  /** A line from outside the blade to its middle, along one of the model's axes. */
  const met = (
    from: Readonly<{ x: Bind; z: Bind }>,
    toward: "x" | "z",
    sign: 1 | -1,
  ) => ({
    part: "blade",
    cast: {
      from: {
        part: "blade",
        offset: { ...from, y: scaled(MIDDLE, bladeLength) },
      },
      toward: { x: 0, y: 0, z: 0, [toward]: -sign },
    },
    axes: "model" as const,
    facing: {
      out: { x: 0, y: 0, z: 0, [toward]: sign },
      along: { x: 0, y: 1, z: 0 },
    },
  });
  const start: number = 1 - shape.pointLength;
  const reached: number = Math.min(MIDDLE / start, 1);
  const broad: number = 1 - (1 - shape.narrowing) * reached;
  /** The blade's middle line where it is met, off the line to the point. */
  const middle: Bind = sum(
    shape.curve * MIDDLE * (1 - MIDDLE),
    scaled(0.5 * shape.pointPlace * shape.narrowing * reached, bladeWidth),
  );

  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    // Taken from the back. The blade leaves the thumb's side, and the little finger's when the grip is reversed.
    ...([
      { id: "grip", along: 1, taken: true },
      { id: "reverseGrip", along: -1, taken: shape.reverse },
    ] as const)
      .filter((hold) => hold.taken)
      .map(
        (hold): Node<IAutoMovieModelSite<Affordance>> => ({
          id: hold.id,
          symmetry: "none",
          at: {
            part: "grip",
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: hold.along, z: 0 },
            },
          },
          aperture: shape.grip,
          length: grip,
        }),
      ),
    ...([
      { id: "edge", side: 1, sharp: true },
      { id: "falseEdge", side: -1, sharp: shape.double },
    ] as const)
      .filter((edge) => edge.sharp)
      .map(
        (edge): Node<IAutoMovieModelSite<Affordance>> => ({
          id: edge.id,
          at: met(
            { x: 0, z: sum(middle, scaled(edge.side, bladeWidth)) },
            "z",
            edge.side,
          ),
          length: bladeLength,
        }),
      ),
    {
      id: "flat",
      // Something flat lies on the rim of a fuller and not in it.
      at: met(
        {
          x: shape.thickness,
          z:
            fuller === null
              ? middle
              : sum(
                  middle,
                  scaled((fuller.place + 0.5 * fuller.width) * broad, bladeWidth),
                ),
        },
        "x",
        1,
      ),
      width: bladeLength,
      depth: scaled(broad, bladeWidth),
    },
    {
      id: "tip",
      at: { part: "blade", offset: { y: bladeLength } },
    },
  ];

  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: CREATE_SWORD_SHAPES_NAMES[params.kind],
    draw,
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    fits: [
      // A curved blade leans back in the guard, seating no deeper than the guard's height.
      ...(shape.curve > 0
        ? [{
            parts: ["blade", "guard"],
            depth: Math.min(shape.curve, guardHeight),
          }]
        : []),
      // The bow runs out of the guard and into the pommel.
      ...(bow === null
        ? []
        : [{ parts: ["guard", "bow", "bowEnd", "pommel"], depth: Math.max(bow.radius, 0.5 * guardHeight) }]),
    ],
    connections,
    relations: [
      { type: "apart", things: ["blade"], from: ["grip", "pommel"] },
      ...(bow === null
        ? []
        : [{ type: "apart" as const, things: ["bow", "bowEnd"], from: ["grip"] }]),
    ],
    sites: touching(sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
      balance: {
        at: { part: null, offset: { y: quantity<Dimension>("balance") } },
        against: [
          "guard",
          "grip",
          "pommel",
          ...(bow === null ? [] : ["bow", "bowEnd"]),
        ],
      },
    },
  };
  if (params.detail !== "high") return model;
  // An oval haft gives the fingers the direction of the blade. The pommel
  // has a foot against the haft and a smaller face at the free end.
  const haft = (at: number, breadth: number) => {
    const edge: number = shape.grip / 2;
    const flat: number = breadth * edge;
    return Sketch.section<Dimension>(scaled(at, grip), [
      { point: [flat, 0] }, { point: [0, edge] },
      { point: [-flat, 0] }, { point: [0, -edge] },
    ]);
  };
  const end = (at: number, breadth: number) => {
    const r: number = shape.pommel * breadth;
    return Sketch.section<Dimension>(at * pommelHeight, [
      { point: [r, 0] }, { point: [0, r] }, { point: [-r, 0] }, { point: [0, -r] },
    ]);
  };
  return Detail.apply(model, {
    detail: params.detail,
    drawings: [
      { part: "grip", form: Sketch.loft([
        haft(-0.5, 0.95), haft(-0.24, 0.76), haft(0.15, 0.83), haft(0.5, 1),
      ]) },
      { part: "pommel", form: shape.cap === null
        ? Sketch.loft([end(-0.5, 0.36), end(-0.28, 0.86), end(0, 1), end(0.5, 0.58)])
        : Sketch.loft([end(-0.5, 0.8), end(0, 1), end(0.5, 0.98)]) },
    ],
  });
}
type Affordance = AutoMovieArchetypeSword.Affordance;
type Dimension = AutoMovieArchetypeSword.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** How far along the blade its edges and flat are met. */
const MIDDLE = 0.5;
