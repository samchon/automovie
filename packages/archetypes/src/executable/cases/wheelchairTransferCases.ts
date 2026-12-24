import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

const FILE = "src/executable/cases/wheelchairTransferCases.ts";
const SIDES = ["left", "right"] as const;

/** A self-propelled chair with every transfer fitting. */
const chair = (): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeWheelchair.create(
    {
      location: { file: FILE, line: 12, column: 3 },
      kind: "selfPropelled",
      model: "ergo3-410-7",
      wheelLocks: true,
      swingAwayFootplates: true,
      removableArmrests: true,
    },
    1,
  );

/** A transport chair, whose small tyres stand far below the seat. */
const transport = (): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeWheelchair.create(
    {
      location: { file: FILE, line: 25, column: 3 },
      kind: "transport",
      model: "sErgo115-400-7",
      wheelLocks: true,
      swingAwayFootplates: true,
      removableArmrests: true,
    },
    1,
  );

/** The clear way between a lock's shoe and the tyre it presses. */
const shoeGap = (side: (typeof SIDES)[number]) =>
  ({
    type: "gap",
    from: [`lock-shoe-${side}`],
    to: [`wheel-${side}`],
  }) as const;

/** A locked shoe bears on its tyre, and its lever clears what stands round it. */
const locked = (side: (typeof SIDES)[number]): IArchetypePromise[] => [
  travelPromise(`${side}WheelLock`),
  {
    name: `the locked ${side} shoe bears on its tyre`,
    read: shoeGap(side),
    most: 0.0005,
  },
  {
    name: `the locked ${side} lever clears the hanger and the seat`,
    read: {
      type: "gap",
      from: [`lock-lever-${side}`, `lock-grip-${side}`],
      to: [`hanger-${side}`, `post-${side}-front`, `crown-${side}`, "seat"],
    },
    least: 0.02,
  },
];

/** The fittings that let a sitter move across to a bed or a car seat. */
export const wheelchairTransferCases: Readonly<Record<string, IArchetypeCase>> = {
  "wheelchair-transfer": {
    create: chair,
    promises: SIDES.flatMap((side): IArchetypePromise[] => [
      {
        name: `the free ${side} shoe stands clear of its tyre`,
        read: shoeGap(side),
        least: 0.025,
      },
      {
        name: `the ${side} lever's sleeve has room for a hand beside the seat`,
        read: {
          type: "gap",
          from: [`lock-grip-${side}`],
          to: ["seat", `arm-post-${side}-front`, `wheel-${side}`],
        },
        least: 0.02,
      },
      {
        name: `the ${side} armrest's collars rest on their sockets`,
        read: {
          type: "gap",
          from: [`arm-collar-${side}-front`],
          to: [`arm-socket-${side}-front`],
        },
        most: 1e-6,
      },
    ]),
  },
  "wheelchair-locked": {
    create: chair,
    state: travelEndState({
      leftWheelLock: "travel",
      rightWheelLock: "travel",
    }),
    promises: SIDES.flatMap(locked),
  },
  "wheelchair-transport-locked": {
    create: transport,
    state: travelEndState({
      leftWheelLock: "travel",
      rightWheelLock: "travel",
    }),
    promises: SIDES.flatMap(locked),
  },
  "wheelchair-footplates-away": {
    create: chair,
    state: travelEndState({
      leftWheelLock: "travel",
      rightWheelLock: "travel",
      footplateHingeLeft: "travel",
      footplateHingeRight: "travel",
    }),
    promises: [
      {
        name: "the feet have the seat's whole width between the footplates",
        read: {
          type: "distance",
          from: { parts: ["footplate-right"], align: { x: "max" } },
          to: { parts: ["footplate-left"], align: { x: "min" } },
          along: "x",
        },
        least: { read: { type: "dimension", id: "seatWidth" } },
      },
      ...SIDES.map(
        (side): IArchetypePromise => ({
          name: `the swung ${side} footplate clears the wheels and the lock`,
          read: {
            type: "gap",
            from: [`footplate-${side}`, `hanger-${side}`],
            to: [
              `wheel-${side}`,
              `castor-${side}`,
              `lock-lever-${side}`,
              `lock-grip-${side}`,
              `lock-bracket-${side}`,
            ],
          },
          least: 0.01,
        }),
      ),
    ],
  },
  "wheelchair-armrests-off": {
    create: chair,
    state: travelEndState({
      leftArmRelease: "travel",
      rightArmRelease: "travel",
    }),
    promises: SIDES.flatMap((side) =>
      (["rear", "front"] as const).map(
        (end): IArchetypePromise => ({
          name: `the ${side} armrest's ${end} post has left its socket`,
          read: {
            type: "distance",
            from: {
              parts: [`arm-socket-${side}-${end}`],
              align: { y: "max" },
            },
            to: { parts: [`arm-post-${side}-${end}`], align: { y: "min" } },
            along: "y",
          },
          equals: 0.02,
        }),
      ),
    ),
  },
  "wheelchair-lock-past-the-tyre": {
    create: chair,
    state: { leftWheelLock: 45 },
    refused: true,
  },
  "wheelchair-armrest-past-its-stop": {
    create: chair,
    state: { leftArmRelease: 0.2 },
    refused: true,
  },
};
