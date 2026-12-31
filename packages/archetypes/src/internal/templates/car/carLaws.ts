import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { CAR_BODY_REFERENCE, CAR_READINGS, type REAR_DOOR_UNITS } from "./carConstants";
import type { CarDimension, DeepPartial, ICarBody, ICarBuild, ICarTraits } from "./types";

type Expression = IAutoMovieModelDeclaration.IExpression<string>;
type LawDimension = CarDimension | keyof typeof REAR_DOOR_UNITS;
type Laws = NonNullable<IAutoMovieModelDraw<LawDimension>["laws"]>;

/** Recursively merge plain object records while keeping arrays and primitives as leaves. */
export function mergeBuild<T extends object>(base: T, patch: DeepPartial<T> | undefined): T {
  if (patch === undefined) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const prev = out[key];
    if (
      typeof prev === "object" &&
      prev !== null &&
      !Array.isArray(prev) &&
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
    ) {
      out[key] = mergeBuild(prev, value as DeepPartial<typeof prev>);
    } else {
      out[key] = value;
    }
  }
  return out as T;
}

/** Derive structural traits shared across body layout, laws and symmetries. */
export function traitCarBody(body: ICarBody): ICarTraits {
  const { rows, rear } = body;
  return {
    rows,
    rear,
    parted: rear === "room" || rear === "bed",
    sliding: body.rear === "room" && body.slidingDoor,
    passes: rows === 2 && rear !== "room",
  };
}

/** Default body and cabin dimensions for the car's traits. */
export function referCarBody(
  { rows, rear, parted, sliding }: ICarTraits,
): Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>> {
  const { floorHeight, ...shared } = CAR_BODY_REFERENCE;
  return {
    ...shared,
    ...(sliding ? {} : { floorHeight }),
    ...(rear === "bed" ? {} : { beltHeight: AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.rocker, CAR_READINGS.belt]) }),
    ...(rows === 2 || !parted ? { frontDoor: CAR_READINGS.doorSpan } : {}),
    ...(parted ? {} : { pillarSeat: CAR_READINGS.pillarSeat }),
    ...(rows === 1
      ? {}
      : parted
        ? {
            rowPitch: AutoMovieArchetypeMeasure.sum<never>([
              AutoMovieArchetypeMeasure.difference<never>(
                AutoMovieArchetypeMeasure.difference<never>(CAR_READINGS.rearDoor, CAR_READINGS.rearSeat),
                CAR_READINGS.doorSpan,
              ),
              CAR_READINGS.pillarSeat,
            ]),
          }
        : { rearSeatPillar: CAR_READINGS.rearSeat }),
  };
}

/** Symbolic laws governing the pickup bed front and rear-door wheel-arch cut. */
export function rearDoorLaws(traits: ICarTraits, build: ICarBuild): Laws {
  const bed: Laws = traits.rear === "bed" ? {
    bedFront: AutoMovieArchetypeMeasure.sum<LawDimension>([
      AutoMovieArchetypeMeasure.difference<LawDimension>(
        AutoMovieArchetypeMeasure.sum<LawDimension>([
          AutoMovieArchetypeMeasure.quantity("wheelbase"),
          AutoMovieArchetypeMeasure.quantity("frontOverhang"),
        ]),
        AutoMovieArchetypeMeasure.quantity("length"),
      ),
      AutoMovieArchetypeMeasure.sum<LawDimension>([
        AutoMovieArchetypeMeasure.quantity("bedLength"),
        build.sheet.rear,
      ]),
    ]),
    beltHeight: AutoMovieArchetypeMeasure.sum<LawDimension>([
      AutoMovieArchetypeMeasure.quantity("bedFloor"),
      AutoMovieArchetypeMeasure.quantity("bedDepth"),
    ]),
  } : {};
  if (!traits.passes) return bed;
  const { gap } = build.door;
  const at = (where: "sill" | "corner" | "belt", height: LawDimension): Laws => {
    const rise = `${where}Rise` as const;
    const projection = `${where}Projection` as const;
    const remainder = `${where}Remainder` as const;
    return {
      [rise]: AutoMovieArchetypeMeasure.difference<LawDimension>(
        AutoMovieArchetypeMeasure.quantity(height),
        AutoMovieArchetypeMeasure.quantity("archHeight"),
      ),
      [projection]: { type: "projection", length: rise, angle: "rearDoorCut", axis: "across" },
      [remainder]: AutoMovieArchetypeMeasure.difference<LawDimension>(
        AutoMovieArchetypeMeasure.quantity("lipRadius"),
        AutoMovieArchetypeMeasure.quantity(projection),
      ),
      [`${where}Ahead`]: { type: "incline", projection: remainder, angle: "rearDoorCut", axis: "along" },
    };
  };
  return {
    ...bed,
    wheelRadius: AutoMovieArchetypeMeasure.product<LawDimension>([0.5, AutoMovieArchetypeMeasure.quantity("wheelDiameter")]),
    lipRadius: AutoMovieArchetypeMeasure.sum<LawDimension>([
      AutoMovieArchetypeMeasure.quantity("wheelRadius"),
      AutoMovieArchetypeMeasure.quantity("wheelClearance"),
      build.sheet.lip,
    ]),
    archHeight: AutoMovieArchetypeMeasure.greatest<LawDimension>([
      AutoMovieArchetypeMeasure.sum<LawDimension>([
        AutoMovieArchetypeMeasure.quantity("wheelRadius"),
        AutoMovieArchetypeMeasure.quantity("bumpTravel"),
      ]),
      AutoMovieArchetypeMeasure.sum<LawDimension>([
        AutoMovieArchetypeMeasure.quantity("floorHeight"),
        build.sheet.liner,
      ]),
    ]),
    jambAhead: traits.parted
      ? AutoMovieArchetypeMeasure.sum<LawDimension>([
          AutoMovieArchetypeMeasure.quantity("bedFront"),
          build.sheet.partition,
        ])
      : AutoMovieArchetypeMeasure.product<LawDimension>([1, AutoMovieArchetypeMeasure.quantity("rearDoorAxle")]),
    jambProjection: { type: "projection", length: "jambAhead", angle: "rearDoorCut", axis: "along" },
    jambRemainder: AutoMovieArchetypeMeasure.difference<LawDimension>(
      AutoMovieArchetypeMeasure.quantity("lipRadius"),
      AutoMovieArchetypeMeasure.quantity("jambProjection"),
    ),
    jambRise: { type: "incline", projection: "jambRemainder", angle: "rearDoorCut", axis: "across" },
    cutHeight: AutoMovieArchetypeMeasure.greatest<LawDimension>([
      AutoMovieArchetypeMeasure.sum<LawDimension>([AutoMovieArchetypeMeasure.quantity("floorHeight"), gap]),
      AutoMovieArchetypeMeasure.least<LawDimension>([
        AutoMovieArchetypeMeasure.sum<LawDimension>([
          AutoMovieArchetypeMeasure.quantity("archHeight"),
          AutoMovieArchetypeMeasure.quantity("jambRise"),
        ]),
        AutoMovieArchetypeMeasure.difference<LawDimension>(AutoMovieArchetypeMeasure.quantity("beltHeight"), gap),
      ]),
    ]),
    ...at("sill", "floorHeight"),
    ...at("corner", "cutHeight"),
    ...at("belt", "beltHeight"),
  };
}

