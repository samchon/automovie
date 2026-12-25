import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { siteOnTop } from "./internal/siteOnTop";
import { siteSpans } from "./internal/siteSpans";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeWalker.ROLLATOR_REFERENCE;

const TRAIL = AutoMovieArchetypeWalker.ROLLATOR_BUILD.trail;

/** A lower and narrower rollator with thicker grips, an author's own. */
const OWN = {
  height: 0.78,
  width: 0.52,
  depth: 0.6,
  diameter: 0.022,
  wheelDiameter: 0.15,
  wheelWidth: 0.03,
  seatHeight: 0.46,
  seatDepth: 0.2,
  gripLength: 0.12,
  brakeTravel: 8,
  seatFoldTravel: 70,
  mass: 5.5,
  build: {
    grip: 1.5,
    rod: 0.5,
    lever: { drop: 2.2, reach: 0.7, stop: 0.6 },
    leverBehind: 1.2,
    gripBehind: 2.4,
    crownRise: 1.4,
    seat: 0.8,
    seatAhead: 1.3,
    rim: 0.7,
    trail: 0.2,
  },
} as const;

const rollator = (
  change: Partial<Record<AutoMovieArchetypeWalker.RollatorDimension, number>> & {
    build?: Partial<AutoMovieArchetypeWalker.IRollatorBuild>;
  } = {},
) =>
  AutoMovieArchetypeWalker.create({
    variant: "rollator",
    ...REFERENCE,
    ...change,
  });

const WHEELS = ["frontLeft", "rearLeft", "frontRight", "rearRight"].map(
  (corner) => `${corner}Wheel`,
);

/** Every tyre touches the floor. */
const TYRES_DOWN: readonly IArchetypePromise[] = WHEELS.map((wheel) =>
  partReaches(wheel, "y", "min", 0),
);

const gap = (
  name: string,
  from: string,
  to: string,
  least: number,
): IArchetypePromise => ({
  name,
  read: { type: "gap", from: [from], to: [to] },
  least,
});

const GRIP_Y = REFERENCE.height - 0.65 * REFERENCE.diameter;

