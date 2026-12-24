import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

const FILE = "src/executable/cases/carCockpitCases.ts";

/** A sedan with a manual cockpit, which has every control. */
const sedan = (): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeCar.create(
    {
      location: { file: FILE, line: 12, column: 3 },
      ...CAR_INPUTS.sedan,
      kind: "sedan",
      model: "corolla",
      cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" },
    },
    7,
  );

/** A van's cab, whose belts hang on its bulkhead. */
const van = (): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeCar.create(
    {
      location: { file: FILE, line: 25, column: 3 },
      ...CAR_INPUTS.van,
      kind: "van",
      model: "transitL1",
      cockpit: { transmission: "automatic", start: "key", parkingBrake: "lever" },
    },
    7,
  );

/** A pickup driven from the right, whose rear belts hang on its cab's back. */
const pickup = (): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeCar.create(
    {
      location: { file: FILE, line: 38, column: 3 },
      ...CAR_INPUTS.pickup,
      kind: "pickup",
      model: "ranger4x2",
      drive: "right",
      cockpit: { transmission: "automatic", start: "key", parkingBrake: "lever" },
    },
    7,
  );

/** What holds each belt stays on the body, free of the seat and the door. */
const belts = (
  seats: Readonly<Record<string, string>>,
): IArchetypePromise[] =>
  Object.entries(seats).flatMap(([belt, seat]): IArchetypePromise[] => {
    // The sites write a belt's name in one word.
    const id: string = belt.replace(/-(\w)/, (_, letter: string) =>
      letter.toUpperCase(),
    );
    const held = ["reel", "guide", "anchor"].map(
      (part) => `belt-${part}-${belt}`,
    );
    return [
    {
      name: `the ${belt} belt hangs beside its seat, not through it`,
      read: {
        type: "gap",
        from: held,
        to: [`backrest-${seat}`, `cushion-${seat}`],
      },
      least: 0.02,
    },
    {
      name: `the ${belt} belt hangs clear of its door`,
      read: {
        type: "gap",
        from: held,
        to: [`door-${belt}`],
      },
      least: 0.02,
    },
    {
      name: `the stowed ${belt} webbing has a free way past the seat and door`,
      read: {
        type: "crossings",
        from: { site: `${id}SeatbeltAnchor` },
        to: { site: `${id}SeatbeltTongue` },
        parts: [`backrest-${seat}`, `cushion-${seat}`, `door-${belt}`],
      },
      equals: 0,
    },
    {
      name: `the ${belt} buckle opens above its cushion`,
      read: {
        type: "distance",
        from: { parts: [`cushion-${seat}`], align: { y: "max" } },
        to: { parts: [`belt-buckle-${belt}`], align: { y: "max" } },
        along: "y",
      },
      least: 0.04,
    },
    {
      name: `the ${belt} buckle is open where the tongue goes in`,
      read: {
        type: "crossings",
        from: { site: `${id}SeatbeltBuckle`, offset: { y: 0.02 } },
        to: { site: `${id}SeatbeltBuckle`, offset: { y: -0.02 } },
        parts: [`belt-buckle-${belt}`, `belt-button-${belt}`],
      },
      equals: 0,
    },
    ...[-0.5, 0.5].flatMap((across) =>
      [-0.5, 0.5].map((along): IArchetypePromise => {
        const x: number = across * AutoMovieArchetypeSeatbeltTongue.REFERENCE.thickness;
        const z: number = along * AutoMovieArchetypeSeatbeltTongue.REFERENCE.bladeWidth;
        return {
          name: `the reference tongue's edge at ${x}, ${z} goes into the ${belt} buckle to its shoulder`,
          read: {
            type: "crossings",
            from: { site: `${id}SeatbeltBuckle`, offset: { x, y: 0.02, z } },
            to: {
              site: `${id}SeatbeltBuckle`,
              offset: { x, y: -AutoMovieArchetypeSeatbeltTongue.REFERENCE.bladeLength, z },
            },
            parts: [`belt-buckle-${belt}`, `belt-button-${belt}`],
          },
          equals: 0,
        };
      }),
    ),
  ];
  });

/** Every control of the manual cockpit, which the ends of travel hold for. */
const CONTROLS = [
  "accelerator",
  "brakePedal",
  "clutchPedal",
  "hornPad",
  "ignition",
  "turnSignalStalk",
  "gearSelector",
  "parkingBrake",
  "driverDoor",
  "passengerDoor",
  "driverInteriorDoorLatch",
  "passengerInteriorDoorLatch",
] as const;

