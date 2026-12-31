import type { IAutoMovieModelDeclaration, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { CART_INPUTS } from "../../executable/cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../../executable/cases/internal/CART_SPECIMENS";
import { landCaptureDetails } from "../../executable/internal/landCaptureDetails";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCarriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeLimber } from "../../models/vehicles/land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

interface IDressed {
  readonly create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;
  readonly parts: readonly string[];

  /** The farthest that an extent of a part moves, metres. */
  readonly limit: number;
  readonly states?: readonly IAutoMovieModelReader.IState[];
}

const sides = (...names: readonly string[]): string[] =>
  names.flatMap((name) => [`${name}-left`, `${name}-right`]);

const wheels = (prefix: string = ""): string[] => [
  ...sides(...["wheel", "hub", "spoke"].map((name) => prefix + name)),
  `${prefix}wheel-left-rim`,
  `${prefix}wheel-right-rim`,
];

/** One carrier for each distinct body, and what high detail draws of it. */
const DRESSED: Readonly<Record<string, IDressed>> = {
  handcart: {
    create: (options) => AutoMovieArchetypeCart.create({
      kind: "own", carrier: { axles: 1, body: "bed", draught: "hands" },
      mass: 40, wheelDiameter: 0.7, track: 1.1, length: 1.2, width: 0.7,
      bedDepth: 0.25, gripHeight: 0.9, gripLength: 0.3, shaftSpacing: 0.55, shaftLength: 0.9, ...options,
    }),
    parts: [
      ...wheels(), "bed-floor", "bed-front", "bed-rear", "bolster-hind", ...sides("bed", "shaft"),
    ],
    limit: 0.05,
    states: [{ leftSpin: [180] }],
  },
  wagonette: {
    create: (options) => AutoMovieArchetypeCart.create({
      kind: "own", carrier: { axles: 2, body: "bench", back: true, dash: true },
      mass: 250, wheelDiameter: 1, frontWheelDiameter: 0.7, track: 1.4, wheelbase: 1.6,
      poleLength: 2.5, seatHeight: 0.95, footRoom: 1.8, ...options,
    }),
    parts: [
      ...wheels("front-"), ...wheels("rear-"),
      "floor", "dash", "seat-box", "cushion", "backrest", "bolster-front", "pole",
    ],
    limit: 0.05,
    // Its floor fills the width between the hubs, so a front wheel meets it after six degrees.
    states: [{ frontAxle: [5] }],
  },
  carriage: {
    create: (options) =>
      AutoMovieArchetypeCarriage.create({ ...CART_INPUTS.carriage, measurements: CART_SPECIMENS, ...options }, 7),
    parts: [
      ...wheels("front-"), ...wheels("rear-"),
      "body-floor", "body-roof", "body-back", "body-front",
      ...["left", "right"].flatMap((side) => ["front", "back", "head"].map((end) => `body-${side}-${end}`)),
      "seat", "box", "boot", "footboard", "king-post", "pole",
    ],
    limit: 0.05,
    states: [{ leftDoor: [45], frontAxle: [20] }],
  },
  limber: {
    create: (options) => AutoMovieArchetypeLimber.create(options, 7),
    parts: [
      ...wheels(), "frame", "chest-front", "chest-back", ...sides("chest"), "chest-lid", "pole", "pintle",
    ],
    limit: 0.05,
    states: [{ chest: [45] }],
  },
  chariot: {
    create: (options) => AutoMovieArchetypeChariot.create({ ...CART_INPUTS.chariot, ...options }, 7),
    parts: [...wheels(), "floor", "siding-front", ...sides("siding"), "pole"],
    limit: 0.05,
  },
  trolley: {
    create: (options) => AutoMovieArchetypeShoppingTrolley.create({ ...CART_INPUTS.trolley, ...options }, 7),
    parts: ["handle", ...["castor", "crown"].flatMap((name) => sides(`${name}-front`, `${name}-rear`))],
    limit: 0.02,
    states: [{ frontLeftSwivel: [90], frontLeftSpin: [180] }],
  },
  wheelbarrow: {
    create: (options) => AutoMovieArchetypeWheelbarrow.create({ ...CART_INPUTS.wheelbarrow, ...options }, 7),
    parts: ["wheel", "wheelRim", ...sides("grip")],
    limit: 0.05,
    states: [{ wheelSpin: [180] }],
  },
  wheelchair: {
    create: (options) => AutoMovieArchetypeWheelchair.create(
      { kind: "selfPropelled", removableArmrests: true, wheelLocks: true, ...options }, 1),
    parts: [
      "seat", "back", "wheel-left-rim", "wheel-right-rim", "wheel-left-hub", "wheel-right-hub",
      ...sides("wheel", "castor", "crown", "footplate", "handle", "arm", "lock-shoe", "lock-grip"),
      ...["arm-socket", "arm-collar"].flatMap((name) =>
        ["left", "right"].flatMap((side) => ["rear", "front"].map((end) => `${name}-${side}-${end}`))),
    ],
    limit: 0.05,
    states: [{ leftSpin: [180], leftCasterSwivel: [90], leftArmRelease: [0.05] }],
  },
  plough: {
    create: (options) => AutoMovieArchetypeDragged.create({ kind: "plough", ...AutoMovieArchetypeDragged.REFERENCE.plough, ...options }),
    parts: ["share", "mouldboard", "standard", "beam", ...sides("handle")],
    // The corner that the share's slanting edge leaves off.
    limit: 0.17,
  },
  harrow: {
    create: (options) => AutoMovieArchetypeDragged.create({
      kind: "harrow", ...AutoMovieArchetypeDragged.REFERENCE.harrow, tines: { bars: 3, each: 4 }, ...options,
    }),
    parts: ["frame-front", "frame-rear", "frame-bar", "tine-0", "tine-1", "tine-2", "tine-3"],
    limit: 0.03,
  },
  log: {
    create: (options) => AutoMovieArchetypeDragged.create({ kind: "log", ...AutoMovieArchetypeDragged.REFERENCE.log, ...options }),
    parts: ["log"],
    limit: 0.05,
  },
  sledge: {
    create: (options) => AutoMovieArchetypeDragged.create({ kind: "sledge", ...AutoMovieArchetypeDragged.REFERENCE.sledge, ...options }),
    parts: ["bed", ...sides("support", "runner")],
    // The sole of a runner turns up to its nose.
    limit: 0.08,
  },
};

