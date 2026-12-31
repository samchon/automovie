import { AutoMovieGeometryMath } from "@automovie/geometry";
import { archetypeRange } from "../../internal/test/archetypes/archetypeRange";
import { SANITARY_BANDS } from "../../internal/plumbing-fixtures/SANITARY_BANDS";
import { BEER_TAP_BANDS } from "../../internal/plumbing-fixtures/BEER_TAP_BANDS";
import { VALVE_MODELS } from "../../internal/plumbing-fixtures/VALVE_MODELS";
import { PLUMBING_INPUTS } from "./internal/PLUMBING_INPUTS";
import { SANITARY_INPUTS } from "./internal/SANITARY_INPUTS";
import { AutoMovieArchetypeBathtub } from "../../templates/architecture/AutoMovieArchetypeBathtub";
import * as OriginalBathtub from "../../models/architecture/interior/AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap } from "../../templates/architecture/AutoMovieArchetypeBeerTap";
import * as OriginalBeerTap from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeKitchenSink } from "../../templates/architecture/AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeShower } from "../../templates/architecture/AutoMovieArchetypeShower";
import * as OriginalShower from "../../models/architecture/interior/AutoMovieArchetypeShower";
import { AutoMovieArchetypeTap } from "../../templates/architecture/AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet } from "../../templates/architecture/AutoMovieArchetypeToilet";
import * as OriginalToilet from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import { AutoMovieArchetypeWashbasin } from "../../templates/architecture/AutoMovieArchetypeWashbasin";
import { AutoMovieArchetypeValve } from "../../templates/architecture/AutoMovieArchetypeValve";
import * as OriginalValve from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import { faultyCases } from "./internal/faultyCases";
import { asPartCase } from "./internal/asPartCase";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MM: number = AutoMovieArchetypeUnits.MILLIMETRE;
/** The mixer of a sink with some of its measures changed. */
function tap(
  change: Partial<Record<AutoMovieArchetypeTap.Dimension, number>> & {
    source?: "published" | "specimen";
  },
) {
  return AutoMovieArchetypeTap.part({
    ...PLUMBING_INPUTS.tap,
    height: 0.15,
    reach: 0.108,
    outlet: 0.07,
    ...change,
  });
}

/** The published tower with some of its measures changed. */
function beerTap(
  change: Partial<
    Record<
      Exclude<
        AutoMovieArchetypeBeerTap.Dimension,
        AutoMovieArchetypeBeerTap.Published
      >,
      number
    >
  >,
) {
  return asPartCase("case", AutoMovieArchetypeBeerTap.part(
    { ...PLUMBING_INPUTS.beerTap, ...change }), { seed: 2 });
}

/** The basin with some of its measures changed. */
function washbasin(
  change: Partial<Record<AutoMovieArchetypeWashbasin.Dimension, number>> & {
    source?: "published" | "specimen";
  },
) {
  return asPartCase("case", AutoMovieArchetypeWashbasin.part(
    { ...SANITARY_INPUTS.washbasin, ...change }), { seed: 6 });
}

/** The kitchen sink with some of its measures changed. */
function kitchenSink(
  change: Partial<Record<AutoMovieArchetypeKitchenSink.Dimension, number>>,
) {
  return asPartCase("case", AutoMovieArchetypeKitchenSink.part(
    { ...SANITARY_INPUTS.kitchenSink, ...change }), { seed: 6 });
}

/** The toilet with some of its measures changed. */
function toilet(
  change: Partial<Record<AutoMovieArchetypeToilet.Dimension, number>>,
) {
  return asPartCase("case", AutoMovieArchetypeToilet.part(
    { ...SANITARY_INPUTS.toilet, ...change }), { seed: 6 });
}

/** The shower with some of its measures changed. */
function shower(
  change: Partial<Record<AutoMovieArchetypeShower.Dimension, number>>,
) {
  return asPartCase("case", AutoMovieArchetypeShower.part(
    { ...SANITARY_INPUTS.shower, ...change }), { seed: 6 });
}

/** The valve with some of its measures changed. */
function valve(
  change: Partial<Record<AutoMovieArchetypeValve.Dimension, number>>,
) {
  return AutoMovieArchetypeValve.part({
    ...PLUMBING_INPUTS.valve,
    model: "4in",
    ...change,
  });
}