const PEDALS = ["pedal-accelerator", "pedal-brake", "pedal-clutch"] as const;

/** The gear lever and the parking brake never meet over the console. */
const LEVERS_CLEAR: IArchetypePromise = {
  name: "the gear lever and the parking brake stay clear of each other",
  read: {
    type: "gap",
    from: ["gear-knob", "gear-lever"],
    to: ["parking-lever", "parking-grip"],
  },
  least: 0.03,
};

/** The turning stalk keeps finger room behind the rim. */
const STALK_CLEAR: IArchetypePromise = {
  name: "the stalk stays clear of the rim, the hub and the shroud",
  read: {
    type: "gap",
    from: ["turn-stalk"],
    to: ["steering-rim", "steering-hub", "column-shroud"],
  },
  least: 0.02,
};

/** Each stem's foot at the end of its travel is still inside what guides it. */
const GUIDED: readonly IArchetypePromise[] = [
  ...PEDALS.map(
    (pedal): IArchetypePromise => ({
      name: `the pressed ${pedal}'s stem stays off its stay`,
      read: { type: "gap", from: [`${pedal}-stem`], to: [`${pedal}-stay`] },
      least: 0.001,
    }),
  ),
  ...PEDALS.map(
    (pedal): IArchetypePromise => ({
      name: `the pressed ${pedal} stays off its guide's mouth`,
      read: { type: "gap", from: [pedal], to: [`${pedal}-guide`] },
      least: 0.05,
    }),
  ),
  {
    name: "the pulled latch's stem is still in its cup",
    read: {
      type: "distance",
      from: { parts: ["door-latch-cup-passenger"], align: { x: "max" } },
      to: { parts: ["door-latch-stem-passenger"], align: { x: "min" } },
      along: "x",
    },
    most: -0.005,
  },
];

