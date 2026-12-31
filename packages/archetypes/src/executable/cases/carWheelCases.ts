import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

const WHEELS = ["front-left", "front-right", "rear-left", "rear-right"] as const;

const SUSPENSION = {
  frontLeftSuspension: "travel",
  frontRightSuspension: "travel",
  rearLeftSuspension: "travel",
  rearRightSuspension: "travel",
} as const;

/** What stands round the wheels of every class. */
const BODY = [
  "floor",
  "bumper",
  "front-panel",
  "firewall",
  "engine",
  "bonnet-lid",
  "cowl",
  "wing-front-left",
  "wing-front-right",
  "door-driver",
  "door-frame-driver",
  "door-skin-driver",
  "door-passenger",
  "door-frame-passenger",
  "door-skin-passenger",
  ...WHEELS.flatMap((wheel) => [`wheelhouse-${wheel}`, `wheelhouse-wall-${wheel}`]),
] as const;

/** The doors of a second row. */
const REAR_DOORS = [
  "door-rear-left",
  "door-frame-rear-left",
  "door-skin-rear-left",
  "door-rear-right",
  "door-frame-rear-right",
  "door-skin-rear-right",
] as const;

/** What stands behind the cabin of each class. */
const REAR: Readonly<Record<AutoMovieArchetypeCar.Kind, readonly string[]>> = {
  sedan: [...REAR_DOORS, "boot", "boot-back", "boot-lid", "boot-left", "boot-right"],
  hatchback: [...REAR_DOORS, "boot", "boot-roof", "boot-lid", "boot-left", "boot-right"],
  van: ["bulkhead", "cargo-floor", "side-driver", "side-kerb-rear", "door-sliding", "door-skin-sliding", "sliding-rail"],
  pickup: [...REAR_DOORS, "bed-floor", "bed-left", "bed-right", "cab-back"],
};

/** One car of each class, on the narrowest and the widest room it is offered. */
const CARS = {
  sedan: { kind: "sedan", model: "corolla" },
  hatchback: { kind: "hatchback", model: "civicSport" },
  van: { kind: "van", model: "transitL1", tyre: "r17c" },
  pickup: { kind: "pickup", model: "ranger4x4", tyre: "r18" },
} as const satisfies Record<
  AutoMovieArchetypeCar.Kind,
  Pick<AutoMovieArchetypeCar.IPartParams, "kind" | "model" | "tyre">
>;

const car = (
  kind: AutoMovieArchetypeCar.Kind,
  params: Partial<Record<AutoMovieArchetypeCar.Dimension, number>> = {},
): ReturnType<IArchetypeCase["create"]> =>
  asPartCase("case", AutoMovieArchetypeCar.part(
    {
      ...CAR_INPUTS[kind],
      ...CARS[kind],
      ...params,
    }), { seed: 7 });

/** Every tyre and hub keeps this far from the body round it. */
const clear = (kind: AutoMovieArchetypeCar.Kind, least: number): IArchetypePromise[] =>
  WHEELS.map((wheel) => ({
    name: `the ${wheel} wheel turns free of the ${kind}'s body`,
    read: {
      type: "gap",
      from: [`wheel-${wheel}`, `hub-${wheel}`],
      to: [...BODY, ...REAR[kind]],
    },
    least,
  }));