for (const [name, { create, parts, limit, states }] of Object.entries(DRESSED))
  test(`high detail dresses the ${name} within its cells`, (): void => {
    assertDetailNear(create, parts, limit, states);
  });

const land = landCaptureDetails({});
for (const [name, part, moving] of [
  ["HorseCart", "single-tree", ["wheel-left", "wheel-right"]],
  ["Rickshaw", "backrest", ["wheel-left", "wheel-right"]],
  ["Wagon", "bed-floor", ["front-wheel-left", "rear-wheel-left"]],
  ["Wheelchair-transport", "footplate-left", ["footplate-right", "wheel-left", "wheel-right"]],
] as const)
  test(`the ${name} carries its fittings through half and full travel`, () => {
    const { create } = land[`AutoMovieArchetype${name}`]!;
    const states = [0.5, 1].map((share): IAutoMovieModelReader.IState => {
      const spin = [360 * share];
      if (name === "Wagon") return { frontLeftSpin: spin, rearLeftSpin: spin };
      const axle = { leftSpin: spin, rightSpin: spin };
      return name === "Wheelchair-transport"
        ? { ...axle, footplateHingeLeft: [90 * share], footplateHingeRight: [90 * share] }
        : axle;
    });
    const pair = assertDetailSelection(create, part, states);
    for (const id of [part, ...moving]) assert.ok(pair.drawn.has(id), id);
  });
