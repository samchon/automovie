import type {
  IAutoMovieModelAnchor,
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
import { touching } from "../contact-surfaces/touching";
import { WATERING_CAN_UNITS } from "./WATERING_CAN_UNITS";

type Dimension = AutoMovieArchetypeWateringCan.Dimension;
type Affordance = AutoMovieArchetypeWateringCan.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

const BODY: string = "#4d6b4a";
const HANDLE: string = "#2f3b2e";

/** Rows and columns of the rose's holes, shares of its plate's radius. */
const HOLES = [-0.6, -0.2, 0.2, 0.6] as const;

/**
 * Half the arc the body's wall leaves open behind the spout, degrees.
 *
 * @todo Waits for a hole through a round wall in the engine. Then the wall is one
 * ring whose hole is as wide as the spout's bore, and this arc, the height below
 * and the three rings of wall go.
 */
const OUTLET: number = 8;

/**
 * Half the outlet's height, a share of the spout root's radius: between the
 * sines of 30 and 45 degrees, so that of the root's points at every 15 degrees
 * those within 30 of its level meet the wall beside the outlet and the others
 * the wall above or below it.
 */
const OUTLET_HEIGHT: number = 0.52;

/** The angles of the points round the spout, degrees. */
const ROUND: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);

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
  const spoutRise = quantity<Dimension>("spoutRise");
  const spoutReach = quantity<Dimension>("spoutReach");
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
    scaled(OUTLET_HEIGHT, rootRadius),
  );
  const outletTop = sum<Dimension>(spoutRoot, scaled(OUTLET_HEIGHT, rootRadius));
  // The spout's end, `+Y` out along the spout and `+X` to the can's left.
  const mouth: Anchor = {
    part: null,
    offset: { y: sum(spoutRoot, spoutRise), z: sum(bodyRadius, spoutReach) },
    facing: {
      out: { x: 0, y: spoutRise, z: spoutReach },
      along: { x: 1, y: 0, z: 0 },
    },
  };
  // Seen along the spout, the points of its root where they meet the round wall.
  const root = (radius: Bind): Anchor[] =>
    ROUND.map((angle) => {
      const [x, down] = around(angle);
      const part = Math.abs(down) < OUTLET_HEIGHT
        ? "wallOutlet"
        : down > 0
          ? "wallLower"
          : "wallUpper";
      return {
        part,
        cast: {
          from: {
            part: null,
            offset: {
              x: scaled(x, radius),
              y: difference(spoutRoot, scaled(down, radius)),
              z: quantity<Dimension>("bodyDiameter"),
            },
          },
          toward: { x: 0, y: 0, z: -1 },
        },
      };
    });
  const tip = (radius: Bind): Anchor[] =>
    ROUND.map((angle) => {
      const [x, down] = around(angle);
      return { ...mouth, reach: { x: scaled(x, radius), z: scaled(down, radius) } };
    });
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
        type: "loft",
        closed: true,
        outer: [root(rootRadius), tip(tipRadius)],
        inner: [root(difference(rootRadius, wall)), tip(difference(tipRadius, wall))],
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
    { parent: mouth, child: { part: "rose", align: { y: "min" } } },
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
      at: mouth,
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
        gripLength: "The holder's hand has a breadth.",
        gripClearance: "The holder's fingers have a thickness.",
        mass: "The empty can has a positive mass.",
      }),
      constraints: [
        {
          terms: { bodyDiameter: 1, fillDiameter: -1, wallThickness: -2 },
          minimum: 0,
          reason: "The fill opening lies inside the wall.",
        },
        {
          terms: { spoutRootHeight: 1, spoutRootDiameter: -0.5, wallThickness: -1 },
          minimum: 0,
          reason: "The spout's root lies above the floor.",
        },
        {
          terms: {
            bodyHeight: 1,
            spoutRootHeight: -1,
            spoutRootDiameter: -0.5,
            wallThickness: -1,
          },
          minimum: 0,
          reason: "The spout leaves the body below its cover.",
        },
        {
          terms: { spoutRootHeight: 1, spoutRise: 1, spoutTipDiameter: -0.5, bodyHeight: -1 },
          minimum: 0,
          reason: "The spout ends above the cover, so a full can does not run out.",
        },
        {
          terms: { spoutReach: 1, roseDiameter: -0.5 },
          minimum: 0,
          reason: "The rose stands clear of the body.",
        },
        {
          // The outlet's corner lies 0.52 of the root's radius off its middle,
          // where the half chord is 0.85 of that radius.
          terms: { spoutRootDiameter: 0.42, wallThickness: -0.84, outletHalf: -1 },
          minimum: 0,
          reason: "The spout's root covers the outlet in the wall.",
        },
        {
          // Its inner edge, too, passes above and below the outlet at 45 degrees.
          terms: { spoutRootDiameter: 0.13, wallThickness: -1 },
          minimum: 0,
          reason: "The spout's wall is thin beside its root.",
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
            gripLength: -1,
          },
          minimum: 0,
          reason: "A whole hand holds the rear handle's upright bar.",
        },
        {
          terms: { rearHandleReach: 1, handleDiameter: -0.5, gripClearance: -1 },
          minimum: 0,
          reason: "The fingers pass behind the rear handle.",
        },
        {
          terms: { topHandleRise: 1, handleDiameter: -0.5, gripClearance: -1 },
          minimum: 0,
          reason: "The fingers pass under the top handle.",
        },
        {
          terms: { topHandleSpan: 1, handleDiameter: -2, gripLength: -1 },
          minimum: 0,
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
    sites: touching(sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}

/** A point of a unit circle at an angle: to the can's left, and down. */
function around(angle: number): readonly [left: number, down: number] {
  const turn: number = (angle * Math.PI) / 180;
  return [Math.cos(turn), Math.sin(turn)];
}
