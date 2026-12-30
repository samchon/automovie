import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { streamOf } from "../vessel-contents/streamOf";
import { WATERING_CAN_BUILD } from "./WATERING_CAN_BUILD";
import { WATERING_CAN_COLORS } from "./WATERING_CAN_COLORS";
import { WATERING_CAN_UNITS } from "./WATERING_CAN_UNITS";
import { roseGrid } from "./roseGrid";

type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = AutoMovieArchetypeWateringCan.Dimension;
type Affordance = AutoMovieArchetypeWateringCan.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

/**
 * Half the arc the body's wall leaves open behind the spout, degrees. The spout's
 * root hides the opening.
 */
const OUTLET: number = 8;

/**
 * Half the outlet's height, a share of the spout root's radius: between the
 * sines of 30 and 45 degrees, so that of the root's points at every 15 degrees
 * those within 30 of its level meet the wall beside the outlet and the others
 * the wall above or below it.
 */
const OUTLET_HEIGHT: number = 0.52;

/** The angles of the points round the spout, degrees from the can's left and down. */
const ROUND = [
  0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165,
  180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345,
] as const;

/** Those of them within 30 degrees of the root's level, beside the outlet. */
const BESIDE: ReadonlySet<number> = new Set([
  0, 15, 30, 150, 165, 180, 195, 210, 330, 345,
]);

/**
 * An open can with a rear and a top handle. Its inclined spout runs from an
 * outlet in the body's wall to a hollow rose with a perforated face.
 */
