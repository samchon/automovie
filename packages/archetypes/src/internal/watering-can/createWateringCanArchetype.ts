import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { WATERING_CAN_UNITS } from "./WATERING_CAN_UNITS";

type Dimension = AutoMovieArchetypeWateringCan.Dimension;
type Affordance = AutoMovieArchetypeWateringCan.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const BODY: string = "#4d6b4a";
const HANDLE: string = "#2f3b2e";

/** Rows and columns of the rose's holes, shares of its plate's radius. */
const HOLES = [-0.6, -0.2, 0.2, 0.6] as const;

/** Half the arc the body's wall leaves open behind the spout, degrees. */
const OUTLET: number = 8;

/**
 * An open can with a rear and a top handle. Its inclined spout runs from an
 * outlet in the body's wall to a hollow rose with a perforated face.
 */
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
  const spoutRoot = quantity<Dimension>("spoutRootHeight");
  const rootDiameter = quantity<Dimension>("spoutRootDiameter");
  const rootRadius = scaled(0.5, rootDiameter);
  const tipRadius = scaled(0.5, quantity<Dimension>("spoutTipDiameter"));
  const roseRadius = scaled(0.5, quantity<Dimension>("roseDiameter"));
  const roseLength = quantity<Dimension>("roseLength");
  const plateRadius = difference<Dimension>(roseRadius, wall);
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
  const outletBottom = difference<Dimension>(
    spoutRoot,
    scaled(0.3, rootDiameter),
  );
  const outletTop = sum<Dimension>(spoutRoot, scaled(0.3, rootDiameter));
  // The inclined root starts inside the body, so that its whole round end lies
  // behind the wall: its radius times the spout's slope, and the wall's own
  // curve.
  const slope: Bind = {
    operator: "/",
    left: quantity<Dimension>("spoutRise"),
    right: quantity<Dimension>("spoutReach"),
  };
  const inset = sum<Dimension>(
    { operator: "*", left: rootRadius, right: slope },
    scaled(2, wall),
  );
  const spoutEnd = sum<Dimension>(inset, spoutLength);
  const circle = (x: Bind, y: Bind, radius: Bind, segments: number) => [
    {
      center: { x, y },
      radii: { x: radius, y: radius },
      from: 0,
      to: 360,
      segments,
    },
  ];
  const ring = (
    name: string,
    from: Bind,
    to: Bind,
    opening?: number,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "tube",
      segments: 48,
      ...(opening !== undefined
        ? { arc: { from: 90 + opening, to: 450 - opening } }
        : {}),
      stations: [
        { y: 0, outer: bodyRadius, inner: back },
        { y: difference(to, from), outer: bodyRadius, inner: back },
      ],
    },
    color: BODY,
    surface: "plastic",
  });
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "floor",
      shape: { type: "cylinder", radius: bodyRadius, height: wall },
      color: BODY,
      surface: "plastic",
    },
    ring("wallLower", wall, outletBottom),
    ring("wallOutlet", outletBottom, outletTop, OUTLET),
    ring("wallUpper", outletTop, difference<Dimension>(height, wall)),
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
        type: "tube",
        segments: 24,
        stations: [
          { y: 0, outer: rootRadius, inner: difference(rootRadius, wall) },
          { y: inset, outer: rootRadius, inner: difference(rootRadius, wall) },
          { y: spoutEnd, outer: tipRadius, inner: difference(tipRadius, wall) },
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
          { y: 0, outer: tipRadius, inner: difference(tipRadius, wall) },
          { y: roseLength, outer: roseRadius, inner: plateRadius },
        ],
      },
      color: HANDLE,
      surface: "plastic",
    },
    {
      id: "rosePlate",
      shape: {
        type: "extrusion",
        outer: circle(0, 0, plateRadius, 24),
        holes: HOLES.flatMap((x) =>
          HOLES.map((y) =>
            circle(
              scaled(x, plateRadius),
              scaled(y, plateRadius),
              scaled(0.07, plateRadius),
              6,
            ),
          ),
        ),
        depth: scaled(0.5, wall),
      },
      color: "#c3c7cc",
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
      child: { part: "wallLower", align: { y: "min" } },
    },
    {
      parent: { part: "wallLower", align: { y: "max" } },
      child: { part: "wallOutlet", align: { y: "min" } },
    },
    {
      parent: { part: "wallOutlet", align: { y: "max" } },
      child: { part: "wallUpper", align: { y: "min" } },
    },
    {
      parent: { part: "wallUpper", align: { y: "max" } },
      child: { part: "cover", align: { y: "min" } },
    },
    {
      parent: {
        part: null,
        offset: { y: spoutRoot, z: back },
        facing: {
          out: {
            x: 0,
            y: quantity<Dimension>("spoutRise"),
            z: quantity<Dimension>("spoutReach"),
          },
        },
        reach: { y: scaled(-1, inset) },
      },
      child: { part: "spout", align: { y: "min" } },
    },
    {
      parent: { part: "spout", align: { y: "max" } },
      child: { part: "rose", align: { y: "min" } },
    },
    {
      parent: { part: "rose", align: { y: "max" }, turn: { x: -90 } },
      child: { part: "rosePlate", align: { z: "max" } },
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
      fixed: { ...fixed, outletSide: 90 - OUTLET },
      bands: {},
      laws: {
        bodyRadius,
        outletHalf: {
          type: "projection",
          length: "bodyRadius",
          angle: "outletSide",
        },
      },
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
          terms: { spoutRootHeight: 1, spoutRootDiameter: -1, wallThickness: -1 },
          minimum: 0,
          reason: "The spout's inclined root lies above the floor.",
        },
        {
          terms: {
            bodyHeight: 1,
            spoutRootHeight: -1,
            spoutRootDiameter: -1,
            wallThickness: -1,
          },
          minimum: 0,
          reason: "The spout leaves the body below its cover.",
        },
        {
          terms: { spoutRootDiameter: 0.35, outletHalf: -1 },
          minimum: 0,
          reason: "The spout's root covers the outlet in the wall.",
        },
        {
          terms: { bodyDiameter: 0.5, spoutRootDiameter: -1 },
          minimum: 0,
          reason: "The spout is narrow beside the round body.",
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
          terms: { roseDiameter: 1, spoutTipDiameter: -1 },
          minimum: 0,
          reason: "The rose widens from the spout.",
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
          minimum: 0.085,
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
          terms: { topHandleSpan: 1, handleDiameter: -2 },
          minimum: 0.085,
          reason: "A whole hand holds the top handle's bar.",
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