/** The facts that make each plumbing fixture right beyond what every model keeps. */
export const plumbingCases: Readonly<Record<string, IArchetypeCase>> = {
  ...faultyCases(tap, {
    "plumbing-tap-spout-over-its-lever": [
      { source: "specimen", height: 0.1, outlet: 0.09 },
      "spout enters",
    ],
    "plumbing-tap-spout-short-of-the-sink": [
      { source: "specimen", reach: 0.03 },
      "The outlet clears the body.",
    ],
    "plumbing-tap-spout-thicker-than-its-body": [
      { spoutDiameter: 0.05 },
      "The spout is no thicker than the body.",
    ],
  }),
  ...faultyCases(beerTap, {
    "plumbing-beer-tap-narrow-head": [
      { headWidth: 0.15 },
      "Both faucets leave the head's front.",
    ],
    "plumbing-beer-tap-thick-base": [
      { plate: 0.17 },
      "head enters",
    ],
    "plumbing-beer-tap-fat-faucet": [
      { bodyWidth: 0.05 },
      "The spout leaves the faucet before its end.",
    ],
  }),
  ...faultyCases(washbasin, {
    "plumbing-washbasin-wide-mixer": [
      { tapDiameter: 0.11 },
      "The mixer stands on the deck behind the bowl.",
    ],
    "plumbing-washbasin-on-the-floor": [
      { rim: 0.25 },
      "below what carries the model",
    ],
    "plumbing-washbasin-short-spout": [
      {
        source: "specimen", width: 0.54, depth: 0.46, bowlWidth: 0.406,
        bowlDepth: 0.254, basinDepth: 0.257, tapHeight: 0.15, tapOutlet: 0.07,
        tapReach: 0.05,
      },
      "The water falls into the bowl, not on the deck.",
    ],
    "plumbing-washbasin-long-spout": [
      {
        source: "specimen", width: 0.54, depth: 0.46, bowlWidth: 0.406,
        bowlDepth: 0.254, basinDepth: 0.257, tapHeight: 0.15, tapOutlet: 0.07,
        tapReach: 0.31,
      },
      "The water falls into the bowl, not before it.",
    ],
  }),
  ...faultyCases(kitchenSink, {
    "plumbing-kitchen-sink-bowl-wider-than-its-cabinet": [
      { bowlWidth: 0.67 },
      "basin enters",
    ],
    "plumbing-kitchen-sink-thick-mixer": [
      { tapDiameter: 0.12 },
      "The mixer stands on the worktop behind the bowl.",
    ],
  }),
  "plumbing-kitchen-sink": {
    create: () => kitchenSink({}),
    promises: [
      {
        name: "its worktop lies as high as a counter's",
        read: { type: "distance", from: { at: {} }, to: { site: "edge" }, along: "y" },
        equals: archetypeRange(SANITARY_BANDS.kitchenSink.rim!).minimum,
        within: 1e-9,
      },
      {
        name: "its cabinet stands on the floor",
        read: { type: "distance", from: { at: {} }, to: { parts: ["cabinet"], align: { y: "min" } }, along: "y" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the bowl is as deep as the sheet says",
        read: { type: "distance", from: { parts: ["floor"], align: { y: "max" } }, to: { site: "bowl" }, along: "y" },
        equals: archetypeRange(SANITARY_BANDS.kitchenSink.basinDepth!).minimum,
        within: 1e-9,
      },
      {
        name: "the water leaves over the bowl, ahead of its back edge",
        read: { type: "distance", from: { parts: ["basin"], align: { z: "min" } }, to: { site: "mouth" }, along: "z" },
        least: 0.0015,
      },
    ],
  },
  "plumbing-kitchen-sink-lever-up": {
    create: () => kitchenSink({}),
    state: { lift: 39 },
    promises: [
      {
        name: "the lifted lever stays on the mixer's back edge",
        read: {
          type: "distance",
          from: { parts: ["tap-body"], align: { y: "max" } },
          to: { parts: ["tap-lever"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  ...faultyCases(toilet, {
    "plumbing-toilet-opening-past-its-ring": [
      { openingWidth: 0.38 },
      "The opening lies inside the seat ring.",
    ],
    "plumbing-toilet-floor-wider-than-its-bowl": [
      { floorDepth: 0.6 },
      "The bowl's hollow lies inside its wall.",
    ],
    "plumbing-toilet-bowl-through-the-floor": [
      { wellDepth: 0.47 },
      "The bowl's floor lies above the room's.",
    ],
    "plumbing-toilet-lid-in-its-tank": [
      { lid: 0.1 },
      "lid enters",
    ],
  }),
  ...faultyCases(shower, {
    "plumbing-shower-threshold-over-the-rule": [
      { threshold: 0.02 },
      "608.7",
    ],
    "plumbing-shower-seat-far-from-the-entry": [
      { seatGap: 0.1 },
      "610.3",
    ],
    "plumbing-shower-valve-above-its-wall": [
      { wallHeight: 0.98 },
      "valve reaches",
    ],
    "plumbing-shower-head-in-its-wall": [
      { sprayReach: 0.05 },
      "head enters",
    ],
    "plumbing-shower-arm-over-its-wall": [
      { sprayHeight: 1.96 },
      "arm reaches",
    ],
    "plumbing-shower-seat-in-its-floor": [
      { seatThickness: 0.6 },
      "seat enters",
    ],
    "plumbing-shower-drain-wider-than-its-floor": [
      { drainRadius: 0.5 },
      "drain reaches",
    ],
    "plumbing-shower-seat-against-the-valve": [
      { valveProjection: 0.6 },
      "The stall has room between its seat and its valve.",
    ],
  }),
  ...faultyCases(valve, {
    "plumbing-valve-wheel-in-the-bonnet": [
      { bonnetHeight: 0.56 },
      "into bonnet",
    ],
    "plumbing-valve-rim-on-its-stem": [
      { rimDiameter: 0.12 },
      "The rim surrounds the stem.",
    ],
    "plumbing-valve-pipe-shorter-than-its-gate": [
      { pipeLength: 0.02 },
      "The pipe stands on both sides of the gate.",
    ],
    "plumbing-valve-body-inside-its-pipe": [
      { bodyDiameter: 0.11 },
      "The body closes round the pipe.",
    ],
    "plumbing-valve-gate-above-its-bonnet": [
      { bonnetHeight: 0.08 },
      "gate enters",
    ],
    "plumbing-valve-gate-wider-than-its-bonnet": [
      { bonnetDiameter: 0.11 },
      "The gate rises into the bonnet.",
    ],
  }),
  "plumbing-valve-specimen": {
    create: () =>
      OriginalValve.AutoMovieArchetypeValve.create({
        ...PLUMBING_INPUTS.valve,
        source: "specimen",
        bore: 0.08,
        height: 0.5,
        wheel: 0.2,
      }),
    promises: [
      {
        name: "a measured valve's wheel levels at its author's height",
        read: { type: "distance", from: { parts: ["pipe"] }, to: { site: "wheel" }, along: "y" },
        equals: 0.5,
        within: 1e-9,
      },
      {
        name: "the valve's body lies on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "the closed gate is as wide as the author's bore",
        read: { type: "extent", parts: ["gate"], along: "z" },
        equals: 0.08,
        within: 1e-3,
      },
    ],
  },
  "plumbing-valve-open": {
    create: () => valve({}),
    // Twelve and a half turns of an 8 mm lead raise the gate by its 100 mm bore.
    state: { wheel: 4500 },
    promises: [
      {
        name: "the opened gate leaves the bore free",
        read: {
          type: "distance",
          from: { parts: ["pipe"] },
          to: { parts: ["gate"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.05,
        within: 1e-6,
      },
    ],
  },
  "plumbing-valve-spokes": {
    create: () =>
      AutoMovieArchetypeValve.part({
        ...PLUMBING_INPUTS.valve,
        model: "4in",
        spokes: 6,
      }),
    promises: [
      {
        name: "the sixth spoke is drawn with the authored spoke diameter",
        read: { type: "extent", parts: ["spoke-5"], along: "y" },
        equals: PLUMBING_INPUTS.valve.spokeDiameter,
        within: 1e-6,
      },
    ],
  },
  "plumbing-beer-tap-pulled": {
    create: () => beerTap({}),
    state: { leftPull: 40 },
    promises: [
      {
        name: "a pulled lever comes toward the bartender before the other",
        read: {
          type: "distance",
          from: { site: "rightTap" },
          to: { site: "leftTap" },
          along: "z",
        },
        // The stud's top turns 40 degrees about the faucet's body.
        equals: (97.64 - 42.15) * MM * AutoMovieGeometryMath.sin((40 * Math.PI) / 180),
        within: 1e-6,
      },
    ],
  },
  "plumbing-beer-tap-specimen": {
    create: () =>
      OriginalBeerTap.AutoMovieArchetypeBeerTap.create({
        source: "specimen",
        height: 0.4, columnDiameter: 0.09, baseDiameter: 0.18, headDiameter: 0.12,
        spacing: 0.2, faucetLength: 0.08, faucetOut: 0.055, faucetDrop: 0.05,
        studRise: 0.12, plate: 0.015, bodyWidth: 0.03, studWidth: 0.012,
        headWidth: 0.4, pull: 30, mass: 7,
      }),
    promises: [
      {
        name: "a measured tower's faucets stand as far apart as its author says",
        read: {
          type: "distance",
          from: { site: "rightMouth" },
          to: { site: "leftMouth" },
          along: "x",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "a measured tower stands as high as its author says",
        read: { type: "extent", along: "y", parts: ["base", "column", "head"] },
        equals: 0.4,
        within: 1e-3,
      },
    ],
  },
  "plumbing-bathtub-specimen": {
    create: () =>
      OriginalBathtub.AutoMovieArchetypeBathtub.create({
        source: "specimen",
        length: 1.7, width: 0.75, rim: 0.56, wellLength: 1.3, wellWidth: 0.55,
        waterDepth: 0.35, wellDepth: 0.42, mass: 45,
      }),
    promises: [
      {
        name: "a measured bath's well lies as deep as its author says",
        read: {
          type: "distance",
          from: { site: "bottom" },
          to: { site: "edge" },
          along: "y",
        },
        equals: 0.42,
        within: 1e-9,
      },
      {
        name: "a measured bath is as long as its author says",
        read: { type: "extent", along: "x" },
        equals: 1.7,
        within: 1e-9,
      },
    ],
  },
  "plumbing-bathtub-well-as-long-as-the-bath": {
    create: () =>
      OriginalBathtub.AutoMovieArchetypeBathtub.create({
        source: "specimen",
        length: 1.7, width: 0.75, rim: 0.56, wellLength: 1.8, wellWidth: 0.55,
        waterDepth: 0.35, wellDepth: 0.42, mass: 45,
      }),
    faults: "The well lies inside the bath.",
  },
  "plumbing-toilet-specimen": {
    create: () =>
      OriginalToilet.AutoMovieArchetypeToilet.create({
        source: "specimen",
        length: 0.68, seat: 0.4, seatDepth: 0.4, wallGap: 0.01, tankWidth: 0.38,
        tankDepth: 0.17, tankTop: 0.78, width: 0.35, mass: 30, ring: 0.02,
        lid: 0.015, openingWidth: 0.21, openingDepth: 0.27, wellDepth: 0.18,
        floorWidth: 0.1, floorDepth: 0.13, footWidth: 0.22, footDepth: 0.3,
      }),
    promises: [
      {
        name: "a measured toilet reaches as far out as its author says",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["ring"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.68,
        within: 1e-3,
      },
      {
        name: "a measured toilet's tank stands its author's gap off the wall",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["tank"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.01,
        within: 1e-9,
      },
    ],
  },
  "plumbing-washbasin-specimen": {
    create: () =>
      washbasin({
        source: "specimen", width: 0.6, depth: 0.5, bowlWidth: 0.48,
        bowlDepth: 0.3, basinDepth: 0.16, tapHeight: 0.2, tapOutlet: 0.12,
        tapReach: 0.13, rim: 0.8, leverTurn: 45, leverLift: 25,
      }),
    promises: [
      {
        name: "a measured basin's rim lies as high as its author says",
        read: { type: "distance", from: { at: {} }, to: { site: "edge" }, along: "y" },
        equals: 0.8,
        within: 1e-9,
      },
      {
        name: "a measured mixer's lever lifts as far as its author says",
        read: { type: "size", site: "lift", of: "travel" },
        equals: 25,
      },
    ],
  },
  "plumbing-shower-specimen": {
    create: () =>
      OriginalShower.AutoMovieArchetypeShower.create({
        ...SANITARY_INPUTS.shower,
        source: "specimen",
        interior: 1.2, control: 1.05, seat: 0.46, seatDepth: 0.4, threshold: 0.03,
        seatGap: 0.3, wallHeight: 2.2, sprayHeight: 2.05, sprayReach: 0.35,
        valveTurn: 120,
      }),
    promises: [
      {
        name: "a measured shower's head hangs its author's reach from the wall",
        read: {
          type: "distance",
          from: { parts: ["wall-right"], align: { x: "max" } },
          to: { site: "spray" },
          along: "x",
        },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "a measured shower's water falls from its author's height",
        read: { type: "distance", from: { site: "top" }, to: { site: "spray" }, along: "y" },
        equals: 2.05,
        within: 1e-9,
      },
      {
        name: "a measured shower's valve turns as far as its author says",
        read: { type: "size", site: "control", of: "travel" },
        equals: 120,
      },
    ],
  },
  "plumbing-tap-lever-up": {
    create: () => tap({}),
    state: { lift: 25 },
    promises: [
      {
        name: "the lifted lever stays on the body's back edge",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["lever"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "plumbing-valve-specimen-of-a-model": {
    create: () =>
      OriginalValve.AutoMovieArchetypeValve.create({
        ...PLUMBING_INPUTS.valve,
        source: "specimen",
        model: "4in",
        bore: 0.08,
        height: 0.5,
        wheel: 0.2,
      }),
    faults: "Unknown option on model",
  },
  "plumbing-tap-specimen": {
    create: () =>
      tap({ source: "specimen", height: 0.3, outlet: 0.24, reach: 0.2 }),
    promises: [
      {
        name: "a measured kitchen mixer stands as high as its author says",
        read: { type: "extent", parts: ["body"], along: "y" },
        equals: 0.3,
        within: 1e-9,
      },
    ],
  },
  "plumbing-washbasin-lever-up": {
    create: () => washbasin({}),
    state: { lift: 39 },
    promises: [
      {
        name: "the lifted lever stands clear over the mixer, touching it at its back edge",
        read: {
          type: "distance",
          from: { parts: ["tap-body"], align: { y: "max" } },
          to: { parts: ["tap-lever"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "plumbing-toilet-bowl": {
    create: () => toilet({}),
    promises: [
      {
        name: "the bowl is hollow down to the author's depth",
        read: { type: "extent", parts: ["bowl"], along: "y" },
        equals: SANITARY_INPUTS.toilet.wellDepth,
        within: 1e-9,
      },
      {
        name: "the foot carries the bowl from the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["foot"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the open lid stands before the tank",
        read: { type: "gap", from: ["lid"], to: ["tank"] },
        least: 0.01,
      },
    ],
  },
  "plumbing-beer-tap": {
    create: () => asPartCase("case", AutoMovieArchetypeBeerTap.part({ ...PLUMBING_INPUTS.beerTap }), { seed: 2 }),
    promises: [
      {
        name: "the tower stands 12 15/16 in tall (Perlick EA2110)",
        read: { type: "extent", along: "y" },
        equals: (12 + 15 / 16) * INCH,
        within: 1e-3,
      },
      {
        name: "the base is 6 in across (Perlick EA2110)",
        read: { type: "extent", parts: ["base"], along: "x" },
        equals: 6 * INCH,
        within: 1e-3,
      },
      {
        name: "the column is 4 5/8 in across (Perlick EA2110)",
        read: { type: "extent", parts: ["column"], along: "z" },
        equals: (4 + 5 / 8) * INCH,
        within: 1e-3,
      },
      {
        name: "the head is 6 7/16 in deep (Perlick EA2110)",
        read: { type: "extent", parts: ["head"], along: "z" },
        equals: (6 + 7 / 16) * INCH,
        within: 1e-3,
      },
      {
        name: "the faucets stand 5 1/2 in apart (Perlick EA2110)",
        read: {
          type: "distance",
          from: { site: "rightMouth" },
          to: { site: "leftMouth" },
          along: "x",
        },
        equals: BEER_TAP_BANDS.spacing.value,
        within: 1e-3,
      },
      {
        name: "the lever stud tops 97.64 mm over the spout's tip (Micro Matic 4933)",
        read: {
          type: "distance",
          from: { site: "leftMouth" },
          to: { site: "leftTap" },
          along: "y",
        },
        equals: 97.64 * MM,
        within: 1e-3,
      },
    ],
  },
  "plumbing-tap-lever-quarter-turn": {
    create: () =>
      AutoMovieArchetypeTap.part({ ...PLUMBING_INPUTS.tap, height: 0.15, reach: 0.108, outlet: 0.07 }),
    promises: [
      {
        name: "the lever turns through the specified quarter turn",
        read: { type: "size", site: "lever", of: "travel" },
        equals: 90,
      },
      {
        name: "the body stands from the floor to the tap's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the mouth stands at the specified reach from the body's axis",
        read: {
          type: "distance", from: { at: {} },
          to: { site: "mouth" }, along: "z",
        },
        equals: { read: { type: "dimension", id: "reach" } },
        within: 1e-9,
      },
      {
        name: "the spout runs from the body's axis one radius past the mouth",
        read: { type: "extent", along: "z", parts: ["spout"] },
        equals: 0.108 + PLUMBING_INPUTS.tap.spoutDiameter / 2,
        within: 1e-9,
      },
      {
        name: "the spout's underside lies at the outlet height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["spout"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "outlet" } },
        within: 1e-9,
      },
      {
        name: "the water leaves at the spout's lower lip",
        read: { type: "distance", from: { at: {} }, to: { site: "mouth" }, along: "y" },
        equals: { read: { type: "dimension", id: "outlet" } },
        within: 1e-9,
      },
      {
        name: "the water leaves one spout radius inside the spout's tip",
        read: { type: "distance", from: { at: {} }, to: { site: "mouth" }, along: "z" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["spout"], align: { z: "max" } },
            along: "z",
          },
          plus: {
            read: { type: "extent", along: "y", parts: ["spout"] },
            times: -0.5,
          },
        },
        within: 1e-9,
      },
    ],
  },
  "plumbing-tap-reach-past-grohe": {
    create: () => asPartCase("case", AutoMovieArchetypeTap.part({ ...PLUMBING_INPUTS.tap, reach: 0.2 }), { seed: 2 }),
    faults: "a projection of 106 to 109 mm",
  },
  "plumbing-bathtub-alcove": {
    create: () => asPartCase("case", AutoMovieArchetypeBathtub.part({ ...SANITARY_INPUTS.bathtub }), { seed: 3 }),
    promises: [
      {
        name: "the alcove bath is 60 in long",
        read: { type: "dimension", id: "length" },
        equals: 60 * INCH,
        within: 1e-9,
      },
      {
        name: "the bath's rim stands 14 in high",
        read: { type: "dimension", id: "rim" },
        equals: 14 * INCH,
        within: 1e-9,
      },
      {
        name: "the front rim ledge runs the whole length",
        read: { type: "size", site: "edge", of: "length" },
        equals: 60 * INCH,
        within: 1e-9,
      },
    ],
  },
  "plumbing-washbasin-mixer": {
    create: () => asPartCase("case", AutoMovieArchetypeWashbasin.part({ ...SANITARY_INPUTS.washbasin }), { seed: 6 }),
    promises: [
      {
        name: "the mixer turns 50 degrees to one side (GROHE Eurosmart)",
        read: { type: "size", site: "tap", of: "travel" },
        equals: 50,
      },
      {
        name: "and 50 degrees to the other (GROHE Eurosmart)",
        read: { type: "size", site: "tap", of: "reverse" },
        equals: 50,
      },
      {
        name: "the lever lifts the authored 39 degrees where its author names no lift",
        read: { type: "size", site: "lift", of: "travel" },
        equals: 39,
      },
    ],
  },
  "plumbing-toilet-flushed": {
    create: () => asPartCase("case", AutoMovieArchetypeToilet.part({ ...SANITARY_INPUTS.toilet, flush: { length: 0.09, turn: 30 } }), { seed: 6 }),
    state: { flush: 30 },
    promises: [
      {
        name: "the lever's middle goes down as its free end is pressed",
        read: {
          type: "distance",
          from: { site: "flush" },
          to: { site: "flushGrip" },
          along: "y",
        },
        equals: -0.045 * AutoMovieGeometryMath.sin(Math.PI / 6),
        within: 1e-6,
      },
      {
        name: "the pressed lever stays clear of the open lid",
        read: { type: "gap", from: ["flush-lever"], to: ["lid"] },
        least: 0.01,
      },
    ],
  },
  "plumbing-toilet-seat-up": {
    create: () => toilet({}),
    state: { ring: 90 },
    promises: [
      {
        name: "the raised ring stands upright on its hinge",
        read: { type: "extent", parts: ["ring"], along: "z" },
        equals: SANITARY_INPUTS.toilet.ring,
        within: 1e-6,
      },
      {
        name: "the raised ring lies against the open lid",
        read: {
          type: "distance",
          from: { parts: ["lid"], align: { z: "max" } },
          to: { parts: ["ring"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "plumbing-toilet-lid-down": {
    create: () => asPartCase("case", AutoMovieArchetypeToilet.part({ ...SANITARY_INPUTS.toilet }), { seed: 6 }),
    state: { lid: 90 },
    promises: [
      {
        name: "lowered, the lid lies on the seat ring",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["lid"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "seat" } },
        within: 1e-3,
      },
      {
        name: "lowered, the lid reaches the toilet's far end",
        read: {
          type: "distance",
          from: { at: { z: 0 } },
          to: { parts: ["lid"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-3,
      },
    ],
  },
  "plumbing-shower-valve": {
    create: () => asPartCase("case", AutoMovieArchetypeShower.part({ ...SANITARY_INPUTS.shower }), { seed: 6 }),
    promises: [
      {
        name: "the valve turns the pressure-balance cartridge's 150 degrees",
        read: { type: "size", site: "control", of: "travel" },
        equals: 150,
      },
    ],
  },
  "plumbing-shower-valve-past-hot": {
    create: () => asPartCase("case", AutoMovieArchetypeShower.part({ ...SANITARY_INPUTS.shower }), { seed: 6 }),
    state: { control: 151 },
    faults: "Coordinate outside travel on control",
  },
  "plumbing-valve-4in": {
    create: () => asPartCase("case", AutoMovieArchetypeValve.part({ ...PLUMBING_INPUTS.valve, model: "4in" }), { seed: 2 }),
    promises: [
      {
        name: "the physical rim is 254 mm across",
        read: { type: "extent", along: "x", parts: ["rim"] },
        equals: VALVE_MODELS["4in"].wheel,
        within: 1e-9,
      },
      {
        name: "the handwheel is 254 mm across",
        read: { type: "size", site: "wheel", of: "radius" },
        equals: VALVE_MODELS["4in"].wheel / 2,
      },
      {
        name: "the handwheel levels 610 mm over the pipe's axis",
        read: {
          type: "distance",
          from: { parts: ["pipe"] },
          to: { site: "wheel" },
          along: "y",
        },
        equals: VALVE_MODELS["4in"].height,
        within: 1e-9,
      },
    ],
  },
  "plumbing-valve-6in": {
    create: () => asPartCase("case", AutoMovieArchetypeValve.part({ ...PLUMBING_INPUTS.valve, model: "6in", bonnetDiameter: 0.18 }), { seed: 2 }),
    promises: [
      {
        name: "the 6 in valve's bore comes from its row",
        read: { type: "dimension", id: "bore" },
        equals: VALVE_MODELS["6in"].bore,
      },
      {
        name: "the 6 in valve's height comes from its row",
        read: { type: "dimension", id: "height" },
        equals: VALVE_MODELS["6in"].height,
      },
      {
        name: "the 6 in valve's wheel comes from its row",
        read: { type: "dimension", id: "wheel" },
        equals: VALVE_MODELS["6in"].wheel,
      },
    ],
  },

};
