import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { THROWERS_BANDS } from "../../internal/handheld-accessories/THROWERS_BANDS";
import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { AutoMovieArchetypeStageAtlatl } from "../../templates/props/AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStagePrimingWire } from "../../templates/props/AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeStageSling } from "../../templates/props/AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer } from "../../templates/props/AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike } from "../../templates/props/AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWorm } from "../../templates/props/AutoMovieArchetypeStageWorm";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { faultyCases } from "./internal/faultyCases";
import { asPartCase } from "./internal/asPartCase";

/** A longer thrower of an author's own sizes. */
function ownAtlatl(change: Partial<AutoMovieArchetypeStageAtlatl.IParams>) {
  return AutoMovieArchetypeStageAtlatl.part({
    ...LONG_TOOL_INPUTS.atlatl,
    length: 0.8,
    width: 0.045,
    thickness: 0.016,
    gripSetback: 0.14,
    spurSetback: 0.05,
    spurRise: 0.009,
    spurLength: 0.03,
    spurWidth: 0.01,
    kg: change.mass ?? 0.31,
    ...change,
  });
}

/** A shorter sling of an author's own sizes. */
function ownSling(change: Partial<AutoMovieArchetypeStageSling.IParams>) {
  return AutoMovieArchetypeStageSling.part({
    ...LONG_TOOL_INPUTS.sling,
    length: 1.3,
    shaftDiameter: 0.008,
    pouchLength: 0.2,
    pouchWidth: 0.07,
    loop: 0.03,
    knot: 0.02,
    kg: change.mass ?? 0.11,
    ...change,
  });
}

/** A field gun's implements of an author's own sizes throughout. */
function ownWorm(change: Partial<AutoMovieArchetypeStageWorm.IParams>) {
  return AutoMovieArchetypeStageWorm.part({ ...OWN_LONG_TOOL_INPUTS.worm, kg: OWN_LONG_TOOL_INPUTS.worm.mass, ...change });
}
function ownSpongeRammer(change: Partial<AutoMovieArchetypeStageSpongeRammer.IParams>) {
  return AutoMovieArchetypeStageSpongeRammer.part({
    ...OWN_LONG_TOOL_INPUTS.spongeRammer, kg: OWN_LONG_TOOL_INPUTS.spongeRammer.mass,
    ...change,
  });
}
function ownHandspike(change: Partial<AutoMovieArchetypeStageTrailHandspike.IParams>) {
  return AutoMovieArchetypeStageTrailHandspike.part({
    ...OWN_LONG_TOOL_INPUTS.trailHandspike, kg: OWN_LONG_TOOL_INPUTS.trailHandspike.mass,
    ...change,
  });
}