/** Cars with a whole cockpit at rest and at both ends of every travel. */
export const carCockpitCases: Readonly<Record<string, IArchetypeCase>> = {
  "car-cockpit-manual": {
    create: sedan,
    promises: [
      LEVERS_CLEAR,
      STALK_CLEAR,
      ...belts({
        driver: "driver",
        passenger: "passenger",
        "rear-left": "rear",
        "rear-right": "rear",
      }),
      {
        name: "the two rim grips stand a steering diameter apart",
        read: {
          type: "distance",
          from: { site: "leftSteeringGrip" },
          to: { site: "rightSteeringGrip" },
        },
        equals: { read: { type: "dimension", id: "steeringDiameter" } },
      },
      {
        name: "the gear knob stands above the console",
        read: { type: "gap", from: ["gear-knob"], to: ["console"] },
        least: 0.1,
      },
      {
        name: "a hand has room under the parking brake's sleeve",
        read: { type: "gap", from: ["parking-grip"], to: ["console"] },
        least: 0.025,
      },
      {
        name: "the parking brake's grip runs forward",
        read: {
          type: "angle",
          from: { site: "parkingBrakeGrip", axis: "x" },
          to: "z",
        },
        most: 45,
      },
      {
        name: "the fingers have room behind the inside latch",
        read: {
          type: "gap",
          from: ["door-latch-driver"],
          to: ["door-driver"],
        },
        least: 0.03,
      },
      {
        name: "the rear-view mirror is above the driver's seat",
        read: {
          type: "distance",
          from: { site: "driverSeat" },
          to: { site: "rearviewMirror" },
          along: "y",
        },
        least: 0.5,
      },
      {
        name: "the rear-view mirror hangs from the roof",
        read: { type: "gap", from: ["mirror-stem"], to: ["roof"] },
        most: 1e-6,
      },
      ...(["rearviewMirror", "driverSideMirror"] as const).map(
        (mirror): IArchetypePromise => ({
          name: `${mirror} looks back`,
          read: { type: "angle", from: { site: mirror, axis: "y" }, to: "z" },
          equals: 180,
        }),
      ),
      {
        name: "the brake pedal lies left of the accelerator",
        read: {
          type: "distance",
          from: { site: "accelerator" },
          to: { site: "brakePedal" },
          along: "x",
        },
        least: 0.1,
      },
    ],
  },
  "car-cockpit-travel-ends": {
    create: sedan,
    state: travelEndState(
      Object.fromEntries(CONTROLS.map((control) => [control, "travel"])),
    ),
    promises: [
      ...CONTROLS.map((control) => travelPromise(control)),
      LEVERS_CLEAR,
      STALK_CLEAR,
      {
        name: "the pressed horn pad does not reach the hub",
        read: {
          type: "gap",
          from: ["horn-pad"],
          to: ["steering-hub", "steering-spoke"],
        },
        least: 0.001,
      },
      {
        name: "the depressed pedals stay above the floor",
        read: {
          type: "gap",
          from: PEDALS.flatMap((pedal) => [pedal, `${pedal}-stem`]),
          to: [
            "floor",
            "firewall",
            "engine",
            "wheelhouse-front-left",
            "wheelhouse-wall-front-left",
          ],
        },
        least: 0.02,
      },
      ...(["driver", "passenger"] as const).map(
        (door): IArchetypePromise => ({
          name: `the ${door}'s mirror clears the body with its door wide open`,
          read: {
            type: "gap",
            from: [`door-mirror-${door}`],
            to: [
              "engine",
              "windscreen",
              "bonnet-lid",
              "wing-front-left",
              "wing-front-right",
              "wheel-front-left",
              "wheel-front-right",
            ],
          },
          least: 0.02,
        }),
      ),
    ],
  },
  "car-cockpit-long-travels": {
    create: () =>
      AutoMovieArchetypeCar.create(
        {
          location: { file: FILE, line: 12, column: 3 },
          ...CAR_INPUTS.sedan,
          kind: "sedan",
          model: "corolla",
          cockpit: { transmission: "manual", start: "button", parkingBrake: "lever" },
          pedalTravel: 0.08,
          latchPull: 0.035,
          hornPress: 0.012,
          buttonPress: 0.006,
          gearSwing: 20,
          parkingSwing: 40,
        },
        7,
      ),
    state: travelEndState({
      accelerator: "travel",
      brakePedal: "travel",
      clutchPedal: "travel",
      passengerInteriorDoorLatch: "travel",
      hornPad: "travel",
      startButton: "travel",
      gearSelector: "travel",
      parkingBrake: "travel",
    }),
    promises: [
      ...GUIDED,
      LEVERS_CLEAR,
      {
        name: "the pressed horn pad does not reach the hub",
        read: { type: "gap", from: ["horn-pad"], to: ["steering-hub", "steering-spoke"] },
        least: 0.001,
      },
    ],
  },
  "car-cockpit-reverse-ends": {
    create: sedan,
    state: travelEndState({
      gearSelector: "reverse",
      turnSignalStalk: "reverse",
      parkingBrake: "travel",
      driverSeatBack: "travel",
    }),
    promises: [
      travelPromise("gearSelector", "reverse"),
      travelPromise("turnSignalStalk", "reverse"),
      LEVERS_CLEAR,
      STALK_CLEAR,
      ...belts({ driver: "driver" }),
    ],
  },
  "car-cockpit-van": {
    create: van,
    promises: belts({ driver: "driver", passenger: "passenger" }),
  },
  "car-cockpit-pickup": {
    create: pickup,
    promises: [
      ...belts({
        driver: "driver",
        passenger: "passenger",
        "rear-left": "rear",
        "rear-right": "rear",
      }),
      {
        name: "the driver sits on the right",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "driverSeatbeltAnchor" },
          along: "x",
        },
        most: -0.5,
      },
    ],
  },
  "car-cockpit-buttons-pressed": {
    create: () =>
      AutoMovieArchetypeCar.create(
        {
          location: { file: FILE, line: 12, column: 3 },
          ...CAR_INPUTS.sedan,
          kind: "sedan",
          model: "corolla",
          cockpit: {
            transmission: "automatic",
            start: "button",
            parkingBrake: "button",
          },
        },
        7,
      ),
    state: travelEndState({
      startButton: "travel",
      parkingBrakeButton: "travel",
      driverSeatbeltRelease: "travel",
    }),
    promises: [
      travelPromise("startButton"),
      travelPromise("parkingBrakeButton"),
      travelPromise("driverSeatbeltRelease"),
    ],
  },
  "car-parking-brake-past-its-stop": {
    create: sedan,
    state: { parkingBrake: 31 },
    faults: true,
  },
};
