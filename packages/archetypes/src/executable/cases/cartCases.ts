import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { CART_INPUTS } from "./internal/CART_INPUTS";

const IN: number = AutoMovieArchetypeUnits.INCH;

/** A wagon's authored sizes that its turning front wheel meets, metres. */
const WAGON_BODY = { board: 0.03, wheelWidth: 0.06, turnGap: 0.02 };

/**
 * Where the inner face of that wheel, at the height of its axle, comes within
 * the gap of a side board, degrees. The wheels are 46 in high on a 60 in track,
 * and the bed is 42 in wide inside.
 */
const WAGON_LOCK: number = ((): number => {
  const across: number = 30 * IN - 0.5 * WAGON_BODY.wheelWidth;
  const along: number = 23 * IN;
  const side: number = 21 * IN + WAGON_BODY.board + WAGON_BODY.turnGap;
  return (
    ((Math.acos(side / Math.hypot(across, along)) - Math.atan2(along, across)) * 180) / Math.PI
  );
})();

/** A site stands this far from the model's origin along one axis. */
function stands(
  name: string,
  site: string,
  along: "x" | "y" | "z",
  equals: number,
  within: number = 1e-9,
): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals,
    within,
  };
}

/** A trolley whose author states no size. */
function trolley() {
  return AutoMovieArchetypeCart.create({
    location: { file: "src/executable/cases/cartCases.ts", line: 27, column: 10 },
    kind: "trolley",
    castor: "mm125",
  });
}

/** Brewster's brougham with an author's inside. */
function carriage(
  change: Partial<Record<AutoMovieArchetypeCart.Dimension, number>> = {},
) {
  return AutoMovieArchetypeCart.create({
    location: { file: "src/executable/cases/cartCases.ts", line: 38, column: 10 },
    kind: "carriage",
    model: "brewster",
    ...CART_INPUTS.carriage,
    ...change,
  });
}

/** The six-mule Army wagon of 1882. */
function wagon() {
  return AutoMovieArchetypeCart.create({
    location: { file: "src/executable/cases/cartCases.ts", line: 48, column: 10 },
    kind: "wagon",
  });
}

/** The Edo-Tokyo Museum's rickshaw 89210382 with an author's hood. */
function rickshaw(
  change: Partial<Record<AutoMovieArchetypeCart.Dimension, number>> = {},
) {
  return AutoMovieArchetypeCart.create({
    location: { file: "src/executable/cases/cartCases.ts", line: 51, column: 10 },
    kind: "rickshaw",
    model: "edo89210382",
    ...CART_INPUTS.rickshaw,
    hood: { radius: 0.8, height: 0.3, cover: 120 },
    ...change,
  });
}

/**
 * A wheelbarrow of the Matador M-130-L4, one of an author's own sizes, a trolley
 * of the EL 150's with its castors at rest and turned about, and the six-mule Army wagon of 1882,
 * whose grips, tray, bed and tongue stand where their makers measured them.
 */
