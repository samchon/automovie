import { JACKET_INPUTS } from "./internal/JACKET_INPUTS";
import { FIREARM_SIEGE_INPUTS } from "./internal/FIREARM_SIEGE_INPUTS";
import { FISHING_INPUTS } from "./internal/FISHING_INPUTS";
import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";
import { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { AutoMovieArchetypeTrebuchet } from "../../models/siege/AutoMovieArchetypeTrebuchet";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** One contact's place from another point along one axis. */
function apart(
  from: string | null,
  to: string,
  along: "x" | "y" | "z",
  bound: Pick<IArchetypePromise, "equals" | "least" | "most">,
): IArchetypePromise {
  return {
    name: `${to} is at its place from ${from ?? "the origin"} along ${along}`,
    read: {
      type: "distance",
      from: from === null ? { at: {} } : { site: from },
      to: { site: to },
      along,
    },
    ...bound,
    within: 1e-9,
  };
}

/** A mangonel by its measured drawing. */
const mangonel = () =>
  AutoMovieArchetypeSiegeEngine.create({
    location: { file: "src/executable/cases/implementCases.ts", line: 50, column: 3 },
    ...FIREARM_SIEGE_INPUTS.siege.mangonel,
  });

/** A small trebuchet whose pouch hangs on a long sling, of an author's own sizes. */
const slungTrebuchet = (
  change: Partial<AutoMovieArchetypeSiegeEngine.IParams> = {},
) =>
  AutoMovieArchetypeSiegeEngine.create({
    location: { file: "src/executable/cases/implementCases.ts", line: 53, column: 3 },
    kind: "trebuchet",
    sling: "hung",
    armLength: 4.4,
    shortArm: 0.9,
    axleHeight: 2.6,
    cocked: 30,
    release: 60,
    armMass: 160,
    counterweight: 600,
    projectile: 8,
    mass: 1500,
    frameWidth: 1.6,
    post: 0.18,
    beam: 0.22,
    boxSide: 0.6,
    tipDiameter: 0.06,
    winchRadius: 0.35,
    winchHeight: 0.5,
    winchRatio: 12,
    pinTravel: 0.2,
    pouchWidth: 0.26,
    pouchWall: 0.04,
    slingLength: 3.5,
    hookLength: 0.15,
    hookAngle: 30,
    ...change,
  });

/** A thin booster line with a small nozzle, of an author's own sizes. */
function ownHoseLine(change: Partial<AutoMovieArchetypeHoseLine.ISize>) {
  return AutoMovieArchetypeHoseLine.create({
    location: { file: "src/executable/cases/implementCases.ts", line: 49, column: 10 },
    fixed: {
      bore: 0.025,
      outer: 0.034,
      length: 2,
      nozzle: 0.2,
      nozzleDiameter: 0.045,
      outlet: 0.012,
      coupling: 0.02,
      hold: 0.09,
      spacing: 0.7,
      backup: 0.25,
      bailWidth: 0.06,
      bailReach: 0.05,
      bailSetback: 0.06,
      bailThickness: 0.008,
      bail: 80,
      flex: 30,
      mass: 3,
      ...change,
    },
  });
}

/** A period gun's trigger, sling and lock sit on the wood and to the right. */
function periodGun(lock: string): IArchetypePromise[] {
  return [
    {
      name: "the front sling hangs from the fore-stock's underside",
      read: {
        type: "distance",
        from: { parts: ["fore-stock"], align: { y: "min" } },
        to: { site: "slingFront" },
        along: "y",
      },
      equals: 0,
      within: 1e-9,
    },
    apart(null, lock, "x", { most: -0.01 }),
  ];
}

/** The model spans its length along one axis. */
function reaches(along: "y" | "z"): IArchetypePromise {
  return {
    name: `the model spans its length along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: "length" } },
    within: 1e-9,
  };
}

const SLEDGE_LOCATION = {
  file: "src/executable/cases/implementCases.ts",
  line: 53,
  column: 25,
} as const;

/** A two-handed striking tool standing on its head with the handle up. */
function sledge(
  params: AutoMovieArchetypeSledgehammer.IParams,
  out: IArchetypePromise.Bound,
  up: IArchetypePromise.Bound,
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeSledgehammer.create(params),
    promises: [
      reaches("y"),
      apart(null, "face", "y", { equals: up }),
      apart(null, "face", "z", { equals: out }),
    ],
  };
}

/** A surf rod of an author's own sizes throughout. */
function ownFishingRod(change: Partial<AutoMovieArchetypeFishingRod.IParams>) {
  return AutoMovieArchetypeFishingRod.create({
    ...OWN_LONG_TOOL_INPUTS.fishingRod,
    ...change,
  });
}

/** The three points of one treble hook. */
const LURE_POINTS = (hook: string): readonly string[] =>
  [0, 1, 2].map((index) => `${hook}Point-${index}`);

/** A long plug of an author's sizes. */
const OWN_LURE: AutoMovieArchetypeLure.IParams = {
  location: { file: "src/executable/cases/implementCases.ts", line: 105, column: 7 },
  length: 0.11,
  thickness: 0.018,
  mass: 0.02,
  lip: 0.02,
  hook: 0.022,
  wire: 0.0014,
};

/** A lure dives by its lip and catches by two hooks below its body. */
const LURE_HANGS: readonly IArchetypePromise[] = [
  {
    name: "the lip reaches down its length from the line's eye",
    read: {
      type: "distance",
      from: { parts: ["lip"], align: { y: "min" } },
      to: { site: "eye" },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "lip" } },
    within: 1e-9,
  },
  ...(["frontHook", "rearHook"] as const).map((hook): IArchetypePromise => ({
    name: `the ${hook} hangs its length below its eye`,
    read: {
      type: "distance",
      from: { parts: [hook], align: { y: "min" } },
      to: { site: hook },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "hook" } },
    within: 1e-9,
  })),
];

/** The facts of long implements, a lure, a hose line and a stage jacket. */
export const implementCases: Readonly<Record<string, IArchetypeCase>> = {
  "implement-sledgehammer": sledge(
    {
      location: SLEDGE_LOCATION,
      kind: "sledgehammer",
      length: 0.9,
      head: 0.19,
      headMass: 3.5,
      mass: 4.5,
    },
    { read: { type: "dimension", id: "head" }, times: 0.5 },
    { read: { type: "extent", parts: ["head"], along: "y" }, times: 0.5 },
  ),
  "implement-pickaxe": sledge(
    {
      location: SLEDGE_LOCATION,
      kind: "pickaxe",
      length: 0.9,
      headMass: 3.5,
      mass: 4.5,
    },
    {
      read: {
        type: "distance",
        from: { at: {} },
        to: { parts: ["head"], align: { z: "max" } },
        along: "z",
      },
    },
    // The arms fall by 0.42 of the 8 cm eye from its middle.
    0.04 - 0.42 * 0.08,
  ),
  "implement-pickaxe-of-its-author": sledge(
    {
      location: SLEDGE_LOCATION,
      kind: "pickaxe",
      length: 0.95,
      head: 0.7,
      headWidth: 0.05,
      headHeight: 0.07,
      droop: 0.02,
      handleDiameter: 0.032,
      headMass: 3.2,
      mass: 4.2,
    },
    0.35,
    0.035 - 0.02,
  ),
  "implement-post-maul-of-its-own-form": sledge(
    {
      location: SLEDGE_LOCATION,
      form: { name: "a post maul", head: "block" },
      length: 0.95,
      head: 0.24,
      headWidth: 0.14,
      headHeight: 0.14,
      headMass: 3.8,
      mass: 4.8,
    },
    0.12,
    0.07,
  ),
  "implement-maul-with-a-droop-faulty": {
    // Only a pick has arms that fall.
    create: () =>
      AutoMovieArchetypeSledgehammer.create({
        location: SLEDGE_LOCATION,
        form: { name: "a post maul", head: "block" },
        length: 0.95,
        head: 0.24,
        headWidth: 0.14,
        headHeight: 0.14,
        droop: 0.03,
        headMass: 3.8,
        mass: 4.8,
      }),
    faults: OTHER_KIND_REASON,
  },
  "implement-pickaxe-arms-below-its-eye-faulty": {
    create: () =>
      AutoMovieArchetypeSledgehammer.create({
        location: SLEDGE_LOCATION,
        kind: "pickaxe",
        length: 0.9,
        headMass: 3.5,
        mass: 4.5,
        droop: 0.06,
      }),
    faults: "below what carries the model",
  },
  "implement-sledgehammer-of-its-author": sledge(
    {
      location: SLEDGE_LOCATION,
      kind: "sledgehammer",
      length: 0.8,
      head: 0.16,
      headWidth: 0.06,
      headHeight: 0.06,
      handleDiameter: 0.034,
      headMass: 2.7,
      mass: 3.6,
    },
    0.08,
    0.03,
  ),
  "implement-sledgehammer-whole-as-light-as-its-head-faulty": {
    // The whole weighs at least its head and its hickory handle.
    create: () =>
      AutoMovieArchetypeSledgehammer.create({
        location: SLEDGE_LOCATION,
        kind: "sledgehammer",
        length: 0.9,
        head: 0.19,
        headMass: 4.5,
        mass: 4.5,
      }),
    faults: "handle weighs 0 kg, less than 800 kg/m3",
  },
  "implement-fishing-rod": {
    create: () => AutoMovieArchetypeFishingRod.create(LONG_TOOL_INPUTS.fishingRod, 1),
    promises: [
      reaches("y"),
      apart(null, "tip", "y", {
        equals: { read: { type: "dimension", id: "length" } },
      }),
      apart(null, "grip", "y", {
        equals: { read: { type: "size", site: "grip", of: "length" }, times: 0.5 },
      }),
    ],
  },
  "implement-fishing-rod-of-its-author": {
    create: () => ownFishingRod({}),
    promises: [
      reaches("y"),
      apart(null, "tip", "y", { equals: 3 }),
      apart(null, "grip", "y", { equals: 0.15 }),
      {
        name: "the handle is as thick as stated",
        read: { type: "extent", along: "x", parts: ["handle"] },
        equals: 0.028,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownFishingRod, {
    "implement-fishing-rod-of-handle-alone-faulty": [
      { gripLength: 3.1 },
      "The blank stands out of its handle.",
    ],
    "implement-fishing-rod-thicker-than-its-handle-faulty": [
      { blankDiameter: 0.03 },
      "The handle holds the blank.",
    ],
  }),
  "implement-lure": {
    create: () => AutoMovieArchetypeLure.create(FISHING_INPUTS.lure),
    promises: [
      apart(null, "eye", "z", {
        equals: { read: { type: "dimension", id: "length" }, times: 0.5 },
      }),
      ...LURE_HANGS,
    ],
  },
  "implement-lure-of-an-own-size": {
    create: () => AutoMovieArchetypeLure.create(OWN_LURE),
    promises: [
      {
        name: "the plug is as thick as stated",
        read: { type: "extent", along: "x", parts: ["body"] },
        equals: { read: { type: "dimension", id: "thickness" } },
        within: 1e-9,
      },
      {
        name: "the plug is as long as stated",
        read: { type: "extent", along: "z", parts: ["body"] },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      ...LURE_HANGS,
    ],
  },
  "implement-lure-with-its-hooks-swung-back": {
    create: () => AutoMovieArchetypeLure.create(OWN_LURE),
    state: travelEndState({ frontHook: "travel", rearHook: "travel" }),
    promises: [
      {
        name: "the two hooks do not catch each other",
        read: {
          type: "gap",
          from: ["frontHook", ...LURE_POINTS("frontHook")],
          to: ["rearHook", ...LURE_POINTS("rearHook")],
        },
        least: 0.0005,
      },
    ],
  },
  "implement-lure-without-a-hook-faulty": {
    create: () => AutoMovieArchetypeLure.create({ ...OWN_LURE, hook: 0 }),
    faults: "Value outside The object has a hook.",
  },
  "implement-hose-line": {
    create: () =>
      AutoMovieArchetypeHoseLine.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 136,
          column: 7,
        },
      }),
    promises: [
      apart(null, "tip", "z", {
        equals: { read: { type: "dimension", id: "length" } },
      }),
      // The facade states the nozzle hold 0.2 m, the bail 8 cm and the backup
      // 1.25 m behind the tip.
      apart("tip", "nozzle", "z", { equals: -0.2 }),
      apart("tip", "bail", "z", { equals: -0.08 }),
      apart("tip", "backup", "z", { equals: -1.25 }),
      {
        name: "hands may take the hose anywhere along its run",
        read: { type: "size", site: "run", of: "length" },
        equals: { read: { type: "extent", parts: ["hose"], along: "z" } },
        within: 1e-9,
      },
    ],
  },
  "implement-hose-line-flowing": {
    create: () => ownHoseLine({}),
    state: travelEndState("bail"),
    promises: [
      travelPromise("bail"),
      apart("tip", "bail", "z", {
        equals: { read: { type: "dimension", id: "bailSetback" }, times: -1 },
      }),
      // Swung back, the bar stands as far behind its hinge as it leaned ahead.
      apart("bail", "bailTip", "z", { equals: -0.05 * Math.sin((40 * Math.PI) / 180) }),
      apart("bail", "bailTip", "y", { equals: 0.05 * Math.cos((40 * Math.PI) / 180) }),
      {
        name: "the open bail's bar clears the nozzle",
        read: { type: "gap", from: ["bailBar"], to: ["nozzle"] },
        least: 0.005,
      },
      {
        name: "the hose is as thick as stated",
        read: { type: "extent", parts: ["hose"], along: "x" },
        equals: { read: { type: "dimension", id: "outer" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownHoseLine, {
    "implement-hose-line-without-a-wall": [
      { bore: 0.034 },
      "The hose has a wall round its bore.",
    ],
    "implement-hose-line-with-a-bail-inside-its-nozzle": [
      { bailWidth: 0.045 },
      "The bail straddles the nozzle.",
    ],
    "implement-hose-line-held-past-its-bail": [
      { hold: 0.15 },
      "The operator's hand ends behind the bail's hinge.",
    ],
    "implement-hose-line-backed-up-past-its-tail": [
      { spacing: 1.7 },
      "The backup's hands are on the hose.",
    ],
    "implement-hose-line-backed-up-on-its-coupling": [
      { spacing: 0.14 },
      "The backup's hands are behind the coupling.",
    ],
    "implement-hose-line-with-a-bail-through-its-nozzle": [
      { bailReach: 0.02 },
      "bailBar",
    ],
  }),
  "implement-transition-rack": {
    create: () => AutoMovieArchetypeTransitionRack.create({ location: { file: "src/executable/cases/implementCases.ts", line: 133, column: 19 },  ...SPORT_INPUTS.transitionRack,  }, 1),
    promises: [
      {
        name: "the rack's frames stand on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the saddle bar tops the bay at its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bar" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the bar runs the bay's length along X",
        read: { type: "size", site: "bar", of: "width" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the bar faces up",
        read: { type: "angle", from: { site: "bar", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-transition-rack-own": {
    create: () =>
      AutoMovieArchetypeTransitionRack.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 1,
            column: 1,
          },
          length: 2.4,
          height: 1.05,
          barDiameter: 0.04,
          legDiameter: 0.03,
          spread: 0.5,
          mass: 22,
        },
        1,
      ),
    promises: [
      partReaches("left-front", "y", "min", 0),
      partReaches("right-back", "y", "min", 0),
      // The leg's line meets the floor 0.5 m before the bar, its cap 15 mm up it.
      partReaches("left-front", "z", "max", (0.5 * 1.015) / 1.03 + 0.015, 1e-6),
      partReaches("bar", "x", "max", 1.2),
      ...placedAt("bar", { x: 0, y: 1.05, z: 0 }),
    ],
  },
  ...faultyCases(
    (change: Partial<AutoMovieArchetypeTransitionRack.IParams>) =>
      AutoMovieArchetypeTransitionRack.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 1,
            column: 1,
          },
          ...SPORT_INPUTS.transitionRack,
          ...change,
        },
        1,
      ),
    {
      "implement-transition-rack-bar-on-floor": [
        { height: 0.04 },
        "The legs rise from the floor to the bar.",
      ],
      "implement-transition-rack-without-spread": [
        { spread: 0 },
        "Value outside The object has a spread.",
      ],
    },
  ),
  "implement-long-gun-carbine": {
    create: () =>
      AutoMovieArchetypeLongGun.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 197,
            column: 7,
          },
          ...FIREARM_SIEGE_INPUTS.longGun.carbine,
        },
        1,
      ),
    promises: [
      {
        name: "the gun lies from its butt at the origin to its muzzle at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the muzzle stands at the gun's length along +Z",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "muzzle" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the butt plate sits at the origin along the gun",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "butt" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the muzzle faces forward along +Z",
        read: { type: "angle", from: { site: "muzzle", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-long-gun-pumped-shotgun": {
    create: () =>
      AutoMovieArchetypeLongGun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 606, column: 7 },
        kind: "shotgun", sizes: "specimen",
        length: 1.1, barrel: 0.6, lengthOfPull: 0.35, travel: 0.08,
        sightHeight: 0.018, mass: 3.2,
        build: { calibre: 0.0157 },
      }),
    state: { pump: 0.08 },
    promises: [
      // The barrel starts at 0.5 m, and the pump's whole stroke clears the port.
      partReaches("breech-block", "z", "max", 0.43),
      {
        name: "a cartridge goes through the port to the barrel's line",
        read: {
          type: "crossings",
          from: { site: "ejection", offset: { y: 0.05 } },
          to: { site: "ejection", offset: { y: -0.03 } },
        },
        most: 0,
      },
      {
        name: "a rod runs down the barrel to the drawn block",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.66 } },
        },
        most: 0,
      },
    ],
  },

  "implement-long-gun-open-bolt": {
    create: () =>
      AutoMovieArchetypeLongGun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 640, column: 7 },
        kind: "rifle", sizes: "specimen",
        length: 1.05, barrel: 0.56, lengthOfPull: 0.34, sightHeight: 0.02,
        mass: 3.4,
        lock: { bolt: { stroke: 0.085 } },
      }),
    state: { bolt: 70, boltSlide: 0.085 },
    promises: [
      partReaches("bolt", "z", "max", 0.405),
      {
        name: "a round goes down into the open magazine",
        read: {
          type: "crossings",
          from: { site: "magazine", offset: { y: 0.05 } },
          to: { site: "magazine", offset: { y: -0.045 } },
        },
        most: 0,
      },
    ],
  },

  "implement-long-gun-musket-bore": {
    create: () =>
      AutoMovieArchetypeLongGun.create(
        {
          location: { file: "src/executable/cases/implementCases.ts", line: 668, column: 7 },
          ...FIREARM_SIEGE_INPUTS.longGun.musket,
        },
        1,
      ),
    promises: [
      {
        name: "the ramrod's line down the bore is clear to the breech plug",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.5 } },
        },
        most: 0,
      },
      {
        name: "the plug stops it",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { parts: ["barrel"], align: { y: "center", z: "min" } },
        },
        least: 1,
      },
    ],
  },
  "implement-handgun-fullsize": {
    create: () =>
      AutoMovieArchetypeHandgun.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 241,
            column: 7,
          },
          ...FIREARM_SIEGE_INPUTS.handgun.fullSize,
        },
        1,
      ),
    promises: [
      {
        name: "the pistol spans its length from backstrap to muzzle",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the trigger stands its trigger reach ahead of the backstrap",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "trigger" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "triggerReach" } },
        within: 1e-9,
      },
      {
        name: "the muzzle faces forward along +Z",
        read: { type: "angle", from: { site: "muzzle", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-handgun-loaded-pistol": {
    create: () =>
      AutoMovieArchetypeHandgun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 638, column: 7 },
        ...FIREARM_SIEGE_INPUTS.handgun.fullSize,
        sights: "steel",
        loaded: true,
      }),
    state: { slide: 0.04, magazineDrop: 0.111 },
    promises: [
      // The well is empty, and the magazine's top at its mouth.
      partReaches("magazine", "y", "max", 0),
      partReaches("rounds", "y", "max", -0.001),
      partReaches("grip", "y", "min", 0),
      partReaches("grip", "z", "max", 0.052),
      partReaches("breech-block", "z", "max", 0.025),
      {
        name: "a rod passes through the barrel to the drawn slide's block",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.156 } },
        },
        most: 0,
      },
      {
        name: "a case leaves through the ejection port",
        read: {
          type: "crossings",
          from: { site: "ejection", offset: { y: 0.05 } },
          to: { site: "ejection", offset: { y: -0.012 } },
        },
        most: 0,
      },
    ],
  },

  "implement-handgun-own-pistol": {
    create: () =>
      AutoMovieArchetypeHandgun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 672, column: 7 },
        frame: "compact", sizes: "specimen",
        length: 0.16, height: 0.115, width: 0.023, sightRadius: 0.13,
        triggerReach: 0.066, triggerTravel: 0.006, gripDepth: 0.046, mass: 0.52,
        build: { grip: 0.026, calibre: 0.0078, well: 0.003 },
      }),
    promises: [
      partReaches("slide", "z", "max", 0.14),
      partReaches("slide", "y", "max", 0.115),
      partReaches("magazine", "x", "max", 0.01),
      ...placedAt("muzzle", { x: 0, y: 0.1, z: 0.14 }),
    ],
  },

  "implement-handgun-model-beside-own-sizes": {
    create: () =>
      AutoMovieArchetypeHandgun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 688, column: 7 },
        frame: "compact", sizes: "specimen", model: "g19",
        length: 0.16, height: 0.115, width: 0.023, sightRadius: 0.13,
        triggerReach: 0.066, triggerTravel: 0.006, gripDepth: 0.046, mass: 0.52,
      }),
    faults: true,
  },

  "implement-handgun-sights-beside-own-sizes": {
    create: () =>
      AutoMovieArchetypeHandgun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 700, column: 7 },
        frame: "compact", sizes: "specimen", sights: "steel",
        length: 0.16, height: 0.115, width: 0.023, sightRadius: 0.13,
        triggerReach: 0.066, triggerTravel: 0.006, gripDepth: 0.046, mass: 0.52,
      }),
    faults: true,
  },

  "implement-handgun-own-revolver": {
    create: () =>
      AutoMovieArchetypeHandgun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 712, column: 7 },
        frame: "revolver", sizes: "specimen",
        length: 0.26, height: 0.135, width: 0.042, sightRadius: 0.155,
        triggerReach: 0.07, triggerTravel: 0.01, gripDepth: 0.048, mass: 1.02,
        barrel: 0.12,
        build: { cylinder: 0.038 },
      }),
    state: { gate: 90 },
    promises: [
      partReaches("barrel", "z", "max", 0.245),
      partReaches("cylinder", "z", "max", 0.125),
      partReaches("front-sight", "y", "max", 0.135),
      {
        name: "a rod passes down the barrel through the top chamber",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.157 } },
        },
        most: 0,
      },
      {
        name: "a round goes through the open gate's trough into its chamber",
        read: {
          type: "crossings",
          from: { site: "chamber2", offset: { y: 0.08 } },
          to: { site: "chamber2", offset: { y: -0.037 } },
        },
        most: 0,
      },
    ],
  },

  "implement-handgun-loaded-flintlock": {
    create: () =>
      AutoMovieArchetypeHandgun.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 750, column: 7 },
        ...FIREARM_SIEGE_INPUTS.handgun.flintlock,
        loaded: true,
      }),
    promises: [
      // The ball lies at the bottom of the 9 in barrel behind a 12 mm plug.
      partReaches("rounds", "z", "min", 0.397 - 9 * 0.0254 + 0.012 + 0.25 * 0.0141),
      partReaches("rounds", "x", "max", 0.00675),
      {
        name: "the bore is open down to the ball",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.198 } },
        },
        most: 0,
      },
    ],
  },
  "implement-cannon-field-gun": {
    create: () =>
      AutoMovieArchetypeCannon.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 269,
            column: 7,
          },
          ...FIREARM_SIEGE_INPUTS.cannon.fieldGun,
        },
        1,
      ),
    promises: [
      {
        name: "the field gun stands on its wheels and trail",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the muzzle faces forward along +Z at rest elevation",
        read: { type: "angle", from: { site: "muzzle", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-siege-engine-trebuchet": {
    create: () =>
      AutoMovieArchetypeSiegeEngine.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 292,
            column: 7,
          },
          ...FIREARM_SIEGE_INPUTS.siege.trebuchet,
        },
        1,
      ),
    promises: [
      {
        name: "the engine stands on its base",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the throwing arm hinges at the axle height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "arm" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "axleHeight" } },
        within: 1e-9,
      },
    ],
  },
  "implement-siege-engine-trebuchet-thrown": {
    create: () =>
      AutoMovieArchetypeSiegeEngine.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 366,
            column: 7,
          },
          ...FIREARM_SIEGE_INPUTS.siege.trebuchet,
        },
        1,
      ),
    state: travelEndState({ pin: "travel", arm: "travel" }),
    promises: [
      {
        name: "the counterweight turns back as far as the arm turned",
        read: { type: "travel", joint: "counterweight" },
        equals: { read: { type: "travel", joint: "arm" }, times: -1 },
        within: 1e-6,
      },
      {
        name: "the cubic counterweight hangs upright, no taller than it is wide",
        read: { type: "extent", along: "y", parts: ["counterweight"] },
        equals: {
          read: { type: "extent", along: "x", parts: ["counterweight"] },
        },
        within: 1e-6,
      },
    ],
  },
  "implement-siege-engine-mangonel": {
    create: () => mangonel(),
    promises: [
      ...placedAt("arm", { x: 0, y: 12 * 0.3048, z: 0 }),
      ...placedAt("pouch", { x: 0, y: 12 * 0.3048 + 0.2, z: (96 / 7) * 0.3048 }),
      partReaches("arm", "z", "min", (-16 / 7) * 0.3048),
    ],
  },
  "implement-siege-engine-mangonel-thrown": {
    create: () => mangonel(),
    state: travelEndState({ pin: "travel", arm: "travel" }),
    promises: [travelPromise("arm")],
  },
  "implement-siege-engine-own-sling": {
    create: () => slungTrebuchet(),
    promises: [
      partReaches("base", "y", "max", 0.22),
      partReaches("post-left", "x", "max", 0.8),
      partReaches("counterweight", "y", "min", 2),
      partReaches("counterweight", "z", "max", -0.6),
      partReaches("hook", "y", "max", 2.6 + 0.15 * Math.sin(Math.PI / 6), 0.01),
      ...placedAt("arm", { x: 0, y: 2.6, z: 0 }),
      ...placedAt("sling", { x: 0, y: 2.6, z: 4.4 }),
      ...placedAt("pouch", { x: 0, y: 2.67, z: 7.9 }),
      {
        name: "the box weighs its counterweight",
        read: { type: "mass", parts: ["counterweight"] },
        equals: 600,
        within: 1e-6,
      },
      {
        name: "the arm weighs its own mass",
        read: { type: "mass", parts: ["arm"] },
        equals: 160,
        within: 1e-6,
      },
    ],
  },
  "implement-siege-engine-pin-drawn": {
    create: () => slungTrebuchet(),
    state: travelEndState("pin"),
    promises: [travelPromise("pin")],
  },
  "implement-siege-engine-sling-back": {
    create: () => slungTrebuchet(),
    state: travelEndState("sling", "reverse"),
    promises: placedAt("pouch", { x: 0, y: 2.53, z: 0.9 }, 1e-6),
  },
  ...faultyCases(slungTrebuchet, {
    "implement-siege-engine-low-axle": [
      { axleHeight: 2.15 },
      "The cocked arm's tip stays above the ground.",
    ],
    "implement-siege-engine-narrow-frame": [
      { frameWidth: 0.9 },
      "The counterweight swings between the posts.",
    ],
    "implement-siege-engine-low-box": [
      { boxSide: 1.2, frameWidth: 2 },
      "The counterweight swings over the windlass.",
    ],
    "implement-siege-engine-light": [
      { mass: 700 },
      "The engine weighs more than its arm and its counterweight.",
    ],
    "implement-siege-engine-short-sling": [
      { slingLength: 0.2 },
      "The pouch hangs clear of the hook.",
    ],
    "implement-siege-engine-folded-hook": [
      { sling: "folded" },
      OTHER_KIND_REASON,
    ],
  }),
  "implement-trebuchet": {
    create: () => {
      const { kind: _kind, ...trebuchet } = FIREARM_SIEGE_INPUTS.siege.trebuchet;
      return AutoMovieArchetypeTrebuchet.create(
        {
          location: {
            file: "src/executable/cases/implementCases.ts",
            line: 319,
            column: 14,
          },
          ...trebuchet,
        },
        1,
      );
    },
    promises: [
      {
        name: "the trebuchet stands on its base",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the throwing arm hinges at the axle height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "arm" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "axleHeight" } },
        within: 1e-9,
      },
    ],
  },
  "implement-cannon-bored-field-gun": {
    create: () =>
      AutoMovieArchetypeCannon.create(
        {
          location: { file: "src/executable/cases/implementCases.ts", line: 660, column: 7 },
          ...FIREARM_SIEGE_INPUTS.cannon.fieldGun,
          build: { handspike: 0.7, stockDepth: 0.6 },
        },
        1,
      ),
    promises: [
      {
        name: "a rammer runs down the bore to its bottom",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.1 } },
          to: { site: "muzzle", offset: { y: -57.4 * 0.0254 } },
        },
        most: 0,
      },
      {
        name: "the breech closes the bore",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.1 } },
          to: { site: "muzzle", offset: { y: -58 * 0.0254 } },
        },
        least: 1,
      },
      {
        name: "the stated share of the handspike stands behind the trail",
        read: { type: "size", site: "handspike", of: "length" },
        equals: 0.7 * 53 * 0.0254,
        within: 1e-9,
      },
    ],
  },

  "implement-cannon-small-naval-gun": {
    create: () =>
      AutoMovieArchetypeCannon.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 700, column: 7 },
        kind: "navalGun", sizes: "specimen",
        length: 1.8, bore: 0.1, ball: 0.096, mass: 900,
        frontWheelDiameter: 0.36, wheelDiameter: 0.3, recoil: 1.5,
        build: {
          tube: 2.4, bottom: 1.5, elevation: 8, depression: 3,
          carriage: { length: 1.2, width: 0.6, height: 0.4, cheek: 0.15, floor: 0.1, trucks: 0.6 },
        },
      }),
    state: { elevation: 0 },
    promises: [
      partReaches("carriage", "x", "max", 0.3),
      partReaches("carriage", "y", "max", 0.58),
      partReaches("tube", "z", "max", 0.9),
      partReaches("truck-fore-left", "z", "center", 0.36),
      ...placedAt("muzzle", { x: 0, y: 0.58, z: 0.9 }),
      {
        name: "the bore ends one and a half of its widths before the breech",
        read: { type: "size", site: "muzzle", of: "depth" },
        equals: 1.65,
        within: 1e-9,
      },
      {
        name: "a ball rolls down the bore",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.1 } },
          to: { site: "muzzle", offset: { y: -1.64 } },
        },
        most: 0,
      },
    ],
  },

  "implement-cannon-own-mortar": {
    create: () =>
      AutoMovieArchetypeCannon.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 740, column: 7 },
        kind: "mortar", sizes: "specimen",
        bore: 0.2, length: 0.5, bedLength: 0.9, bedWidth: 0.6, mass: 400,
        build: { tube: 1.6, bed: 0.3, mortar: 0.35 },
      }),
    promises: [
      partReaches("bed", "y", "max", 0.18),
      partReaches("bed", "x", "max", 0.3),
      ...placedAt("muzzle", {
        x: 0,
        y: 0.39 + 0.25 * Math.SQRT1_2,
        z: 0.25 * Math.SQRT1_2,
      }),
      {
        name: "a bomb drops down the bore",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.1 } },
          to: { site: "muzzle", offset: { y: -0.29 } },
        },
        most: 0,
      },
    ],
  },

  "implement-cannon-own-swivel-gun": {
    create: () =>
      AutoMovieArchetypeCannon.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 775, column: 7 },
        kind: "swivelGun", sizes: "specimen",
        bore: 0.04, length: 0.8, mass: 28,
        build: { swivel: { pin: 0.2, arm: 0.1, spread: 0.1, tilt: 45, tiller: 0.3 } },
      }),
    state: { elevation: 45 },
    promises: [
      // Its middle turns 0.3 m up, and the muzzle 0.4 m ahead of that.
      ...placedAt("muzzle", {
        x: 0,
        y: 0.3 + 0.4 * Math.SQRT1_2,
        z: 0.4 * Math.SQRT1_2,
      }),
    ],
  },

  "implement-cannon-model-beside-own-sizes": {
    create: () =>
      AutoMovieArchetypeCannon.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 796, column: 7 },
        kind: "mortar", model: "coehorn24", sizes: "specimen",
        bore: 0.2, length: 0.5, bedLength: 0.9, bedWidth: 0.6, mass: 400,
      }),
    faults: true,
  },

  "implement-stage-matchlock": {
    create: () =>
      AutoMovieArchetypeStageMatchlock.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 405,
          column: 7,
        },
      }),
    promises: [
      ...periodGun("pan"),
      {
        name: "the trigger's face looks ahead, for a finger that pulls back",
        read: { type: "angle", from: { site: "trigger", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the finger lies on the trigger's front",
        read: {
          type: "distance",
          from: { parts: ["trigger"], align: { z: "max" } },
          to: { site: "trigger" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the matchlock runs from its butt at the origin to its muzzle at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "muzzle" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the butt faces back along -Z",
        read: { type: "angle", from: { site: "butt", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the muzzle faces out along +Z",
        read: { type: "angle", from: { site: "muzzle", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-stage-matchlock-cocked": {
    create: () =>
      AutoMovieArchetypeStageMatchlock.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 505,
          column: 7,
        },
      }),
    state: travelEndState({ cock: "travel", trigger: "travel" }),
    promises: [
      travelPromise("cock"),
      travelPromise("trigger"),
      {
        name: "the drawn serpentine lifts the match a centimetre off the pan",
        read: {
          type: "distance",
          from: { site: "pan" },
          to: { parts: ["match"], align: { y: "min" } },
          along: "y",
        },
        least: 0.01,
      },
    ],
  },
  "implement-stage-matchlock-past-full-cock": {
    create: () =>
      AutoMovieArchetypeStageMatchlock.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 505,
          column: 7,
        },
      }),
    state: { cock: 90 },
    faults: "Coordinate outside travel on cock",
  },
  "implement-stage-matchlock-own-sizes": {
    create: () =>
      AutoMovieArchetypeStageMatchlock.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 1305, column: 7 },
        sizes: { overall: 1.4, barrel: 1, depth: 0.13, width: 0.06, mass: 4 },
        build: { radius: 0.015, bore: 0.018, triggerDrop: 0.038 },
        lock: { panAhead: 0.025, cock: 50 },
      }),
    state: { cock: 50 },
    promises: [
      ...placedAt("muzzle", { x: 0, y: 0, z: 1.4 }),
      ...placedAt("pan", { x: -0.02, y: 0.009, z: 0.425 }),
      {
        name: "a rod's line down the bore is clear to the breech plug",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.96 } },
        },
        most: 0,
      },
      {
        name: "the drawn serpentine keeps its cord off the wrist",
        read: {
          type: "distance",
          from: { parts: ["cord"], align: { x: "max" } },
          to: { parts: ["wrist"], align: { x: "min" } },
          along: "x",
        },
        least: 0.002,
      },
    ],
  },
  "implement-stage-percussion-rifle": {
    create: () =>
      AutoMovieArchetypeStagePercussionRifle.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 436,
          column: 7,
        },
      }),
    promises: [
      ...periodGun("nipple"),
      {
        name: "the fallen hammer reaches down to the nipple",
        read: {
          type: "distance",
          from: { site: "nipple" },
          to: { parts: ["hammer-nose"], align: { y: "min" } },
          along: "y",
        },
        most: 0,
      },
      {
        name: "the trigger's face looks ahead, for a finger that pulls back",
        read: { type: "angle", from: { site: "trigger", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the finger lies on the trigger's front",
        read: {
          type: "distance",
          from: { parts: ["trigger"], align: { z: "max" } },
          to: { site: "trigger" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the rifle runs from its butt at the origin to its muzzle at its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "muzzle" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the muzzle faces out along +Z",
        read: { type: "angle", from: { site: "muzzle", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-stage-percussion-rifle-cocked": {
    create: () =>
      AutoMovieArchetypeStagePercussionRifle.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 590,
          column: 7,
        },
      }),
    state: travelEndState({ cock: "travel", trigger: "travel" }),
    promises: [
      travelPromise("cock"),
      travelPromise("trigger"),
      {
        name: "at full cock a cap fits between the hammer's nose and the nipple",
        read: {
          type: "distance",
          from: { site: "nipple" },
          to: { parts: ["hammer-nose"], align: { y: "min" } },
          along: "y",
        },
        least: 0.01,
      },
    ],
  },
  "implement-stage-percussion-rifle-past-full-cock": {
    create: () =>
      AutoMovieArchetypeStagePercussionRifle.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 590,
          column: 7,
        },
      }),
    state: { cock: 90 },
    faults: "Coordinate outside travel on cock",
  },
  "implement-stage-percussion-rifle-own-loaded": {
    create: () =>
      AutoMovieArchetypeStagePercussionRifle.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 1430, column: 7 },
        sizes: { overall: 1.25, barrel: 0.84, depth: 0.125, width: 0.05, mass: 4.2 },
        build: { radius: 0.0145, bore: 0.0147 },
        cap: true,
      }),
    state: travelEndState({ ramrod: "travel" }),
    promises: [
      travelPromise("ramrod"),
      ...placedAt("muzzle", { x: 0, y: 0, z: 1.25 }),
      // The pipe's front end lies 20 mm behind the muzzle.
      partReaches("ramrod", "z", "min", 1.23),
      {
        name: "a rod's line down the bore is clear to the breech plug",
        read: {
          type: "crossings",
          from: { site: "muzzle", offset: { y: 0.05 } },
          to: { site: "muzzle", offset: { y: -0.8 } },
        },
        most: 0,
      },
      {
        name: "the cap's crown stands between the nipple and the fallen hammer",
        read: {
          type: "distance",
          from: { site: "nipple" },
          to: { parts: ["cap"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.0008,
        within: 1e-9,
      },
    ],
  },
  "implement-stage-bayonet-own-sizes": {
    create: () =>
      AutoMovieArchetypeStageBayonet.create({
        location: { file: "src/executable/cases/implementCases.ts", line: 1468, column: 7 },
        barrelRadius: 0.012,
        build: { blade: 0.5, socket: 0.08, crank: 0.03, mass: 0.2 },
      }),
    promises: [
      ...placedAt("tip", { x: 0, y: 0.5, z: 0 }),
      ...placedAt("mount", { x: 0, y: 0, z: -0.03 }),
      {
        name: "the slot is open for the stud toward the socket's lower end",
        read: {
          type: "crossings",
          from: { at: { y: -0.05, z: -0.06 } },
          to: { at: { y: -0.05, z: -0.03 } },
        },
        most: 0,
      },
      {
        name: "the slot is closed in front of the stud",
        read: {
          type: "crossings",
          from: { at: { y: -0.01, z: -0.06 } },
          to: { at: { y: -0.01, z: -0.03 } },
        },
        least: 1,
      },
    ],
  },
  "implement-stage-bayonet": {
    create: () =>
      AutoMovieArchetypeStageBayonet.create({
        location: {
          file: "src/executable/cases/implementCases.ts",
          line: 459,
          column: 7,
        },
      }),
    promises: [
      {
        name: "the tip stands a blade length above the shoulder at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
        },
        equals: { read: { type: "dimension", id: "blade" } },
        within: 1e-9,
      },
      {
        name: "the tip runs out along +Y",
        read: { type: "angle", from: { site: "tip", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "implement-stage-jacket": {
    create: () => AutoMovieArchetypeStageJacket.create(JACKET_INPUTS),
    promises: [
      apart("leftSleeveOpening", "leftSleeveExit", "y", {
        equals: { read: { type: "dimension", id: "sleeveLength" }, times: -1 },
      }),
      apart("rightSleeveOpening", "rightSleeveExit", "y", {
        equals: { read: { type: "dimension", id: "sleeveLength" }, times: -1 },
      }),
      apart(null, "leftSleeveOpening", "x", { least: 0.01 }),
      apart(null, "rightSleeveOpening", "x", { most: -0.01 }),
      apart("shoulderSeamRight", "shoulderSeamLeft", "x", {
        equals: { read: { type: "dimension", id: "width" }, times: 0.8 },
      }),
      ...(["shoulderSeamLeft", "shoulderSeamRight"] as const).flatMap(
        (seam): IArchetypePromise[] => [
          apart(null, seam, "y", {
            equals: { read: { type: "dimension", id: "sleeveLength" }, times: -1 },
          }),
          {
            name: `${seam} faces out behind the wearer`,
            read: { type: "angle", from: { site: seam, axis: "y" }, to: "z" },
            equals: 180,
            within: 1e-6,
          },
        ],
      ),
    ],
  },
};