/** A class's wheels at rest, at full bump and at both steering locks. */
function wheels(kind: AutoMovieArchetypeCar.Kind): Readonly<Record<string, IArchetypeCase>> {
  const load = { sedan: "load", hatchback: "load", van: "cargo", pickup: "inside" }[kind];
  return {
    [`car-${kind}-wheels-at-rest`]: {
      create: () => car(kind),
      promises: [
        ...clear(kind, 0.02),
        ...(["left", "right"] as const).map(
          (side): IArchetypePromise => {
            const edge = { x: side === "left" ? "max" : "min" } as const;
            const hub = { parts: [`hub-front-${side}`], align: edge };
            const wing = { parts: [`wing-front-${side}`], align: edge };
            return {
              name: `the ${side} wheels stand inside the ${kind}'s side`,
              read: {
                type: "distance",
                ...(side === "left" ? { from: hub, to: wing } : { from: wing, to: hub }),
                along: "x",
              },
              equals: { read: { type: "dimension", id: "wheelInset" } },
            };
          },
        ),
        {
          name: "the load lies between the wheelhouses",
          read: {
            type: "distance",
            from: {
              parts: ["wheelhouse-wall-rear-right"],
              align: { x: "max" },
            },
            to: { parts: ["wheelhouse-wall-rear-left"], align: { x: "min" } },
            along: "x",
          },
          equals: { read: { type: "size", site: load, of: "width" } },
          within: 1e-6,
        },
      ],
    },
    [`car-${kind}-wheels-at-full-bump`]: {
      create: () => car(kind),
      state: travelEndState(SUSPENSION),
      promises: clear(kind, 0.02),
    },
    ...Object.fromEntries(
      (["travel", "reverse"] as const).map((lock): [string, IArchetypeCase] => [
        `car-${kind}-wheels-at-${lock === "travel" ? "left" : "right"}-lock`,
        {
          create: () => car(kind),
          state: (model) => {
            const turn = model.affordances.find(({ id }) => id === "wheel")!.travel!;
            return { wheel: lock === "travel" ? turn : -turn };
          },
          promises: clear(kind, 0.01),
        },
      ]),
    ),
  };
}

/** What stands under the lid and behind it, shut and wide open. */
function front(kind: AutoMovieArchetypeCar.Kind): Readonly<Record<string, IArchetypeCase>> {
  const engine: IArchetypePromise = {
    name: "the engine stands free of the body round it",
    read: {
      type: "gap",
      from: ["engine"],
      to: [
        "firewall",
        "cowl",
        "bumper",
        "front-panel",
        "bonnet-lid",
        "wheelhouse-wall-front-left",
        "wheelhouse-wall-front-right",
      ],
    },
    least: 0.03,
  };
  return {
    [`car-${kind}-front-shut`]: {
      create: () => car(kind),
      promises: [
        engine,
        ...(["cowl", "roof"] as const).map(
          (part): IArchetypePromise => ({
            name: `the windscreen meets the ${part}`,
            read: { type: "gap", from: ["windscreen"], to: [part] },
            most: 1e-6,
          }),
        ),
        {
          name: "the firewall closes the room up to the cowl",
          read: { type: "gap", from: ["firewall"], to: ["cowl"] },
          most: 1e-6,
        },
      ],
    },
    [`car-${kind}-bonnet-wide-open`]: {
      create: () => car(kind),
      state: travelEndState({ bonnet: "travel" }),
      promises: [
        engine,
        {
          name: "the raised lid stays off the windscreen",
          read: { type: "gap", from: ["bonnet-lid"], to: ["windscreen"] },
          least: 0.005,
        },
      ],
    },
  };
}

/** The rear doors shut over the arch, and their windows go down inside them. */
function rearDoors(kind: "sedan" | "hatchback" | "pickup"): Readonly<Record<string, IArchetypeCase>> {
  const flank = kind === "pickup" ? "bed" : "boot";
  return {
    [`car-${kind}-rear-doors-over-the-arch`]: {
      create: () => car(kind),
      state: travelEndState({ rearLeftWindow: "travel", rearRightWindow: "travel" }),
      promises: (["left", "right"] as const).flatMap((side): IArchetypePromise[] => [
        {
          name: `the ${side} rear door is as high as from the floor to the belt`,
          read: { type: "extent", parts: [`door-rear-${side}`], along: "y" },
          equals: { read: { type: "extent", parts: ["door-driver"], along: "y" } },
        },
        {
          name: `the ${side} rear window stays off the panel behind its door`,
          read: { type: "gap", from: [`window-rear-${side}`], to: [`${flank}-${side}`] },
          least: 0.005,
        },
        {
          name: `the bench keeps off the ${side} wheelhouse`,
          read: {
            type: "gap",
            from: ["cushion-rear", "backrest-rear"],
            to: [`wheelhouse-rear-${side}`, `wheelhouse-wall-rear-${side}`],
          },
          least: 0.005,
        },
      ]),
    },
  };
}

