import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { PACKING_TOOLS_BANDS } from "./PACKING_TOOLS_BANDS";
import { PACKING_TOOLS_OPTIONS } from "./PACKING_TOOLS_OPTIONS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

const FRAME: string = "#b3261e";
const STEEL: string = "#aeb4bb";

/** Straight edges of the tape's half turn round the roller. */
const WRAP: number = 24;

/** The authored relative densities of steel and rubber to the plastic frame. */
const STEEL_DENSITY: number = 7;
const RUBBER_DENSITY: number = 1.2;



/**
 * A hand-held packing-tape gun standing on its pistol handle, front to `+Z`.
 *
 * One plate at the `-X` side carries the tape's hub, the rubber application
 * roller ahead of it and the toothed cutter above the roller. The tape runs down
 * from the front of its roll, under the roller and up to the teeth, where its
 * free end shows its adhesive to `+Z`.
 *
 * @todo Waits for a strip of the engine that lengthens off a roll and thins it.
 *   Then `tape` runs out as the roller turns, `roll` grows thinner and the
 *   cutter parts the strip.
 */
export function createPackingTapeDispenser(
  params: AutoMovieArchetypePackingTools.IPackingTapeDispenserParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, teeth: points = 12, ...fixed } = params;
  const handleLength = { dimension: "handleLength" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const handleDepth = { dimension: "handleDepth" } as const;
  const frame = { dimension: "frameThickness" } as const;
  const rollDiameter = { dimension: "rollDiameter" } as const;
  const rollWidth = { dimension: "rollWidth" } as const;
  const coreDiameter = { dimension: "coreDiameter" } as const;
  const rollerDiameter = { dimension: "rollerDiameter" } as const;
  const rollerDrop = { dimension: "rollerDrop" } as const;
  const leadLength = { dimension: "leadLength" } as const;
  const tape = { dimension: "tapeThickness" } as const;
  const cutterDepth = { dimension: "cutterDepth" } as const;
  const cutterThickness = { dimension: "cutterThickness" } as const;
  const mass = { dimension: "mass" } as const;

  const half = (value: Value): Value => scaled(0.5, value);
  const negative = (value: Value): Value => scaled(-1, value);
  const roll = half(rollDiameter);
  const core = half(coreDiameter);
  const axle = half({ dimension: "axleDiameter" });
  const roller = half(rollerDiameter);
  const pin = half({ dimension: "pinDiameter" });
  const halfRoll = half(rollWidth);
  const halfDepth = half(handleDepth);

  // The plate stands one frame thickness clear of the tape's edge.
  const plateInner = sum(halfRoll, frame);
  const plateOuter = sum(plateInner, frame);
  const saddleTop = sum(handleLength, scaled(2, frame));
  const hubY = sum(sum(saddleTop, frame), roll);
  const rollerY = difference(hubY, rollerDrop);
  const rollerZ = sum(sum(roll, tape), roller);
  const wrap = sum(roller, tape);
  const front = sum(rollerZ, wrap);
  const leadTop = sum(rollerY, leadLength);
  const barBack = difference(front, cutterDepth);
  const barDepth = scaled(0.6, cutterDepth);
  // The roller, not the plate, meets the box first.
  const plateFront = sum(rollerZ, half(roller));

  /** A place on the hub's or the roller's axis, at one x. */
  const shaft = (x: Value, y: Value, z: Value) =>
    ({ part: null, offset: { x, y, z } }) as const;
  const spin = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  /** Lays a round part drawn about its own Y across the tape's width. */
  const across = (
    part: string,
    y: Value,
    z: Value,
  ): Node<IAutoMovieModelConnection> => ({
    parent: { ...shaft(0, y, z), facing: spin },
    child: { part, align: { y: "center" } },
  });
  const ring = (
    name: string,
    outer: Value,
    inner: Value,
    color: string,
    more: Pick<IAutoMovieModelElement, "surface"> &
      Readonly<{ density?: number }>,
  ): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "tube",
      segments: 2 * WRAP,
      stations: [
        { y: 0, outer, inner },
        { y: rollWidth, outer, inner },
      ],
    },
    color,
    ...more,
  });
  const teeth: readonly Corner[] = Array.from(
    { length: 2 * points + 1 },
    (_, i): Corner => ({
      x: scaled(0.5 - i / (2 * points), rollWidth),
      y: i % 2 === 1 ? cutterDepth : scaled(0.8, cutterDepth),
    }),
  );
  /** Turns a profile drawn with X forward and Y up into the frame's side view. */
  const profile = (x: Value) =>
    ({
      part: null,
      offset: { x },
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    }) as const;

  return {
    type: "model",
    location,
    id: id ?? "packingTapeDispenser",
    name: "packing tape dispenser",
    draw: {
      family: "packingTools",
      units: PACKING_TOOLS_UNITS,
      seed,
      fixed,
      bands: PACKING_TOOLS_BANDS.packingTapeDispenser,
      choices: {
        kind: {
          value: "packingTapeDispenser",
          options: {
            ...PACKING_TOOLS_OPTIONS,
            packingTapeDispenser: {
              limits: {
                ...PACKING_TOOLS_OPTIONS.packingTapeDispenser.limits,
                ...statedLimits<Dimension>(fixed, PACKING_TOOLS_UNITS, {
                  axleDiameter: "The hub turns on an axle.",
                  pinDiameter: "The roller turns on a pin.",
                }),
              },
              laws: openLaws<Dimension>(fixed, {
                axleDiameter: scaled(0.16, coreDiameter),
                pinDiameter: scaled(0.25, rollerDiameter),
              }),
            },
          },
        },
      },
      // Every row orders the diameters on one axis or the heights of the tape's
      // own path. That the cutter clears roller and roll is a relation below.
      constraints: [
        {
          terms: { coreDiameter: 1, axleDiameter: -1 },
          minimum: 0,
          reason: "The hub is wound round its axle.",
        },
        {
          terms: { rollerDiameter: 1, pinDiameter: -1 },
          minimum: 0,
          reason: "The rubber stands round its pin.",
        },
        {
          terms: { rollDiameter: 1, coreDiameter: -1 },
          minimum: 0,
          reason: "Tape is wound round the core.",
        },

        {
          terms: { rollerDrop: 1, leadLength: -1 },
          minimum: 0,
          reason: "The tape's free end stays below the hub's axis.",
        },

        {
          terms: { rollDiameter: 0.5, rollerDrop: -1, rollerDiameter: 0.5 },
          minimum: 0,
          reason: "The roller hangs no lower than the frame that holds it.",
        },
        {
          terms: { rollWidth: 1, handleWidth: -1 },
          minimum: 0,
          reason: "The handle stands under the roll.",
        },
      ],
    },
    relations: [
      {
        type: "apart",
        things: ["cutter", "cutterBar"],
        from: ["roller", "roll"],
      },
    ],
    parts: [
      {
        id: "handle",
        shape: {
          type: "loft",
          outer: [
            {
              y: 0,
              radius: { x: half(handleWidth), z: halfDepth },
              segments: 24,
            },
            {
              y: handleLength,
              radius: { x: half(handleWidth), z: halfDepth },
              segments: 24,
            },
          ],
        },
        color: "#26292d",
      },
      {
        id: "saddle",
        shape: {
          type: "extrusion",
          outer: [
            { x: negative(plateOuter), y: handleLength },
            { x: half(handleWidth), y: handleLength },
            { x: half(handleWidth), y: saddleTop },
            { x: negative(plateOuter), y: saddleTop },
          ],
          depth: handleDepth,
        },
        color: FRAME,
      },
      {
        id: "plate",
        shape: {
          type: "extrusion",
          outer: [
            { x: negative(halfDepth), y: saddleTop },
            { x: halfDepth, y: saddleTop },
            { x: rollerZ, y: difference(rollerY, scaled(0.7, roller)) },
            { x: plateFront, y: rollerY },
            { x: plateFront, y: sum(leadTop, frame) },
            { x: scaled(2, axle), y: sum(hubY, scaled(3, axle)) },
            { x: scaled(-2, axle), y: sum(hubY, scaled(3, axle)) },
          ],
          depth: frame,
        },
        color: FRAME,
      },
      {
        id: "axle",
        shape: {
          type: "strut",
          radius: axle,
          from: shaft(negative(plateInner), hubY, 0),
          to: shaft(halfRoll, hubY, 0),
        },
        color: STEEL,
        density: STEEL_DENSITY,
        surface: "steel",
      },
      // Authored, against the frame: wound film, then a hollow hub.
      ring("roll", roll, core, "#c9a25e", { density: 0.8 }),
      ring("hub", core, axle, "#26292d", { density: 0.35 }),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: pin,
          from: shaft(negative(plateInner), rollerY, rollerZ),
          to: shaft(halfRoll, rollerY, rollerZ),
        },
        color: STEEL,
        density: STEEL_DENSITY,
        surface: "steel",
      },
      ring("roller", roller, pin, "#3a3d41", {
        density: RUBBER_DENSITY,
        surface: "rubber",
      }),
      {
        id: "tape",
        shape: {
          type: "extrusion",
          outer: [
            { x: roll, y: hubY },
            {
              center: { x: rollerZ, y: rollerY },
              radii: { x: wrap, y: wrap },
              from: 180,
              to: 360,
              segments: WRAP,
            },
            { x: front, y: leadTop },
            { x: difference(front, tape), y: leadTop },
            {
              center: { x: rollerZ, y: rollerY },
              radii: { x: roller, y: roller },
              from: 360,
              to: 180,
              segments: WRAP,
            },
            { x: sum(roll, tape), y: hubY },
          ],
          depth: rollWidth,
        },
        color: "#d8b877",
      },
      {
        id: "cutterBar",
        shape: {
          type: "extrusion",
          outer: [
            { x: barBack, y: sum(leadTop, cutterThickness) },
            { x: sum(barBack, barDepth), y: sum(leadTop, cutterThickness) },
            { x: sum(barBack, barDepth), y: sum(leadTop, frame) },
            { x: barBack, y: sum(leadTop, frame) },
          ],
          depth: sum(plateOuter, halfRoll),
        },
        color: FRAME,
      },
      {
        id: "cutter",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-0.5, rollWidth), y: 0 },
            { x: scaled(0.5, rollWidth), y: 0 },
            ...teeth,
          ],
          depth: cutterThickness,
        },
        color: STEEL,
        density: STEEL_DENSITY,
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: profile(negative(plateInner)),
        child: { part: "plate", align: { z: "min" } },
      },
      { parent: profile(halfRoll), child: { part: "tape", align: { z: "min" } } },
      {
        parent: profile(halfRoll),
        child: { part: "cutterBar", align: { z: "min" } },
      },
      across("roll", hubY, 0),
      across("hub", hubY, 0),
      across("roller", rollerY, rollerZ),
      {
        parent: {
          part: null,
          offset: { y: sum(leadTop, half(cutterThickness)), z: barBack },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "cutter" },
      },
    ],
    joints: [
      {
        id: "roller",
        kind: "crank",
        at: { ...shaft(0, rollerY, rollerZ), facing: spin },
        carries: ["roller"],
      },
      {
        id: "tapeRoll",
        kind: "crank",
        at: { ...shaft(0, hubY, 0), facing: spin },
        // The tape passes both at one speed and turns them opposite ways.
        follows: {
          type: "ratio",
          id: "roller",
          ratio: {
            operator: "/",
            left: negative(rollerDiameter),
            right: rollDiameter,
          },
        },
        carries: ["roll", "hub"],
      },
    ],
    sites: touching([
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: handleDepth,
        length: handleLength,
      },
      {
        id: "cutterEdge",
        kind: "surface",
        direction: "along",
        symmetry: "none",
        at: {
          part: "cutter",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: rollWidth,
      },
      {
        id: "tapeLead",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "tape",
          align: { x: "max", y: "max", z: "center" },
          offset: { y: difference(half(leadLength), rollerDrop) },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: rollWidth,
        depth: leadLength,
      },
    ]),
    stands: true,
    physics: { mass, material: "plastic", rests: "plastic" },
  };
}