export const cartCases: Readonly<Record<string, IArchetypeCase>> = {
  "cart-wheelbarrow-m-130": {
    create: () =>
      AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 31, column: 7 },
        kind: "wheelbarrow",
        gripDiameter: 0.038,
        handleSpacing: 0.59,
        handleHeight: 0.62,
      }),
    promises: [
      stands("the left grip is half the spacing out", "leftHandle", "x", 0.295),
      stands(
        "the right grip is half the spacing out",
        "rightHandle",
        "x",
        -0.295,
      ),
      stands("the grips are at the handle height", "leftHandle", "y", 0.62),
      {
        name: "a grip is 38 mm across",
        read: { type: "size", site: "leftHandle", of: "aperture" },
        equals: 0.038,
      },
      {
        name: "the tray's brim is as wide as the barrow",
        read: { type: "extent", along: "x", parts: ["trayWalls"] },
        equals: 0.59,
        within: 1e-9,
      },
      {
        name: "a load lies between the walls at the tray's narrower floor",
        read: { type: "size", site: "load", of: "width" },
        equals: 0.35 - 2 * 0.0012,
        within: 1e-9,
      },
      {
        name: "the tray is 88 cm long at its brim",
        read: { type: "extent", along: "z", parts: ["trayWalls"] },
        equals: 0.88,
        within: 1e-9,
      },
      {
        name: "the tray is 30 cm deep outside",
        read: { type: "extent", along: "y", parts: ["tray", "trayWalls"] },
        equals: 0.3,
        within: 1e-9,
      },
      stands("the wheel turns about its axle, a radius up", "wheelSpin", "y", 0.2),
      {
        name: "the wheel stands on the ground",
        read: { type: "extent", along: "y", parts: ["wheel"], end: "min" },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "the tray slopes over the wheel without meeting it",
        read: { type: "gap", from: ["wheel"], to: ["trayWalls", "tray"] },
        least: 0.03,
      },
    ],
  },
  "cart-wheelbarrow-of-any-size": {
    create: () =>
      AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 90, column: 7 },
        kind: "wheelbarrow",
        length: 1.6,
        width: 0.68,
        wheelDiameter: 0.36,
        trayLength: 0.95,
        trayFloorLength: 0.5,
        trayFloorWidth: 0.4,
        mass: 15,
      }),
    promises: [
      {
        name: "it is as long as its author states, from the grips to the tyre",
        read: { type: "extent", along: "z", parts: ["grip-left", "wheel"] },
        equals: 1.6,
        within: 1e-3,
      },
      {
        name: "its tray is as wide as its author states",
        read: { type: "extent", along: "x", parts: ["trayWalls"] },
        equals: 0.68,
        within: 1e-9,
      },
    ],
  },
  "cart-trolley-el-150": {
    create: () => trolley(),
    promises: [
      {
        name: "it is as long as the catalogue gives it",
        read: { type: "extent", along: "z", parts: ["handle", "basket"] },
        equals: 1.029,
        within: 1e-9,
      },
      stands("the push bar is held 97 cm up", "handle", "y", 0.971),
      {
        name: "a castor's wheel trails its pin",
        read: { type: "distance", from: { site: "frontLeftSwivel" }, to: { site: "frontLeftSpin" }, along: "z" },
        equals: -0.039,
        within: 1e-9,
      },
      {
        name: "each castor's wheel stands on the floor",
        each: "castor-",
        read: { type: "extent", along: "y", parts: ["$"], end: "min" },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "cart-trolley-pulled-back": {
    create: () => trolley(),
    state: { frontLeftSwivel: 180, frontRightSwivel: 180, rearLeftSwivel: 180, rearRightSwivel: 180 },
    promises: [
      {
        name: "a castor's wheel comes round to the other side of its pin",
        read: { type: "distance", from: { site: "frontLeftSwivel" }, to: { site: "frontLeftSpin" }, along: "z" },
        equals: 0.039,
        within: 1e-9,
      },
      {
        name: "a front castor turned forward stays under the trolley",
        read: { type: "gap", from: ["castor-front-left"], to: ["castor-rear-left"] },
        least: 0.3,
      },
    ],
  },
  "cart-wagon-army-1882": {
    create: () => AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 60, column: 19 },  kind: "wagon", ...WAGON_BODY }),
    promises: [
      stands("the bed is centred across the wagon", "bed", "x", 0),
      {
        name: "the bed is 3 ft 6 in wide inside",
        read: { type: "size", site: "bed", of: "width" },
        equals: 42 * IN,
        within: 1e-9,
      },
      {
        name: "the bed is 10 ft long inside",
        read: { type: "size", site: "bed", of: "depth" },
        equals: 120 * IN,
        within: 1e-9,
      },
      {
        name: "the bed floor clears the hind wheels' hubs",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bed" },
          along: "y",
        },
        least: 29 * IN,
      },
      stands(
        "the front axle stands over the king-bolt, 6 ft 1 in ahead",
        "frontAxle",
        "z",
        73 * IN,
      ),
      stands(
        "the front axle turns at its wheel's radius",
        "frontAxle",
        "y",
        23 * IN,
      ),
      {
        name: "the tongue is 10 ft 8 in long",
        read: {
          type: "distance",
          from: { site: "frontAxle" },
          to: { site: "coupling" },
        },
        equals: 128 * IN,
        within: 1e-6,
      },
      {
        name: "the front axle turns until a wheel comes beside the body",
        read: { type: "size", site: "frontAxle", of: "travel" },
        equals: WAGON_LOCK,
        within: 1e-6,
      },
      {
        name: "the bed lies on its hind bolster",
        read: { type: "gap", from: ["bed-floor"], to: ["bolster-hind"] },
        most: 1e-6,
      },
      {
        name: "the front bolster lies on the front axle",
        read: { type: "gap", from: ["bolster-front"], to: ["front-axle"] },
        most: 1e-3,
      },
    ],
  },
  "cart-wagon-turned": {
    create: () => AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 232, column: 19 }, kind: "wagon" }),
    state: { frontAxle: 14 },
    promises: [
      {
        name: "the turned front wheels stay beside the body",
        read: {
          type: "gap",
          from: ["front-wheel-left", "front-wheel-right"],
          to: ["bed-floor", "bed-left", "bed-right", "bed-front"],
        },
        least: 0.005,
      },
    ],
  },
  "cart-wagon-turned-into-its-body": {
    create: () => AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 248, column: 19 }, kind: "wagon" }),
    state: { frontAxle: 30 },
    refused: true,
  },
  "cart-carriage": {
    create: () => carriage(),
    promises: [
      {
        name: "it is as long as the museum measured it",
        read: { type: "extent", along: "z", parts: ["rear-wheel-left", "footboard"] },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-3,
      },
      {
        name: "it is as wide as the museum measured it, over its hubs",
        read: { type: "extent", along: "x", parts: ["rear-hub-left", "rear-hub-right"] },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-3,
      },
      {
        name: "the hind axle passes behind the body, not through it",
        read: { type: "gap", from: ["rear-axle"], to: ["body-floor", "body-back", "seat"] },
        least: 0.005,
      },
      {
        name: "a passenger sees out through the door's window",
        read: {
          type: "crossings",
          from: { parts: ["door-left-pane"] },
          to: { parts: ["door-right-pane"] },
          parts: ["door-left", "door-right", "body-left-front", "body-left-back", "seat"],
        },
        equals: 0,
      },
    ],
  },
  "cart-carriage-turned-with-its-door-open": {
    create: () => carriage(),
    state: { frontAxle: 40, leftDoor: 90 },
    promises: [
      {
        name: "the turned front wheels pass ahead of the body and under the driver",
        read: {
          type: "gap",
          from: ["front-wheel-left", "front-wheel-right"],
          to: ["body-floor", "body-front", "body-left-front", "body-right-front", "boot", "footboard", "king-post"],
        },
        least: 0.02,
      },
      {
        name: "the open door stands clear of the wheels before and behind it",
        read: { type: "gap", from: ["door-left"], to: ["front-wheel-left", "rear-wheel-left"] },
        least: 0.02,
      },
    ],
  },
  ...Object.fromEntries(
    ([
      ["cart-carriage-pole-raised", carriage, 0, "footboard"],
      ["cart-carriage-pole-raised-with-its-axle-turned", carriage, 40, "footboard"],
      ["cart-wagon-tongue-raised", wagon, 0, "bed-floor"],
      ["cart-wagon-tongue-raised-with-its-axle-turned", wagon, -14, "bed-floor"],
    ] as const).map(([name, create, frontAxle, over]): [string, IArchetypeCase] => [
      name,
      {
        create: () => create(),
        state: ({ affordances }) => ({
          frontAxle,
          drawbarPitch: -affordances.find(({ id }) => id === "drawbarPitch")!.reverse!,
        }),
        promises: [
          {
            name: "the pole at the top of its travel stands clear of the body over it",
            read: {
              type: "gap",
              from: ["pole"],
              to: [over, name.includes("wagon") ? "bolster-front" : "king-post"],
            },
            least: 0.005,
          },
          {
            name: "its hinge keeps its place ahead of the front axle",
            read: { type: "distance", from: { site: "frontAxle" }, to: { site: "drawbarPitch" } },
            equals: { read: { type: "dimension", id: "poleHitch" } },
            within: 1e-6,
          },
        ],
      },
    ]),
  ),
  "cart-carriage-of-thicker-walls": {
    create: () => carriage({ wall: 0.06, benchDepth: 0.45, poleHitch: 0.15 }),
    promises: [
      {
        name: "a wall is as thick as its author states",
        read: { type: "extent", along: "z", parts: ["body-back"] },
        equals: 0.06,
        within: 1e-9,
      },
      {
        name: "its bench is as deep as its author states",
        read: { type: "size", site: "seat", of: "depth" },
        equals: 0.45,
      },
      {
        name: "its pole still ends one pole's length ahead of the axle",
        read: { type: "distance", from: { site: "frontAxle" }, to: { site: "coupling" } },
        equals: CART_INPUTS.carriage.poleLength,
        within: 1e-6,
      },
    ],
  },
  "cart-carriage-without-room-for-its-door": {
    create: () => carriage({ doorWidth: 1 }),
    refused: "The bench and the door fit between the hind axle and the turning front wheels.",
  },
  "cart-limber-chest-open": {
    create: () => AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 310, column: 19 }, kind: "limber" }),
    state: { chest: 90 },
    promises: [
      {
        name: "nothing closes the open chest from its floor up",
        read: { type: "crossings", from: { site: "load", offset: { y: 0.01 } }, to: { site: "load", offset: { y: 1 } } },
        equals: 0,
      },
      {
        name: "the chest is 40 in long inside",
        read: { type: "gap", from: ["chest-left"], to: ["chest-right"] },
        equals: 40 * IN,
        within: 1e-6,
      },
    ],
  },
  "cart-limber-chest-wider-than-its-track": {
    create: () =>
      AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartCases.ts", line: 329, column: 7 }, kind: "limber", chestLength: 1.3 }),
    refused: "The chest lies between the wheels' hubs.",
  },
  "cart-rickshaw-hood-open": {
    create: () => rickshaw(),
    promises: [
      {
        name: "the hood passes over the seat at its reach above the line it turns about",
        read: { type: "extent", along: "y", parts: ["hoodFoot", "hoodMiddle", "hoodLip"], end: "max" },
        equals: 0.9 + 0.3 + 0.8 - 0.016,
        within: 0.005,
      },
      {
        name: "the hood stands between the wheels",
        read: { type: "gap", from: ["hoodFoot", "hoodMiddle", "hoodLip"], to: ["wheel-left", "wheel-right"] },
        least: 0.02,
      },
    ],
  },
  "cart-rickshaw-hood-folded": {
    create: () => rickshaw(),
    state: { hood: 80 },
    promises: [
      {
        name: "the folded hood lies behind the passenger's head",
        read: { type: "extent", along: "z", parts: ["hoodMiddle", "hoodLip"], end: "max" },
        most: 0,
      },
    ],
  },
  "cart-wheels-without-spokes": {
    create: () => rickshaw({ hubDiameter: 0.98, hubLength: 0.1 }),
    refused: "A wheel's spokes reach from its hub to its rim.",
  },
};