/** One part spans one of the implement's dimensions along one axis. */
function partSpans(
  part: string,
  along: "x" | "y",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the ${part} spans the ${dimension} along ${along}`,
    read: { type: "extent", parts: [part], along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** The atlatl's spur stands its setback from the far end, its rise over the face. */
const SPUR_PROMISES: readonly IArchetypePromise[] = [
  {
    name: "the spur's point stands its setback short of the far end",
    read: {
      type: "distance",
      from: { site: "spur" },
      to: { parts: ["shaft"], align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "spurSetback" } },
    within: 1e-9,
  },
  {
    name: "the spur's point stands its rise above the shaft's face",
    read: {
      type: "distance",
      from: { parts: ["shaft"], align: { z: "max" } },
      to: { site: "spur" },
      along: "z",
    },
    equals: { read: { type: "dimension", id: "spurRise" } },
    within: 1e-9,
  },
  {
    name: "the spur is as wide as stated",
    read: { type: "extent", parts: ["spur"], along: "x" },
    equals: { read: { type: "dimension", id: "spurWidth" } },
    within: 1e-9,
  },
];

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

/** One pound, kilograms. */
const POUND: number = AutoMovieArchetypeUnits.POUND;

/** A staff tool: how long it is, what it weighs and how thick its staff is. */
function staffPromises(
  length: number,
  pounds: number,
  staff: boolean,
): IArchetypePromise[] {
  return [
    {
      name: "it is its drill-book length",
      read: { type: "extent", along: "y" },
      equals: length * INCH,
      within: 1e-9,
    },
    {
      name: "it weighs its drill-book weight",
      read: { type: "mass" },
      equals: pounds * POUND,
      within: 1e-9,
    },
    ...(staff
      ? [
          {
            name: "its staff is 1.5 in through",
            read: {
              type: "extent" as const,
              parts: ["staff"],
              along: "x" as const,
            },
            equals: 1.5 * INCH,
            within: 1e-9,
          },
        ]
      : []),
  ];
}

/** The stage tools: throwing sticks and slings, and a field gun's implements. */
export const stageToolCases: Readonly<Record<string, IArchetypeCase>> = {
  "stage-atlatl": {
    create: () => asPartCase("case", AutoMovieArchetypeStageAtlatl.part({ ...LONG_TOOL_INPUTS.atlatl, kg: LONG_TOOL_INPUTS.atlatl.mass }), { seed: 1 }),
    promises: [
      {
        name: "the atlatl is its stated length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the atlatl weighs its stated mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      ...SPUR_PROMISES,
    ],
  },
  "stage-atlatl-of-an-authors-sizes": {
    create: () => ownAtlatl({}),
    promises: [
      {
        name: "the atlatl is its stated length",
        read: { type: "extent", along: "y" },
        equals: 0.8,
        within: 1e-9,
      },
      {
        name: "the handle runs to its stated setback",
        read: { type: "size", site: "grip", of: "length" },
        equals: 0.14,
        within: 1e-9,
      },
      ...SPUR_PROMISES,
    ],
  },
  ...faultyCases(ownAtlatl, {
    "stage-atlatl-with-its-spur-on-the-handle": [
      { length: 0.18 },
      "The spur stands beyond the handle.",
    ],
    "stage-atlatl-with-a-spur-past-its-end": [
      { spurLength: 0.06 },
      "The spur ends on the shaft.",
    ],
    "stage-atlatl-with-a-spur-wider-than-its-shaft": [
      { spurWidth: 0.05 },
      "The spur stands on the shaft.",
    ],
  }),
  "stage-sling-of-an-authors-sizes": {
    create: () => ownSling({}),
    promises: [
      {
        name: "the pouch is its stated length",
        read: { type: "extent", parts: ["pouch"], along: "z" },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the pouch is its stated width",
        read: { type: "extent", parts: ["pouch"], along: "x" },
        equals: 0.07,
        within: 1e-9,
      },
      {
        name: "the sling weighs its stated mass",
        read: { type: "mass" },
        equals: 0.11,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownSling, {
    "stage-sling-with-cords-too-short-to-meet": [
      { pouchLength: 0.7 },
      "Each cord reaches from its end of the pouch to above the middle.",
    ],
  }),
  "stage-sling": {
    create: () => asPartCase("case", AutoMovieArchetypeStageSling.part({ ...LONG_TOOL_INPUTS.sling, kg: LONG_TOOL_INPUTS.sling.mass }), { seed: 1 }),
    promises: [
      {
        name: "Finney's sling is 1.78 m long",
        read: { type: "dimension", id: "length" },
        equals: THROWERS_BANDS.sling.length!.value,
        within: 1e-9,
      },
      {
        name: "Finney's sling has a 4 cm pouch",
        read: { type: "dimension", id: "pouchWidth" },
        equals: THROWERS_BANDS.sling.pouchWidth!.value,
        within: 1e-9,
      },
      {
        name: "the sling weighs its stated mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  "stage-sponge-rammer": {
    create: () => asPartCase("case", AutoMovieArchetypeStageSpongeRammer.part({}), { seed: 1 }),
    promises: staffPromises(77, 4.5, true),
  },
  "stage-worm": {
    create: () => asPartCase("case", AutoMovieArchetypeStageWorm.part({}), { seed: 1 }),
    promises: staffPromises(72, 3.6, true),
  },
  "stage-trail-handspike": {
    create: () => asPartCase("case", AutoMovieArchetypeStageTrailHandspike.part({}), { seed: 1 }),
    promises: staffPromises(53, 7.25, false),
  },
  "stage-sponge-rammer-of-an-authors-sizes": {
    create: () => ownSpongeRammer({}),
    promises: [
      partSpans("rammer", "x", "rammerDiameter"),
      partSpans("neck", "x", "neckDiameter"),
      partSpans("staff", "x", "shaftDiameter"),
      partSpans("sponge", "y", "spongeLength"),
      {
        name: "it is its stated length",
        read: { type: "extent", along: "y" },
        equals: OWN_LONG_TOOL_INPUTS.spongeRammer.length,
        within: 1e-9,
      },
    ],
  },
  "stage-worm-of-an-authors-sizes": {
    create: () => ownWorm({}),
    promises: [
      partSpans("socket", "y", "socketLength"),
      partSpans("staff", "x", "shaftDiameter"),
      {
        name: "it is its stated length",
        read: { type: "extent", along: "y" },
        equals: 1.5,
        within: 1e-9,
      },
      {
        name: "the two points stand apart",
        read: { type: "gap", from: ["branchLeftPoint"], to: ["branchRightPoint"] },
        least: 0.03,
      },
    ],
  },
  "stage-trail-handspike-of-an-authors-sizes": {
    create: () => ownHandspike({}),
    promises: [
      partSpans("foot", "x", "largestDiameter"),
      partSpans("foot", "y", "footLength"),
      {
        name: "it is its stated length",
        read: { type: "extent", along: "y" },
        equals: OWN_LONG_TOOL_INPUTS.trailHandspike.length,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownWorm, {
    "stage-worm-as-heavy-as-its-iron-faulty": [
      { ironMass: 1.4 },
      "The staff has a weight of its own.",
    ],
    "stage-worm-without-room-for-its-branches-faulty": [
      { socketLength: 0.19 },
      "The branches stand below the socket.",
    ],
    "stage-worm-with-a-closed-middle-faulty": [
      { coilDiameter: 0.02 },
      "The two branches wind round an open middle.",
    ],
  }),
  ...faultyCases(ownSpongeRammer, {
    "stage-sponge-rammer-without-a-staff-faulty": [
      { spongeLength: 1.5 },
      "The two heads leave a staff of the length.",
    ],
    "stage-sponge-rammer-with-a-thick-neck-faulty": [
      { neckDiameter: 0.08 },
      "The rammer head has a neck.",
    ],
  }),
  ...faultyCases(ownHandspike, {
    "stage-trail-handspike-with-its-stop-above-its-foot-faulty": [
      { stopHeight: 0.21 },
      "The stop passes through the foot.",
    ],
    "stage-trail-handspike-of-foot-alone-faulty": [
      { footLength: 1.3 },
      "The foot leaves a lever of the length.",
    ],
  }),
  "stage-priming-wire": {
    create: () => asPartCase("case", AutoMovieArchetypeStagePrimingWire.part({ kg: TOOL_INPUTS.primingWire.mass }), { seed: 1 }),
    promises: [
      {
        name: "the ring stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["ring"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the ring is 2 in across",
        read: { type: "extent", parts: ["ring"], along: "y" },
        equals: 2 * INCH,
        within: 1e-9,
      },
      {
        name: "the stem rises from the ring to the 10 in point",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["stem"], align: { y: "max" } },
          along: "y",
        },
        equals: 10 * INCH,
        within: 1e-9,
      },
      {
        name: "the wire is 0.175 in thick",
        read: { type: "extent", parts: ["stem"], along: "x" },
        equals: 0.175 * INCH,
        within: 1e-9,
      },
      {
        name: "the face is at the stem's tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: 10 * INCH,
        within: 1e-9,
      },
      {
        name: "the grip takes the wire",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.175 * INCH,
        within: 1e-9,
      },
    ],
  },
};