export function createWateringCanArchetype(
  params: AutoMovieArchetypeWateringCan.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, colors, build, stream, ...fixed } = params;
  const painted = { ...WATERING_CAN_COLORS, ...colors };
  const { rows, reach: spread, hole, face } = {
    ...WATERING_CAN_BUILD,
    ...build,
  };
  /** The rows and columns of the rose's holes, evenly over their spread. */
  const count = {
    name: "rows", value: rows, least: 1, most: MOST_COPIES, reason: "A rose has a row of holes.",
  };
  const share = roseGrid(rows, spread);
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
  const outletTop = sum<Dimension>(
    spoutRoot,
    scaled(OUTLET_HEIGHT, rootRadius),
  );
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
    ROUND.map((angle) => ({
      part: BESIDE.has(angle)
        ? "wallOutlet"
        : angle < 180
          ? "wallLower"
          : "wallUpper",
      cast: {
        from: {
          part: null,
          offset: { y: spoutRoot, z: quantity<Dimension>("bodyDiameter") },
          turn: { z: scaled<never>(-1, angle) },
          reach: { x: radius },
        },
        toward: { x: 0, y: 0, z: -1 },
      },
    }));
  // The rose stands on the spout's end, its `+Y` out along the spout.
  const tip = (radius: Bind): Anchor[] =>
    ROUND.map((angle) => ({
      part: "rose",
      align: { y: "min" },
      turn: { y: scaled<never>(-1, angle) },
      reach: { x: radius },
    }));
  const circle = <D extends string>(
    x: IAutoMovieModelDeclaration.IBind<number, D>,
    y: IAutoMovieModelDeclaration.IBind<number, D>,
    radius: IAutoMovieModelDeclaration.IBind<number, D>,
    segments: number,
  ) => [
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
      ...(opening !== undefined
        ? { arc: { from: sum<never>(90, opening), to: difference<never>(450, opening) } }
        : {}),
      stations: [
        { y: 0, outer: bodyRadius, inner: back },
        { y: difference(to, from), outer: bodyRadius, inner: back },
      ],
    },
    color: painted.body,
    surface: "plastic",
  });
  // One thread of water from each hole of the rose.
  const x = scaled<Scoped>(share("{row}"), plateRadius);
  const y = scaled<Scoped>(share("{column}"), plateRadius);
  const water = stream === undefined ? undefined : streamOf<Scoped>({
    ...stream,
    flow: quotient<never>(stream.flow, scaled<never>(rows, rows)),
    id: "stream-{column.flat}",
    at: {
      part: "rosePlate",
      align: { z: "max" },
      offset: { x, y },
      turn: { x: 90 },
    },
  });
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "floor",
      shape: { type: "cylinder", radius: bodyRadius, height: wall },
      color: painted.body,
      surface: "plastic",
    },
    ring("wallLower", wall, outletBottom),
    ring("wallOutlet", outletBottom, outletTop, OUTLET),
    ring("wallUpper", outletTop, difference<Dimension>(height, wall)),
    {
      id: "cover",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: bodyRadius, inner: fillRadius },
          { y: wall, outer: bodyRadius, inner: fillRadius },
        ],
      },
      color: painted.body,
      surface: "plastic",
    },
    {
      id: "spout",
      shape: {
        type: "loft",
        closed: true,
        outer: [root(rootRadius), tip(tipRadius)],
        inner: [
          root(difference(rootRadius, wall)),
          tip(difference(tipRadius, wall)),
        ],
      },
      color: painted.body,
      surface: "plastic",
    },
    {
      id: "rose",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: tipRadius, inner: difference(tipRadius, wall) },
          { y: roseLength, outer: roseRadius, inner: plateRadius },
        ],
      },
      color: painted.rose,
      surface: "plastic",
    },
    {
      id: "rosePlate",
      shape: {
        type: "extrusion",
        outer: circle<Dimension>(0, 0, plateRadius, 24),
        depth: scaled(face, wall),
      },
      color: painted.plate,
      surface: "plastic",
    },
    {
      id: "rearGrip",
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
      color: painted.handle,
      surface: "plastic",
    },
    {
      id: "topGrip",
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
      color: painted.handle,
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
      id: "rearGrip",
      symmetry: "none",
      at: {
        part: null,
        offset: {
          y: scaled(0.5, sum<Dimension>(top, bottom)),
          z: negativeOuter,
        },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      aperture: handle,
      length: difference<Dimension>(difference(top, bottom), scaled(2, handle)),
    },
    {
      id: "topGrip",
      symmetry: "half",
      at: {
        part: null,
        offset: { y: archTop },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      aperture: handle,
      length: difference<Dimension>(scaled(2, halfSpan), scaled(2, handle)),
    },
    {
      id: "mouth",
      at: mouth,
    },
    {
      id: "roseHead",
      at: { part: "rose", align: { y: "max" } },
      width: scaled(2, roseRadius),
      depth: scaled(2, roseRadius),
    },
    {
      id: "fillMouth",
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
      fixed: { ...fixed, cornerAngle: 45 },
      bands: {},
      laws: {
        outletSide: difference<Dimension>(90, OUTLET),
        bodyRadius,
        outletHalf: projected("bodyRadius", "outletSide"),
        rootBore: difference<Dimension>(rootRadius, wall),
        chordHeight: scaled(OUTLET_HEIGHT, quantity<Dimension>("rootBore")),
        halfChord: {
          type: "offset", distance: "rootBore", perpendicular: "chordHeight", sense: "positive",
        },
        cornerRise: projected("rootBore", "cornerAngle"),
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
        ...(fixed.gripLength === undefined
          ? {}
          : { gripLength: "The holder's hand has a breadth." }),
        ...(fixed.gripClearance === undefined
          ? {}
          : { gripClearance: "The holder's fingers have a thickness." }),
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
          // The outlet's corner lies on the chord at half the outlet's height.
          terms: { halfChord: 1, outletHalf: -1 },
          minimum: 0,
          reason: "The spout's root covers the outlet in the wall.",
        },
        {
          // Its inner edge, too, passes above and below the outlet at 45 degrees.
          terms: { cornerRise: 1, spoutRootDiameter: scaled<never>(-0.5, OUTLET_HEIGHT) },
          minimum: 0,
          reason: "The spout's wall is thin beside its root.",
        },
        {
          terms: { spoutTipDiameter: 0.5, wallThickness: -1 },
          minimum: 0,
          reason: "The spout's tip is hollow.",
        },
        {
          terms: { bodyHeight: 1, rearHandleTop: -1 },
          minimum: 0,
          reason: "The rear handle meets the body wall.",
        },
        {
          terms: { rearHandleTop: 1, rearHandleBottom: -1, handleDiameter: -2 },
          minimum: 0,
          reason: "The rear handle's upright bar runs between its two bends.",
        },
        {
          terms: { rearHandleReach: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The rear handle bends clear of the body.",
        },
        {
          terms: { topHandleRise: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The top handle bends clear of the cover.",
        },
        {
          terms: { topHandleSpan: 1, handleDiameter: -2 },
          minimum: 0,
          reason: "The top handle's bar runs between its two bends.",
        },
        ...(fixed.gripLength === undefined
          ? []
          : [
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
                terms: { topHandleSpan: 1, handleDiameter: -2, gripLength: -1 },
                minimum: 0,
                reason: "A whole hand holds the top handle's bar.",
              },
            ]),
        ...(fixed.gripClearance === undefined
          ? []
          : [
              {
                terms: {
                  rearHandleReach: 1,
                  handleDiameter: -0.5,
                  gripClearance: -1,
                },
                minimum: 0,
                reason: "The fingers pass behind the rear handle.",
              },
              {
                terms: {
                  topHandleRise: 1,
                  handleDiameter: -0.5,
                  gripClearance: -1,
                },
                minimum: 0,
                reason: "The fingers pass under the top handle.",
              },
            ]),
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
    // A wide rose on a short spout leans back over the cover.
    relations: [{ type: "apart", things: ["rose"], from: ["topGrip"] }],
    parts,
    // The rear handle ends inside the wall, on which the spout's root lies.
    fits: [
      { parts: ["wallLower", "wallOutlet", "wallUpper", "rearGrip", "spout"], depth: wall },
      { parts: ["rose", "rosePlate"], depth: wall },
    ],
    connections,
    groups: [{
      index: "row",
      count,
      atFirst: water && { rig: { channels: water.channels } },
      each: {
        groups: [{
          index: "column",
          count,
          each: {
            holes: { rosePlate: [circle<Scoped>(x, y, scaled(hole, plateRadius), 6)] },
            ...(water && {
              parts: water.parts,
              connections: water.connections,
              outputs: water.outputs,
            }),
          },
        }],
      },
    }],
    sites: touching(sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
