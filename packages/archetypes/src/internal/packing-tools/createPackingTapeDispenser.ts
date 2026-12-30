import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { thinnedRoll } from "../rig-ties/thinnedRoll";
import { PACKING_TOOLS_COLORS } from "./PACKING_TOOLS_COLORS";
import { PACKING_TOOLS_OPTIONS } from "./PACKING_TOOLS_OPTIONS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";
import { TAPE_DISPENSER_BUILD } from "./TAPE_DISPENSER_BUILD";

/**
 * A hand-held packing-tape gun standing on its pistol handle, front to `+Z`.
 *
 * One plate at the `-X` side carries the tape's hub, the rubber application
 * roller ahead of it and the toothed cutter above the roller. The tape runs down
 * from the front of its roll, under the roller and up to the teeth, where its
 * free end shows its adhesive to `+Z`.
 *
 * The channel `unwound` is the share of the tape that has been drawn off. The roll
 * gets thinner by it, as the cross section of the tape that is left says, and the
 * strip leaves it farther in. The roll turns by the roller as a full one does. Tape
 * that is drawn off is a thing of its own.
 */
export function createPackingTapeDispenser(
  params: AutoMovieArchetypePackingTools.IPackingTapeDispenserParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  Dimension
> {
  const {
    kind: _kind,
    location,
    id,
    teeth: points = TEETH,
    build: made,
    colors: chosen,
    ...fixed
  } = params;
  const build = { ...TAPE_DISPENSER_BUILD, ...made };
  const colors = {
    ...PACKING_TOOLS_COLORS.packingTapeDispenser,
    ...chosen,
  };
  const { density } = build;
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

  // The plate stands clear of the tape's edge, as the saddle does of the roll.
  const clear = scaled(build.clear, frame);
  const plateInner = sum(halfRoll, clear);
  const plateOuter = sum(plateInner, frame);
  const saddleTop = sum(handleLength, scaled(build.saddle, frame));
  const hubY = sum(sum(saddleTop, clear), roll);
  const rollerY = difference(hubY, rollerDrop);
  const rollerZ = sum(sum(roll, tape), roller);
  const wrap = sum(roller, tape);
  const front = sum(rollerZ, wrap);
  const thinned = thinnedRoll<Dimension>(roll, core);
  const leadTop = sum(rollerY, leadLength);
  const barBack = difference(front, cutterDepth);
  const barDepth = scaled(build.bar, cutterDepth);
  // The roller, not the plate, meets the box first.
  const plateFront = sum(rollerZ, scaled(build.nose, roller));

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
  /** The strip from a roll of this radius under the roller and up to the teeth. */
  const strip = (from: Value): Node<IAutoMovieModelElement>["shape"] => ({
    type: "extrusion",
    outer: [
      { x: from, y: hubY },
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
      { x: sum(from, tape), y: hubY },
    ],
    depth: rollWidth,
  });
  const left = (radius: Value) =>
    ring("roll", radius, core, colors.roll, { density: density.roll });
  const gullet = scaled<Dimension>(difference<Dimension>(1, build.tooth), cutterDepth);
  const knot = (step: number, y: Value) => ({
    x: scaled<Scope>(
      difference<Scope>(0.5, quotient<Scope>(
        sum<Scope>({ dimension: "{tooth}" }, step),
        { dimension: "{tooth.count}" },
      )),
      rollWidth,
    ),
    y,
  });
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
      choices: {
        kind: {
          value: "packingTapeDispenser",
          options: {
            ...PACKING_TOOLS_OPTIONS,
            packingTapeDispenser: {
              limits: {
                ...PACKING_TOOLS_OPTIONS.packingTapeDispenser.limits,
                ...authoredLimits<Dimension>(PACKING_TOOLS_UNITS, {
                  axleDiameter: "The hub turns on an axle.",
                  pinDiameter: "The roller turns on a pin.",
                }),
              },
              // Estimates, which stand until the author states the sizes.
              laws: {
                axleDiameter: scaled(0.16, coreDiameter),
                pinDiameter: scaled(0.25, rollerDiameter),
              },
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
      ],
    },
    relations: [
      {
        type: "apart",
        things: ["cutter", "cutterBar"],
        from: ["roller", "roll"],
      },
    ],
    fits: [{ parts: ["plate", "cutterBar"], depth: frame }],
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
        color: colors.handle,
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
        color: colors.frame,
      },
      {
        id: "plate",
        shape: {
          type: "extrusion",
          outer: [
            { x: negative(halfDepth), y: saddleTop },
            { x: halfDepth, y: saddleTop },
            { x: rollerZ, y: difference(rollerY, scaled(build.gusset, roller)) },
            { x: plateFront, y: rollerY },
            { x: plateFront, y: sum(leadTop, frame) },
            {
              x: scaled(scaled<Dimension>(0.5, build.shoulder.width), axle),
              y: sum(hubY, scaled(build.shoulder.height, axle)),
            },
            {
              x: scaled(scaled<Dimension>(-0.5, build.shoulder.width), axle),
              y: sum(hubY, scaled(build.shoulder.height, axle)),
            },
          ],
          depth: frame,
        },
        color: colors.frame,
      },
      {
        id: "axle",
        shape: {
          type: "strut",
          radius: axle,
          from: shaft(negative(plateInner), hubY, 0),
          to: shaft(halfRoll, hubY, 0),
        },
        color: colors.steel,
        density: density.steel,
        surface: "steel",
      },
      left(roll),
      ring("hub", core, axle, colors.handle, { density: density.hub }),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: pin,
          from: shaft(negative(plateInner), rollerY, rollerZ),
          to: shaft(halfRoll, rollerY, rollerZ),
        },
        color: colors.steel,
        density: density.steel,
        surface: "steel",
      },
      ring("roller", roller, pin, colors.roller, {
        density: density.rubber,
        surface: "rubber",
      }),
      {
        id: "tape",
        shape: strip(roll),
        color: colors.tape,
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
        color: colors.frame,
      },
      {
        id: "cutter",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-0.5, rollWidth), y: 0 },
            { x: scaled(0.5, rollWidth), y: 0 },
            { x: scaled(0.5, rollWidth), y: gullet },
          ],
          depth: cutterThickness,
        },
        color: colors.steel,
        density: density.steel,
        surface: "steel",
      },
    ],
    groups: [{
      index: "tooth",
      count: {
        name: "teeth", value: points, least: 1,
        reason: "The cutter needs a point between two gullets.",
      },
      each: { outlines: { cutter: [knot(0.5, cutterDepth), knot(1, gullet)] } },
      empty: { outlines: { cutter: [{ x: scaled(-0.5, rollWidth), y: gullet }] } },
    }],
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
        kind: "hinge",
        endless: true,
        at: { ...shaft(0, rollerY, rollerZ), facing: spin },
        carries: ["roller"],
      },
      {
        id: "tapeRoll",
        kind: "hinge",
        endless: true,
        at: { ...shaft(0, hubY, 0), facing: spin },
        carries: ["roll", "hub"],
      },
    ],
    formings: [
      {
        id: "winding",
        part: "roll",
        by: { of: "thinned" },
        rows: [{ at: 0 }, { at: thinned.most, shape: left(thinned.left).shape }],
      },
      {
        id: "leaving",
        part: "tape",
        by: { of: "thinned" },
        rows: [{ at: 0 }, { at: thinned.most, shape: strip(thinned.left) }],
      },
    ],
    rig: {
      couplings: [
        // The tape passes both at one speed and turns them opposite ways.
        geared<Dimension>("tapeRoll", "roller", {
          operator: "/",
          left: negative(rollerDiameter),
          right: rollDiameter,
        }),
        {
          type: "formula",
          id: "thinning",
          leader: { of: "unwound" },
          follower: { of: "thinned" },
          value: thinned.value,
        },
      ],
      channels: [
        { id: "unwound", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
        { id: "thinned", unit: "m", range: { least: 0, most: thinned.most }, rest: 0 },
      ],
    },
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: handleDepth,
        length: handleLength,
      },
      {
        id: "cutterEdge",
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
type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Scope = Dimension | IAutoMovieCountedGroup.Index<"tooth">;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** Points of the cutter where the author states no number; estimated. */
const TEETH: number = 12;

/** Straight edges of the tape's half turn round the roller. */
const WRAP: number = 24;