const faulty = (
  kind: AutoMovieArchetypeCar.Kind,
  params: Parameters<typeof car>[1],
  reason: string,
): IArchetypeCase => ({ create: () => car(kind, params), faults: reason });

/** The wheels of every class inside their wheelhouses, and what has no room. */
export const carWheelCases: Readonly<Record<string, IArchetypeCase>> = {
  ...wheels("sedan"),
  ...wheels("hatchback"),
  ...wheels("van"),
  ...wheels("pickup"),
  ...front("sedan"),
  ...front("hatchback"),
  ...front("van"),
  ...front("pickup"),
  ...rearDoors("sedan"),
  ...rearDoors("hatchback"),
  ...rearDoors("pickup"),
  "car-van-pedals-behind-the-bonnet": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeCar.part(
        {
          ...CAR_INPUTS.van,
          ...CARS.van,
          cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" },
        }), { seed: 7 }),
    state: travelEndState({
      accelerator: "travel",
      brakePedal: "travel",
      clutchPedal: "travel",
    }),
    promises: ["accelerator", "brake", "clutch"].map(
      (pedal): IArchetypePromise => ({
        name: `the pressed ${pedal} stands in the footwell`,
        read: {
          type: "gap",
          from: [`pedal-${pedal}`, `pedal-${pedal}-stem`, `pedal-${pedal}-guide`],
          to: ["firewall", "engine", "cowl", "wheelhouse-front-left", "wheelhouse-wall-front-left"],
        },
        least: 0.02,
      }),
    ),
  },
  "car-front-wheelhouse-shallower-than-its-tyre": faulty(
    "sedan",
    { frontWheelhouse: 0.2 },
    "The front wheelhouse is deeper than its tyre is wide.",
  ),
  "car-rear-wheelhouse-shallower-than-its-tyre": faulty(
    "sedan",
    { rearWheelhouse: 0.2 },
    "The rear wheelhouse is deeper than its tyre is wide.",
  ),
  "car-front-wheel-in-the-bumper": faulty(
    "sedan",
    { frontOverhang: 0.4 },
    "The front wheel arch ends behind the bumper.",
  ),
  "car-front-door-over-the-wheel": faulty(
    "sedan",
    { doorAxle: 0.3 },
    "The front door hangs behind the front wheel arch.",
  ),
  "car-belt-under-the-wheel-arch": faulty(
    "sedan",
    { beltHeight: 0.74 },
    "The belt line lies over the wheel arch.",
  ),
  "car-rear-door-ahead-of-the-arch": faulty(
    "sedan",
    { rearDoorAxle: 0.6 },
    "The rear door ends over the rear wheel arch.",
  ),
  "car-bed-rail-under-the-wheel-arch": faulty(
    "pickup",
    { bedDepth: 0.02 },
    "The bed's rail lies over the wheel arch.",
  ),
  "car-van-door-longer-than-the-wall-behind-it": faulty(
    "van",
    { sideDoorWidth: 1.25 },
    "The sliding door's groove ends ahead of the rear doors.",
  ),
  "car-van-door-lower-than-its-groove": faulty(
    "van",
    { sideDoorHeight: 0.5 },
    "The sliding door's groove lies under the head of its opening.",
  ),
  "car-window-deeper-than-its-door": faulty(
    "sedan",
    { windowHeight: 0.7 },
    "A side window goes down into its door.",
  ),
};
