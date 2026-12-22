import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { WATERING_CAN_UNITS } from "./WATERING_CAN_UNITS";

type Dimension = AutoMovieArchetypeWateringCan.Dimension;
type Affordance = AutoMovieArchetypeWateringCan.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const BODY: string = "#4d6b4a";
const HANDLE: string = "#2f3b2e";

/** An open can with a rear and a top handle, an inclined spout and a rose. */
export function createWateringCanArchetype(
  params: AutoMovieArchetypeWateringCan.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const bodyRadius = scaled(0.5, quantity<Dimension>("bodyDiameter"));
  const height = quantity<Dimension>("bodyHeight");
  const wall = quantity<Dimension>("wallThickness");
  const fillRadius = scaled(0.5, quantity<Dimension>("fillDiameter"));
  const spoutLength = quantity<Dimension>("spoutLength");
  const rootRadius = scaled(0.5, quantity<Dimension>("spoutRootDiameter"));
  const tipRadius = scaled(0.5, quantity<Dimension>("spoutTipDiameter"));
  const roseRadius = scaled(0.5, quantity<Dimension>("roseDiameter"));
  const handle = quantity<Dimension>("handleDiameter");
  const handleRadius = scaled(0.5, handle);
  const rise = quantity<Dimension>("topHandleRise");
  const halfSpan = scaled(0.5, quantity<Dimension>("topHandleSpan"));
  const reach = quantity<Dimension>("rearHandleReach");
  const top = quantity<Dimension>("rearHandleTop");
  const bottom = quantity<Dimension>("rearHandleBottom");
  const back = difference<Dimension>(bodyRadius, wall);
  const outerZ = sum<Dimension>(bodyRadius, reach);
  const negativeBack = scaled(-1, back);
  const negativeOuter = scaled(-1, outerZ);
  const negativeHalfSpan = scaled(-1, halfSpan);
  const archTop = sum<Dimension>(height, rise);
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "floor",
      shape: { type: "cylinder", radius: bodyRadius, height: wall },
      color: BODY,
      surface: "plastic",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: bodyRadius, inner: difference(bodyRadius, wall) },
          {
            y: difference(height, scaled(2, wall)),
            outer: bodyRadius,
            inner: difference(bodyRadius, wall),
          },
        ],
      },
      color: BODY,
      surface: "plastic",
    },
    {
      id: "cover",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: bodyRadius, inner: fillRadius },
          { y: wall, outer: bodyRadius, inner: fillRadius },
        ],
      },
      color: BODY,
      surface: "plastic",
    },
    {
      id: "spout",
      shape: {
        type: "loft",
        closed: true,
        outer: [
          { y: 0, radius: rootRadius, segments: 20 },
          { y: spoutLength, radius: tipRadius, segments: 20 },
        ],
        inner: [
          { y: 0, radius: difference(rootRadius, wall), segments: 20 },
          { y: spoutLength, radius: difference(tipRadius, wall), segments: 20 },
        ],
      },
      color: BODY,
      surface: "plastic",
    },
    {
      id: "rose",
      shape: {
        type: "tube",
        segments: 24,
        stations: [
          { y: 0, outer: tipRadius },
          { y: quantity<Dimension>("roseLength"), outer: roseRadius },
        ],
      },
      color: HANDLE,
      surface: "plastic",
    },
    {
      id: "rearHandle",
      shape: {
        type: "path",
        radius: handleRadius,
        round: true,
        points: [
          { x: 0, y: top, z: negativeBack },
          { x: 0, y: top, z: sum(negativeOuter, handle) },
          { x: 0, y: difference(top, handle), z: negativeOuter },
          { x: 0, y: sum(bottom, handle), z: negativeOuter },
          { x: 0, y: bottom, z: sum(negativeOuter, handle) },
          { x: 0, y: bottom, z: negativeBack },
        ],
      },
      color: HANDLE,
      surface: "plastic",
    },
    {
      id: "topHandle",
      shape: {
        type: "path",
        radius: handleRadius,
        round: true,
        points: [
          { x: 0, y: height, z: halfSpan },
          { x: 0, y: difference(archTop, handle), z: halfSpan },
          { x: 0, y: archTop, z: difference(halfSpan, handle) },
          { x: 0, y: archTop, z: sum(negativeHalfSpan, handle) },
          { x: 0, y: difference(archTop, handle), z: negativeHalfSpan },
          { x: 0, y: height, z: negativeHalfSpan },
        ],
      },
      color: HANDLE,
      surface: "plastic",
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
    {
      parent: { part: "floor", align: { y: "max" } },
      child: { part: "wall", align: { y: "min" } },
    },
    {
      parent: { part: "wall", align: { y: "max" } },
      child: { part: "cover", align: { y: "min" } },
    },
    {
      parent: {
        part: null,
        offset: { y: quantity<Dimension>("spoutRootHeight"), z: back },
        facing: {
          out: {
            x: 0,
            y: quantity<Dimension>("spoutRise"),
            z: quantity<Dimension>("spoutReach"),
          },
        },
      },
      child: { part: "spout", align: { y: "min" } },
    },
    {
      parent: { part: "spout", align: { y: "max" } },
      child: { part: "rose", align: { y: "min" } },
    },
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "rearHandle",
      kind: "handle",
      symmetry: "none",
      at: {
        part: null,
        offset: {
          y: scaled(0.5, sum<Dimension>(top, bottom)),
          z: negativeOuter,
        },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: handle,
      length: difference<Dimension>(difference(top, bottom), scaled(2, handle)),
    },
    {
      id: "topHandle",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { y: archTop },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      grip: "power",
      aperture: handle,
      length: difference<Dimension>(
        scaled(2, halfSpan),
        scaled(2, handle),
      ),
    },
    {
      id: "spout",
      kind: "socket",
      direction: "along",
      at: { part: "spout", align: { y: "max" } },
    },
    {
      id: "roseHead",
      kind: "surface",
      direction: "along",
      at: { part: "rose", align: { y: "max" } },
      width: scaled(2, roseRadius),
      depth: scaled(2, roseRadius),
    },
    {
      id: "fillOpening",
      kind: "circular-aperture",
      at: {
        part: "cover",
        align: { y: "max" },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      radius: fillRadius,
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "wateringCan",
    name: "watering can",
    draw: {
      family: "wateringCan",
      units: WATERING_CAN_UNITS,
      seed,
      fixed,
      bands: {},
      limits: authoredLimits(WATERING_CAN_UNITS, {
        bodyDiameter: "The can's body is a positive diameter.",
        bodyHeight: "The body rises from its floor.",
        wallThickness: "The wall has a positive thickness.",
        fillDiameter: "The fill opening has a positive diameter.",
        spoutRootHeight: "The spout leaves the body above its floor.",
        spoutRise: "The spout climbs as it leaves the body.",
        spoutReach: "The spout runs forward as it leaves the body.",
        spoutLength: "The spout has a positive length.",
        spoutRootDiameter: "The spout's root is a positive diameter.",
        spoutTipDiameter: "The spout's tip is a positive diameter.",
        roseDiameter: "The rose is a positive diameter.",
        roseLength: "The rose has a positive length.",
        handleDiameter: "Each handle bar has a positive diameter.",
        rearHandleReach: "The rear handle stands off the body.",
        rearHandleTop: "The rear handle's upper end lies above its lower end.",
        rearHandleBottom: "The rear handle's lower end lies above the floor.",
        topHandleRise: "The top handle stands above the cover.",
        topHandleSpan: "The top handle spans the cover.",
        mass: "The empty can has a positive mass.",
      }),
      constraints: [
        {
          terms: { bodyDiameter: 1, fillDiameter: -1, wallThickness: -2 },
          minimum: 0,
          reason: "The fill opening lies inside the wall.",
        },
        {
          terms: { bodyHeight: 1, wallThickness: -3 },
          minimum: 0,
          reason: "The body has room between floor and cover.",
        },
        {
          terms: { spoutTipDiameter: 0.5, wallThickness: -1 },
          minimum: 0,
          reason: "The spout's tip is hollow.",
        },
        {
          terms: { spoutRootDiameter: 1, spoutTipDiameter: -1 },
          minimum: 0,
          reason: "The spout narrows from the body.",
        },
        {
          terms: { bodyHeight: 1, rearHandleTop: -1 },
          minimum: 0,
          reason: "The rear handle meets the body wall.",
        },
        {
          terms: {
            rearHandleTop: 1,
            rearHandleBottom: -1,
            handleDiameter: -2,
          },
          minimum: 0.07,
          reason: "A whole hand holds the rear handle's upright bar.",
        },
        {
          terms: { rearHandleReach: 1, handleDiameter: -0.5 },
          minimum: 0.035,
          reason: "The fingers pass behind the rear handle.",
        },
        {
          terms: { topHandleRise: 1, handleDiameter: -0.5 },
          minimum: 0.035,
          reason: "The fingers pass under the top handle.",
        },
        {
          terms: {
            topHandleSpan: 0.5,
            fillDiameter: -0.5,
            handleDiameter: -0.5,
          },
          minimum: 0,
          reason: "The top handle stands on the cover beside the fill opening.",
        },
        {
          terms: { bodyDiameter: 1, topHandleSpan: -1, handleDiameter: -1 },
          minimum: 0,
          reason: "The top handle stays over the body.",
        },
      ],
    },
    parts,
    connections,
    sites,
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
