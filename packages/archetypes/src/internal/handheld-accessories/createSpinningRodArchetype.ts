import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { roundPart } from "../device-parts/roundPart";
import { SPINNING_ROD_BUILD } from "./SPINNING_ROD_BUILD";
import { SPINNING_ROD_UNITS } from "./SPINNING_ROD_UNITS";

type Dimension = AutoMovieArchetypeSpinningRod.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Authored gear case of the reel, metres, and its middle above the grip. */
const CASE = { width: 0.02, height: 0.05, depth: 0.03, rise: 0.05 } as const;

/** Authored radii of the reel's rods and of the rotor's wire, metres. */
const ROD: number = 0.004;
const WIRE: number = 0.002;

/** Rings the line runs through, the last at the tip. */
const GUIDES: number = 6;

/** Share of a guide ring's inner diameter that its wire is thick. */
const GUIDE_WIRE: number = 0.1;

/**
 * A spinning rod standing on its butt along `+Y`, with its reel toward `-Z`
 * just above the grip. The blank narrows from the grip to the tip. The reel's
 * arm and knob, on the left (`-X`), turn about the axis across the rod and drive
 * the rotor round the spool, off which the line runs through the guides.
 */
export function createSpinningRodArchetype(
  params: AutoMovieArchetypeSpinningRod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpinningRod.Affordance,
  Dimension
> {
  const { location, id, ...sizes } = params;
  const bounded: boolean = sizes.maximumLength !== undefined;
  const length = quantity<Dimension>("length");
  const crank = quantity<Dimension>("crank");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const grip = quantity<Dimension>("gripLength");
  const blank: Bind = scaled(0.5, quantity<Dimension>("blankDiameter"));
  const spool: Bind = scaled(0.5, quantity<Dimension>("spool"));
  const spoolLength = quantity<Dimension>("spoolLength");
  const knobDiameter = quantity<Dimension>("knobDiameter");
  const knobLength = quantity<Dimension>("knobLength");
  const reach = quantity<Dimension>("handleReach");
  const guide = quantity<Dimension>("guide");
  const line: Bind = scaled(0.5, quantity<Dimension>("line"));
  const reel: Bind = sum(grip, CASE.rise);
  const hung: Bind = scaled(-1, crank);
  // The arm stands where the knob begins.
  const side: Bind = scaled(-1, difference(reach, knobLength));
  // The guides stand under the rod, the last one level with its tip.
  const under: Bind = sum(blank, scaled(0.5 + GUIDE_WIRE, guide));
  const end: Bind = difference(length, scaled(0.5 * GUIDE_WIRE, guide));
  const spacing: Bind = scaled(1 / GUIDES, difference(length, quantity<Dimension>("reelTop")));
  const size = authoredLimit<Dimension>("m", "Positive measured specimen dimension.");
  return {
    type: "model",
    id: id ?? "spinningRod",
    location,
    name: "spinning rod",
    draw: {
      family: "spinningRod",
      units: SPINNING_ROD_UNITS,
      seed,
      fixed: { ...SPINNING_ROD_BUILD, ...sizes },
      limits: {
        length: {
          ...size,
          minimum: "reelTop",
          maximum: bounded ? "maximumLength" : null,
          source: "The rod must reach above the reel and fit the specified installation.",
        },
        ...(bounded ? { maximumLength: size } : {}),
        mass: authoredLimit("kg", "Weigh the complete specimen."),
        retrieve: size,
        crank: {
          ...size,
          maximum: "crankRoom",
          open: "both",
          source: "The knob must clear the butt plane.",
        },
        gripDiameter: { ...size, minimum: "blankDiameter", source: "The grip surrounds the blank." },
        gripLength: size,
        blankDiameter: size,
        tipDiameter: {
          ...size,
          maximum: "blankDiameter",
          source: "The blank narrows toward its tip.",
        },
        reelDrop: size,
        spool: size,
        spoolLength: size,
        handleReach: {
          ...size,
          minimum: "knobLength",
          source: "The arm stands beside the reel and the knob beyond it.",
        },
        knobDiameter: size,
        knobLength: size,
        guide: { ...size, minimum: "line", source: "The line runs through its guides." },
        line: size,
      },
      laws: {
        reelTop: sum(reel, sum(0.5 * CASE.height, spoolLength)),
        crankRoom: difference(reel, scaled(0.5, knobDiameter)),
      },
    },
    parts: [
      {
        // @todo Waits for the engine to bend a slender part under a load. Then
        //   the blank bends as the line pulls at its tip.
        id: "rod",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: 0, outer: blank },
            {
              y: difference(length, grip),
              outer: scaled(0.5, quantity<Dimension>("tipDiameter")),
            },
          ],
        },
        color: "#2c2f33",
      },
      roundPart("butt-grip", scaled(0.5, gripDiameter), grip, "#b08a5a"),
      {
        id: "reel",
        shape: { type: "box", width: CASE.width, height: CASE.height, depth: CASE.depth },
        color: "#7d8288",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: ROD,
          from: { part: "reel", align: { z: "max" } },
          to: { part: null, offset: { y: reel, z: scaled(-1, blank) } },
        },
        color: "#7d8288",
      },
      roundPart("spool", spool, spoolLength, "#d9dde0"),
      {
        id: "rotor",
        shape: {
          type: "strut",
          radius: WIRE,
          from: { part: "spool", align: { y: "min" }, offset: { x: sum(spool, WIRE) } },
          to: { part: "spool", align: { y: "max" }, offset: { x: sum(spool, WIRE) } },
        },
        color: "#4a4e53",
      },
      {
        id: "axle",
        shape: {
          type: "strut",
          radius: ROD,
          from: { part: "reel", align: { x: "min" } },
          to: { part: "reel", offset: { x: side } },
        },
        color: "#4a4e53",
      },
      {
        id: "arm",
        shape: {
          type: "strut",
          radius: ROD,
          from: { part: "reel", offset: { x: side } },
          to: { part: "reel", offset: { x: side, y: hung } },
        },
        color: "#4a4e53",
      },
      {
        id: "knob",
        shape: {
          type: "strut",
          radius: scaled(0.5, knobDiameter),
          from: { part: "reel", offset: { x: side, y: hung } },
          to: { part: "reel", offset: { x: scaled(-1, reach), y: hung } },
        },
        color: "#1d1f22",
      },
      {
        id: "guide",
        shape: {
          type: "torus",
          radius: scaled(0.5 * (1 + GUIDE_WIRE), guide),
          tube: scaled(0.5 * GUIDE_WIRE, guide),
          sides: 8,
          segments: 16,
        },
        color: "#aeb4b9",
      },
      {
        // From the ring in to the blank's axis, wherever the blank has narrowed to.
        id: "foot",
        shape: {
          type: "strut",
          radius: scaled(0.5 * GUIDE_WIRE, guide),
          from: { part: null, offset: { z: scaled(-1, blank) } },
          to: { part: null },
        },
        color: "#aeb4b9",
      },
      {
        // Off the spool to the first guide, and from there to the last.
        id: "line-spool",
        shape: {
          type: "strut",
          radius: line,
          from: { part: "spool", align: { y: "max", z: "max" } },
          to: {
            part: null,
            offset: { y: difference(end, scaled(GUIDES - 1, spacing)), z: scaled(-1, under) },
          },
        },
        color: "#cfe3ea",
      },
      {
        id: "line-rod",
        shape: {
          type: "strut",
          radius: line,
          from: {
            part: null,
            offset: { y: difference(end, scaled(GUIDES - 1, spacing)), z: scaled(-1, under) },
          },
          to: { part: null, offset: { y: end, z: scaled(-1, under) } },
        },
        color: "#cfe3ea",
      },
    ],
    repeats: [
      {
        parts: ["guide", "foot"],
        at: { part: null, offset: { y: end } },
        course: { type: "line", along: "y", align: "max" },
        count: GUIDES,
        spacing,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: grip } },
        child: { part: "rod", align: { y: "min" } },
      },
      { parent: { part: null }, child: { part: "butt-grip", align: { y: "min" } } },
      {
        parent: {
          part: null,
          offset: { y: reel, z: scaled(-1, quantity<Dimension>("reelDrop")) },
        },
        child: { part: "reel" },
      },
      {
        parent: { part: "reel", align: { y: "max" } },
        child: { part: "spool", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { z: scaled(-1, under) } },
        child: { part: "guide" },
      },
    ],
    joints: [
      {
        id: "crank",
        kind: "crank",
        at: {
          part: "reel",
          offset: { x: side },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        radius: crank,
        carries: ["arm", "knob"],
      },
      {
        // One turn of the handle lays `retrieve` of line round the spool. The
        // rotor turns on as long as the handle does, so it has no travel either.
        id: "rotor",
        kind: "crank",
        at: { part: "spool" },
        carries: ["rotor"],
        rides: null,
        follows: {
          type: "ratio",
          id: "crank",
          ratio: {
            operator: "/",
            left: quantity<Dimension>("retrieve"),
            right: scaled(2 * Math.PI, spool),
          },
        },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "butt-grip",
          align: { y: "min" },
          offset: { y: scaled(0.5, grip) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: gripDiameter,
        length: grip,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: "rod", align: { y: "max" } },
      },
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "knob",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "precision",
        aperture: knobDiameter,
        length: knobLength,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "plastic" },
  };
}