/** What the hands, the brakes and a sitter need of the rollator. */
export const rollatorCases: Readonly<Record<string, IArchetypeCase>> = {
  "walker-rollator": {
    create: () => rollator(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...TYRES_DOWN,
      spanPromise("x", "width"),
      spanPromise("z", "depth", WHEELS),
      facingPromise("leftGrip", "y", 0),
      facingPromise("rightGrip", "y", 0),
      facingPromise("tip", "y", 180),
      ...placedAt("leftGrip", { y: GRIP_Y }),
      ...placedAt("rightGrip", { y: GRIP_Y }),
      partReaches("leftGrip", "y", "max", REFERENCE.height),
      facingPromise("seat", "y", 0),
      siteOnTop("seat", "seat"),
      ...siteSpans("seat", "seat"),
      liesOn("seat", "railLeft"),
      liesOn("seat", "railRight"),
      liesOn("seat", "frontBar"),
      gap("fingers fit between the left grip and its lever", "leftGrip", "leverLeft", 0.02),
      gap("fingers fit between the right grip and its lever", "rightGrip", "leverRight", 0.02),
      gap("the front wheel turns clear of its fork", "frontLeftWheel", "forkLeft", 0.002),
      gap("the rear wheel turns clear of its post", "rearRightWheel", "postRight", 0.002),
    ],
  },
  "walker-rollator-braked": {
    create: () => rollator(),
    state: travelEndState({ leftBrakeLever: "travel", rightBrakeLever: "travel" }),
    promises: [
      travelPromise("leftBrakeLever"),
      travelPromise("rightBrakeLever"),
      ...(
        [
          ["left", "leftGrip", "leverLeft"],
          ["right", "rightGrip", "leverRight"],
        ] as const
      ).flatMap(([side, grip, lever]): IArchetypePromise[] => [
        gap(`the squeezed ${side} lever stops short of its grip`, grip, lever, 0.001),
        {
          name: `the ${side} lever's end comes within a centimetre of its grip`,
          read: { type: "gap", from: [grip], to: [lever] },
          most: 0.01,
        },
      ]),
      ...TYRES_DOWN,
    ],
  },
  "walker-rollator-seat-folded": {
    create: () => rollator(),
    state: travelEndState("seatFold"),
    promises: [
      travelPromise("seatFold"),
      facingPromise("seat", "y", REFERENCE.seatFoldTravel),
      gap("the folded seat stands clear of the rear bar", "seat", "rearBar", 0.002),
      gap("the folded seat stands clear of the left post", "seat", "postLeft", 0.002),
      gap("the folded seat stands clear of the right post", "seat", "postRight", 0.002),
    ],
  },
  "walker-rollator-wheels-turned": {
    create: () => rollator(),
    state: Object.fromEntries(WHEELS.map((wheel) => [`${wheel}Spin`, 90])),
    promises: [
      ...TYRES_DOWN,
      spanPromise("x", "width"),
      spanPromise("z", "depth", WHEELS),
    ],
  },
  "walker-rollator-steered-round": {
    create: () => rollator(),
    state: { frontLeftSwivel: 180, frontRightSwivel: 180 },
    promises: [
      ...TYRES_DOWN,
      // Half a turn about the pin brings the axle as far before it as it trailed.
      ...["frontLeftWheel", "frontRightWheel"].map((wheel) =>
        partReaches(
          wheel,
          "z",
          "center",
          (REFERENCE.depth - REFERENCE.wheelDiameter) / 2 +
            2 * TRAIL * REFERENCE.wheelDiameter,
          1e-6,
        ),
      ),
      gap("the turned left wheel clears its front leg", "frontLeftWheel", "forkLeft", 0.002),
      gap("the turned right wheel clears its front leg", "frontRightWheel", "forkRight", 0.002),
    ],
  },
  "walker-rollator-of-other-sizes": {
    create: () => rollator(OWN),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...TYRES_DOWN,
      spanPromise("x", "width"),
      spanPromise("z", "depth", WHEELS),
      partReaches("leftGrip", "y", "max", OWN.height),
      partReaches("leftGrip", "z", "max", (OWN.wheelDiameter - OWN.depth) / 2 - OWN.build.gripBehind * OWN.diameter),
      partReaches("seat", "z", "min", (OWN.wheelDiameter - OWN.depth) / 2 + OWN.build.seatAhead * OWN.diameter),
      partReaches("seat", "y", "max", OWN.seatHeight + (0.5 + OWN.build.seat) * OWN.diameter),
      liesOn("seat", "railLeft"),
      gap("the front wheel turns clear of its fork", "frontLeftWheel", "armLeft", 0.002),
      gap("fingers fit between the left grip and its lever", "leftGrip", "leverLeft", 0.02),
    ],
  },
  "walker-rollator-of-other-sizes-braked": {
    create: () => rollator(OWN),
    state: travelEndState({ leftBrakeLever: "travel", rightBrakeLever: "travel" }),
    promises: [
      gap("the squeezed left lever stops short of its grip", "leftGrip", "leverLeft", 0.001),
      gap("the squeezed right lever stops short of its grip", "rightGrip", "leverRight", 0.001),
    ],
  },
  ...faultyCases(rollator, {
    "walker-rollator-low-grips": [
      { height: 0.64 },
      "The grips stand above the seat and the brake levers.",
    ],
    "walker-rollator-seat-in-the-wheels": [
      { seatHeight: 0.19 },
      "The wheels turn under the seat.",
    ],
    "walker-rollator-seat-past-the-axles": [
      { seatDepth: 0.46 },
      "The seat fits between the axles.",
    ],
    "walker-rollator-frames-meet": [
      { width: 0.12 },
      "The two side frames do not meet.",
    ],
  }),
};
