import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The wheel's frame: `+X` to its left, `+Z` up its face, `+Y` to the driver. */
const RIM = { part: "steering-rim" } as const;

/** The hub's radius and how far it stands off the wheel's middle, metres. */
const HUB = { radius: 0.05, back: -0.02, face: 0.008 } as const;

/** The horn pad's radius, its thickness and its room once pressed, metres. */
const PAD = { radius: 0.055, thickness: 0.02, room: 0.002 } as const;

/** The stalk's radius, its distance behind the wheel and its tip, metres. */
const STALK = { radius: 0.007, behind: -0.06, root: 0.018, tip: 0.14 } as const;

/** Length of the stalk's tip that the fingers move, metres. */
const TIP: number = 0.04;

/** The column shroud's width and depth, and its two ends, metres. */
const SHROUD = { width: 0.17, depth: 0.1, from: -0.22, to: -0.1 } as const;

/** The ignition's radius, its place on the shroud and its length, metres. */
const IGNITION = { radius: 0.018, x: -0.06, z: -0.028, length: 0.027 } as const;

/**
 * What a cockpit adds at the steering wheel: a hub with the horn pad, and on
 * the column a turn-signal stalk and a shroud with the ignition: a key's
 * cylinder to turn, or a start button to press in its place.
 */
export function declareCarSteeringFittings(
  start: "key" | "button",
  hornPress: Bind<number>,
  buttonPress: Bind<number>,
): Required<ICarGroup> {
  const starter = start === "key" ? "ignition-cylinder" : "start-button";
  const along = (y: Bind<number>, x: number = 0, z: number = 0) => ({
    ...RIM,
    offset: { x, y, z },
  });
  // Pressed home, the pad's back is off the hub and the button's on the shroud.
  const pad = sum(hornPress, HUB.face + PAD.room);
  const root: Bind<number> =
    start === "key" ? SHROUD.to : sum(buttonPress, SHROUD.to);
  return {
    parts: [
      ...declareBars<CarDimension>([
        {
          id: "steering-hub",
          radius: HUB.radius,
          from: along(HUB.back),
          to: along(HUB.face),
          ...CAR_LOOKS.dark,
        },
        {
          id: "horn-pad",
          radius: PAD.radius,
          from: along(pad),
          to: along(sum(pad, PAD.thickness)),
          ...CAR_LOOKS.dark,
        },
        {
          id: "turn-stalk",
          radius: STALK.radius,
          from: along(STALK.behind, STALK.root),
          to: along(STALK.behind, STALK.tip),
          ...CAR_LOOKS.dark,
        },
        {
          id: starter,
          radius: IGNITION.radius,
          from: along(root, IGNITION.x, IGNITION.z),
          to: along(sum(root, IGNITION.length), IGNITION.x, IGNITION.z),
          ...CAR_LOOKS.metal,
        },
      ]),
      {
        id: "column-shroud",
        shape: {
          type: "strut",
          section: { width: SHROUD.width, depth: SHROUD.depth },
          from: along(SHROUD.from),
          to: along(SHROUD.to),
        },
        ...CAR_LOOKS.dark,
      },
    ],
    connections: [],
    joints: touching([
      {
        id: "hornPad",
        kind: "button",
        at: { part: "horn-pad", align: { y: "max" } },
        carries: ["horn-pad"],
        rides: "wheel",
        travel: hornPress,
      },
      {
        id: "turnSignalStalk",
        kind: "hinge",
        at: along(STALK.behind),
        travel: 10,
        reverse: 10,
        carries: ["turn-stalk"],
        rides: null,
      },
      start === "key"
        ? {
            id: "ignition",
            kind: "knob",
            at: { part: starter, align: { y: "max" } },
            travel: 90,
            carries: [starter],
            rides: null,
            aperture: 2 * IGNITION.radius,
          }
        : {
            id: "startButton",
            kind: "button",
            at: { part: starter, align: { y: "max" } },
            travel: buttonPress,
            carries: [starter],
            rides: null,
          },
    ]),
    sites: [
      {
        id: "turnSignalGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "turn-stalk",
          align: { y: "max" },
          axes: "model",
          offset: { x: -0.5 * TIP },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "precision",
        aperture: 2 * STALK.radius,
        length: TIP,
      },
    ],
  };
}