/** Ackermann steering coupling formula for one front wheel from steering wheel `wheel`. */
export function steerWheel(props: {
  readonly id: string;
  readonly ratio: Expression;
  readonly wheelbase: Expression;
  readonly offset: Expression;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingFormula, string> {
  const { id, ratio, wheelbase, offset } = props;
  const middle = { type: "tan", of: { type: "/", left: "leader", right: ratio } } as const;
  return {
    type: "formula",
    id: `${id}Steering`,
    leader: { of: "wheel" },
    follower: { of: id },
    within: 0.005,
    value: {
      type: "atan",
      of: {
        type: "/",
        left: middle,
        right: {
          type: "-",
          left: 1,
          right: { type: "*", left: { type: "/", left: offset, right: wheelbase }, right: middle },
        },
      },
    },
  };
}

/** Endpoint steering angles matching {@link steerWheel} at the two axle locks. */
export function steeringRange(
  lock: Expression,
  wheelbase: Expression,
  offset: Expression,
): readonly [Expression, Expression] {
  const tangent = AutoMovieArchetypeMeasure.tan(lock);
  const correction = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.ratio(offset, wheelbase),
    tangent,
  ]);
  return [
    AutoMovieArchetypeMeasure.atan(
      AutoMovieArchetypeMeasure.ratio(
        AutoMovieArchetypeMeasure.product([-1, tangent]),
        AutoMovieArchetypeMeasure.sum([1, correction]),
      ),
    ),
    AutoMovieArchetypeMeasure.atan(
      AutoMovieArchetypeMeasure.ratio(
        tangent,
        AutoMovieArchetypeMeasure.difference(1, correction),
      ),
    ),
  ];
}

/** Hold `shut` at 0 while every listed release coordinate rests within `[0, freed]`. */
export function shutUntilAny(
  shut: string,
  releases: readonly { readonly by: string; readonly freed?: Expression }[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCoupling, string> {
  return {
    type: "sum",
    id: `${shut}Catch`,
    terms: [{ coordinate: { of: shut }, factor: 1 }],
    range: { least: 0, most: 0 },
    while: [
      { coordinate: { of: shut }, range: { least: 0, most: 0 } },
      ...releases.map(({ by, freed = 0 }) => ({
        coordinate: { of: by },
        range: { least: 0, most: freed },
      })),
    ],
  };
}

/** Mirrored site/control pairs across X for the car's traits and cockpit option. */
export function carSidePairs(
  body: ICarTraits,
  equipped: boolean,
): readonly (readonly [string, string])[] {
  const fittings = [
    "Door",
    "DoorRelease",
    "DoorGrip",
    "Window",
    "WindowMouth",
    "Aperture",
    ...(equipped
      ? [
          "InteriorDoorLatch",
          "SeatbeltAnchor",
          "SeatbeltLowerAnchor",
          "SeatbeltTongue",
          "SeatbeltBuckle",
          "SeatbeltRelease",
        ]
      : []),
  ];
  return [
    ["driverSeat", "passengerSeat"],
    ...(equipped ? [["driverSideMirror", "passengerSideMirror"] as const] : []),
    ...fittings.flatMap((name) => [
      [`driver${name}`, `passenger${name}`] as const,
      ...(body.rows === 2 ? [[`rearLeft${name}`, `rearRight${name}`] as const] : []),
    ]),
    ...(body.rows === 2 ? [["rearLeftSillEdge", "rearRightSillEdge"] as const] : []),
    ...(body.rear === "room"
      ? ["Door", "DoorGrip", "DoorRelease"].map((name) => [`cargoLeft${name}`, `cargoRight${name}`] as const)
      : []),
    ["indicatorLeft", "indicatorRight"],
    ["frontLeftSpin", "frontRightSpin"],
    ["rearLeftSpin", "rearRightSpin"],
    ["frontLeftWheel", "frontRightWheel"],
    ["frontLeftSuspension", "frontRightSuspension"],
    ["rearLeftSuspension", "rearRightSuspension"],
  ];
}
