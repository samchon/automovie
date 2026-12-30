import { scaled } from "../authored-measures/scaled";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { larger } from "../authored-measures/larger";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The wheel's frame: `+X` to its left, `+Z` up its face, `+Y` to the driver. */
const RIM = { part: "steering-rim" } as const;

/**
 * What a cockpit adds at the steering wheel: a hub with the horn pad, and on
 * the column a turn-signal stalk and a shroud with the ignition: a key's
 * cylinder to turn, or a start button to press in its place.
 */
export function declareCarSteeringFittings(
  l: ICarLayout,
  start: "key" | "button",
): Required<Omit<ICarGroup, "couplings">> {
  const { horn, stalk, shroud, ignition } = l.build;
  const { hornPress, buttonPress } = l.d;
  const starter = start === "key" ? "ignition-cylinder" : "start-button";
  const along = (y: Bind<number>, x: number = 0, z: number = 0) => ({
    ...RIM,
    offset: { x, y, z },
  });
  // Pressed home, the pad's back is off the hub and the button's on the shroud.
  const pad = sum(hornPress, sum<never>(horn.face, horn.room));
  const root: Bind<number> =
    start === "key" ? scaled<never>(-1, shroud.near) : sum(buttonPress, scaled<never>(-1, shroud.near));
  return {
    parts: [
      ...declareBars<CarDimension>([
        {
          id: "steering-hub",
          radius: horn.hub,
          from: along(scaled<never>(-1, horn.back)),
          to: along(horn.face),
          ...l.looks.dark,
        },
        {
          id: "horn-pad",
          radius: horn.pad,
          from: along(pad),
          to: along(sum(pad, horn.thickness)),
          ...l.looks.dark,
        },
        {
          id: "turn-stalk",
          radius: stalk.radius,
          from: along(scaled<never>(-1, stalk.behind), stalk.root),
          to: along(scaled<never>(-1, stalk.behind), stalk.tip),
          ...l.looks.dark,
        },
        {
          id: starter,
          radius: ignition.radius,
          from: along(root, ignition.x, ignition.z),
          to: along(sum(root, ignition.length), ignition.x, ignition.z),
          ...l.looks.metal,
        },
      ]),
      {
        id: "column-shroud",
        shape: {
          type: "strut",
          section: { width: shroud.width, depth: shroud.depth },
          from: along(scaled<never>(-1, shroud.far)),
          to: along(scaled<never>(-1, shroud.near)),
        },
        ...l.looks.dark,
      },
    ],
    fits: [
      {
        parts: ["steering-hub", "steering-spoke", "steering-column"],
        depth: larger(scaled<never>(0.5, sum<never>(horn.back, horn.face)), horn.back),
      },
      {
        parts: ["column-shroud", "steering-column", "turn-stalk"],
        depth: smaller(scaled<never>(0.5, shroud.width), scaled<never>(0.5, shroud.depth)),
      },
    ],
    connections: [],
    joints: touching([
      {
        id: "hornPad",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: { part: "horn-pad", align: { y: "max" } },
        carries: ["horn-pad"],
        rides: "wheel",
        travel: hornPress,
      },
      {
        id: "turnSignalStalk",
        kind: "hinge",
        at: along(scaled<never>(-1, stalk.behind)),
        travel: stalk.swing,
        reverse: stalk.swing,
        carries: ["turn-stalk"],
        rides: null,
      },
      start === "key"
        ? {
            id: "ignition",
            kind: "hinge",
            at: { part: starter, align: { y: "max" } },
            travel: ignition.turn,
            carries: [starter],
            rides: null,
            aperture: scaled<never>(2, ignition.radius),
          }
        : {
            id: "startButton",
            kind: "slider",
            axis: PRESSED,
            label: "button",
            at: { part: starter, align: { y: "max" } },
            travel: buttonPress,
            carries: [starter],
            rides: null,
          },
    ]),
    sites: [
      {
        id: "turnSignalGrip",
        symmetry: "round",
        at: {
          part: "turn-stalk",
          align: { y: "max" },
          axes: "model",
          offset: { x: scaled<never>(-0.5, stalk.grip) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: scaled<never>(2, stalk.radius),
        length: stalk.grip,
      },
    ],
  };
}
