import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { roundPart } from "../device-parts/roundPart";
import { geared } from "../rig-ties/geared";
import { SPINNING_ROD_BUILD } from "./SPINNING_ROD_BUILD";
import { SPINNING_ROD_COLORS } from "./SPINNING_ROD_COLORS";
import { SPINNING_ROD_UNITS } from "./SPINNING_ROD_UNITS";

type Dimension = AutoMovieArchetypeSpinningRod.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A spinning rod standing on its butt along `+Y`, with its reel toward `-Z`
 * just above the grip. The blank narrows from the grip to the tip. The reel's
 * arm and knob, on the left (`-X`), turn about the axis across the rod and drive
 * the rotor round the spool, off which the line runs through the guides.
 *
 * A rod whose bend is stated bends from its grip to its tip toward the line, as far as
 * the channel `bow` says, and the line runs on from guide to guide.
 */
export function createSpinningRodArchetype(
  params: AutoMovieArchetypeSpinningRod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpinningRod.Affordance,
  Dimension
> {
  const { location, id, bow, guides = GUIDES, colors: own, ...sizes } = params;
  const colors = { ...SPINNING_ROD_COLORS, ...own };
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
  const guideWire = quantity<Dimension>("guideWire");
  const line: Bind = scaled(0.5, quantity<Dimension>("line"));
  const wire: Bind = scaled(0.5, quantity<Dimension>("rotorWire"));
  const rod: Bind = scaled(0.5, quantity<Dimension>("reelRod"));
  const reel: Bind = sum(grip, quantity("reelRise"));
  const hung: Bind = scaled(-1, crank);
  // The arm stands where the knob begins.
  const side: Bind = scaled(-1, difference(reach, knobLength));
  // The guides stand under the rod, the last one level with its tip.
  const under: Bind = sum(blank, sum(scaled(0.5, guide), guideWire));
  const end: Bind = difference(length, scaled(0.5, guideWire));
  const spacing: Bind = scaled(
    1 / guides,
    difference(length, quantity<Dimension>("reelTop")),
  );
  /** Where the line passes a guide, on the rod and so on the link that carries it. */
  const passing = (k: number): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: "rod",
    offset: {
      y: difference(difference(end, scaled(guides - 1 - k, spacing)), grip),
      z: scaled(-1, under),
    },
  });
  const reaches = Array.from({ length: guides }, (_, k) => k);
  const size = authoredLimit<Dimension>(
    "m",
    "Positive measured specimen dimension.",
  );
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
        guideWire: size,
        line: size,
        reelWidth: size,
        reelHeight: size,
        reelDepth: size,
        reelRise: size,
        reelRod: size,
        rotorWire: size,
      },
      laws: {
        reelTop: sum(reel, sum(scaled(0.5, quantity("reelHeight")), spoolLength)),
        crankRoom: difference(reel, scaled(0.5, knobDiameter)),
      },
    },
    parts: [
      {
        id: "rod",
        shape: {
          type: "loft",
          outer: [
            { y: 0, radius: blank },
            {
              y: difference(length, grip),
              radius: scaled(0.5, quantity<Dimension>("tipDiameter")),
            },
          ],
        },
        color: colors.blank,
      },
      roundPart("butt-grip", scaled(0.5, gripDiameter), grip, colors.grip),
      {
        id: "reel",
        shape: {
          type: "box",
          width: quantity("reelWidth"),
          height: quantity("reelHeight"),
          depth: quantity("reelDepth"),
        },
        color: colors.reel,
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: rod,
          from: { part: "reel", align: { z: "max" } },
          to: { part: null, offset: { y: reel, z: scaled(-1, blank) } },
        },
        color: colors.reel,
      },
      roundPart("spool", spool, spoolLength, colors.spool),
      {
        id: "rotor",
        shape: {
          type: "strut",
          radius: wire,
          from: { part: "spool", align: { y: "min" }, offset: { x: sum(spool, wire) } },
          to: { part: "spool", align: { y: "max" }, offset: { x: sum(spool, wire) } },
        },
        color: colors.fittings,
      },
      {
        id: "axle",
        shape: {
          type: "strut",
          radius: rod,
          from: { part: "reel", align: { x: "min" } },
          to: { part: "reel", offset: { x: side } },
        },
        color: colors.fittings,
      },
      {
        id: "arm",
        shape: {
          type: "strut",
          radius: rod,
          from: { part: "reel", offset: { x: side } },
          to: { part: "reel", offset: { x: side, y: hung } },
        },
        color: colors.fittings,
      },
      {
        id: "knob",
        shape: {
          type: "strut",
          radius: scaled(0.5, knobDiameter),
          from: { part: "reel", offset: { x: side, y: hung } },
          to: { part: "reel", offset: { x: scaled(-1, reach), y: hung } },
        },
        color: colors.knob,
      },
      {
        id: "guide",
        shape: {
          type: "torus",
          radius: scaled(0.5, sum(guide, guideWire)),
          tube: scaled(0.5, guideWire),
          sides: 8,
        },
        color: colors.guides,
      },
      {
        // From the ring in to the blank's axis, wherever the blank has narrowed to.
        id: "foot",
        shape: {
          type: "strut",
          radius: scaled(0.5, guideWire),
          from: { part: null, offset: { z: scaled(-1, blank) } },
          to: { part: null },
        },
        color: colors.guides,
      },
      // Off the spool to the first guide, and from there to the last.
      ...(bow === undefined
        ? [
            {
              id: "line-spool",
              shape: {
                type: "strut",
                radius: line,
                from: { part: "spool", align: { y: "max", z: "max" } },
                to: passing(0),
              },
              color: colors.line,
            } as const,
            {
              id: "line-rod",
              shape: { type: "strut", radius: line, from: passing(0), to: passing(guides - 1) },
              color: colors.line,
            } as const,
          ]
        : []),
    ],
    ...(bow === undefined
      ? {}
      : {
          lines: reaches.map((k) => ({
            id: k === 0 ? "line-spool" : `line-rod-${k}`,
            from: k === 0
              ? { part: "spool", align: { y: "max", z: "max" } } as const
              : passing(k - 1),
            to: passing(k),
            radius: line,
            color: colors.line,
          })),
          bends: [
            {
              id: "bowBend",
              part: "rod",
              about: { x: 1, y: 0, z: 0 },
              sag: bow,
              longest: scaled(1 / LINKS, difference(length, grip)),
              halvings: Math.log2(LINKS),
              held: "first" as const,
              by: { coordinate: { of: "bow" }, full: bow },
              carries: reaches.flatMap((k) => [`guide-${k}`, `foot-${k}`]),
            },
          ],
        }),
    rig: {
      couplings: [
        geared<Dimension>("rotor", "crank", {
          operator: "/",
          left: quantity<Dimension>("retrieve"),
          right: scaled(2 * Math.PI, spool),
        }),
      ],
      ...(bow === undefined
        ? {}
        : { channels: [{ id: "bow", unit: "m" as const, range: { least: 0, most: bow }, rest: 0 }] }),
    },
    repeats: [
      {
        parts: ["guide", "foot"],
        at: { part: null, offset: { y: end } },
        course: { type: "line", along: "y", align: "max" },
        count: guides,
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
    fits: [
      { parts: ["axle", "arm"], depth: rod },
      { parts: ["arm", "knob"], depth: rod },
      { parts: ["rod", "foot"], depth: blank },
      ...(bow === undefined
        ? [{ parts: ["line-spool", "line-rod"], depth: line }]
        : []),
    ],
    joints: [
      {
        id: "crank",
        kind: "hinge",
        label: "crank",
        endless: true,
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
        kind: "hinge",
        endless: true,
        at: { part: "spool" },
        carries: ["rotor"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "butt-grip",
          align: { y: "min" },
          offset: { y: scaled(0.5, grip) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: gripDiameter,
        length: grip,
      },
      {
        id: "tip",
        at: { part: "rod", align: { y: "max" } },
      },
      {
        id: "crankGrip",
        symmetry: "round",
        at: {
          part: "knob",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        aperture: knobDiameter,
        length: knobLength,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "plastic" },
  };
}

/** Authored links of a bent rod, two to four between two guides. */
const LINKS: number = 16;

/** Rings the line runs through where the author states none, the last at the tip. */
const GUIDES: number = 6;
