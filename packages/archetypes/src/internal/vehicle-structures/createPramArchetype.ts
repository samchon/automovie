import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressPram } from "../vehicle-detail/dressPram";
import { AXLE } from "./AXLE";
import type { IBarRow } from "./IBarRow";
import { PRAM_BANDS } from "./PRAM_BANDS";
import { PRAM_BUILD } from "./PRAM_BUILD";
import { PRAM_COLORS } from "./PRAM_COLORS";
import { PRAM_REFERENCE } from "./PRAM_REFERENCE";
import { PRAM_UNITS } from "./PRAM_UNITS";
import { UPRIGHT } from "./UPRIGHT";
import { declareBars } from "./declareBars";
import { declarePramHood } from "./declarePramHood";
import { declareSpokedWheel } from "./declareSpokedWheel";
import { declareTrayWalls } from "./declareTrayWalls";

type Dim = AutoMovieArchetypePram.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;
type Bar = Bind<IBarRow>;

const POSITIVE_LENGTH: IAutoMovieModelLimit<Dim> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Pram bassinet or push-bar measurement in metres.",
};

/** Two sides, left at +X. */
const SIDES = [
  { side: "Left", edge: "max", sign: 1, swivel: "frontLeftSwivel" },
  { side: "Right", edge: "min", sign: -1, swivel: "frontRightSwivel" },
] as const;

/** Two ends, front at +Z. */
const ENDS = [
  { end: "front", edge: "max", sign: 1 },
  { end: "back", edge: "min", sign: -1 },
] as const;

/**
 * A bassinet on a four-wheeled chassis, pushed by a bar at its back. Its front
 * wheels trail behind upright pins and turn to follow it, unless they are fixed.
 *
 * Along the way of the pram each wheel rolls on its radius and each swivel turns
 * its wheel behind the pin. The pressed pedal holds both rear wheels where they stand.
 */
export function createPramArchetype(
  { detail, ...params }: AutoMovieArchetypePram.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePram.Affordance, Dim> {
  const { brake } = params;
  const colors = { ...PRAM_COLORS, ...params.colors };
  const build = { ...PRAM_BUILD, ...params.build };
  const free: boolean = params.frontWheels !== "fixed";
  const width = quantity<Dim>("width");
  const depth = quantity<Dim>("depth");
  const floor = quantity<Dim>("floor");
  const reach = quantity<Dim>("reach");
  const grip = quantity<Dim>("grip");
  const wall = quantity<Dim>("wall");
  const thickness = quantity<Dim>("wheelWidth");

  const frontRadius: Bind<number> = scaled(
    0.5,
    quantity<Dim>("frontWheelDiameter"),
  );
  const rearRadius: Bind<number> = scaled(
    0.5,
    quantity<Dim>("rearWheelDiameter"),
  );
  const gripRadius: Bind<number> = scaled(0.5, grip);
  // The whole length runs from the push bar's back over its reach, the bassinet
  // and the front wheels, whose axle lies under the bassinet's front.
  const bed: Bind<number> = difference(
    difference(quantity<Dim>("length"), reach),
    sum(frontRadius, gripRadius),
  );
  const ahead: Bind<number> = scaled(0.5, bed);
  const behind: Bind<number> = difference(scaled(-0.5, bed), reach);
  // The bassinet's outside, as wide as between the wheels.
  const across: Bind<number> = difference(width, scaled(2, thickness));
  // From one leg's middle to the other's, each beside its wheel.
  const barLength: Bind<number> = difference(
    across,
    sum(grip, scaled<never>(2, build.beside)),
  );
  const middle: Bind<number> = scaled(0.5, difference(width, thickness));
  // A trailing wheel's crown passes over it to the pin it turns about.
  const crown: Bind<number> = sum(
    scaled(2, frontRadius),
    sum(build.beside, gripRadius),
  );
  const pin: Bind<number> = sum(ahead, quantity<Dim>("castorTrail"));
  const head: Bind<number> = sum(crown, scaled(build.head, gripRadius));
  const cloth = { color: colors.cloth, density: MATERIAL_DENSITIES.foamRubber };
  const walls = declareTrayWalls<Dim>({
    floor: "bassinet",
    width: across,
    depth: bed,
    rise: difference(depth, floor),
    wall,
    finish: cloth,
  });
  const hood = declarePramHood(params.hood, across, colors.hood);
  const wheels = ENDS.flatMap(({ end, sign: along }) =>
    SIDES.map(({ side, sign, swivel }) => {
      const radius = end === "front" ? frontRadius : rearRadius;
      const at = {
        part: null,
        offset: { x: scaled(sign, middle), y: radius, z: scaled(along, ahead) },
        ...AXLE,
      };
      return {
        id: `${end}${side}` as const,
        at,
        radius,
        rides: end === "front" && free ? swivel : null,
        wheel: declareSpokedWheel<Dim>({
          id: `${end}${side}Wheel`,
          at,
          radius,
          build: {
            width: thickness,
            tyre: quantity<Dim>("tyreDepth"),
            rim: quantity<Dim>("wheelRim"),
            hub: sum(gripRadius, build.hub),
            hubLength: thickness,
            axle: gripRadius,
            spoke: scaled(0.5, quantity<Dim>("spokeDiameter")),
            spokes: params.spokes ?? 8,
          },
          finish: {
            tyre: {
              color: colors.tyres,
              density: MATERIAL_DENSITIES.rubber,
              surface: "rubber",
            },
            rim: { color: colors.wheels, density: MATERIAL_DENSITIES.nylon },
            spoke: { color: colors.wheels, density: MATERIAL_DENSITIES.nylon },
          },
        }),
      };
    }),
  );
  const bar = (
    id: string,
    from: Bar["from"],
    to: Bar["to"],
    color: string = colors.frame,
  ): Bar => ({
    id,
    radius: gripRadius,
    from,
    to,
    density: MATERIAL_DENSITIES.aluminium,
    color,
  });
  const point = (x: Bind<number>, y: Bind<number>, z: Bind<number>) => ({
    part: null,
    offset: { x, y, z },
  });
  return dressPram({
    type: "model",
    location: params.location,
    id: params.id ?? "pram",
    name: "pram",
    draw: withReference<Dim>(
      {
        family: "pram",
        units: PRAM_UNITS,
        seed,
        fixed: params,
        choices: { size: specimenChoice<Dim>(params.size, PRAM_BANDS, PRAM_UNITS) },
        limits: {
          wheelWidth: { ...POSITIVE_LENGTH, source: "Measure a wheel's thickness with its tyre." },
          clearance: { ...POSITIVE_LENGTH, source: "Bassinet clearance above rear wheels." },
          depth: { ...POSITIVE_LENGTH, source: "Bassinet depth." },
          floor: {
            ...POSITIVE_LENGTH,
            maximum: "depth",
            open: "both",
            source: "Bassinet floor height inside depth.",
          },
          reach: {
            ...POSITIVE_LENGTH,
            maximum: "length",
            open: "both",
            source: "Push-bar reach behind the bassinet.",
          },
          grip: { ...POSITIVE_LENGTH, source: "Push-bar diameter." },
        },
        constraints: [
          {
            terms: { length: 1, reach: -1, frontWheelDiameter: -0.5, grip: -0.5, wall: -2 },
            minimum: 0,
            reason: "Bassinet interior must leave positive length ahead of the push bar.",
          },
          {
            terms: { width: 1, wheelWidth: -2, wall: -2 },
            minimum: 0,
            reason: "The bassinet's interior lies between the wheels.",
          },
          {
            terms: { width: 1, wheelWidth: -2, grip: -1 },
            minimum: scaled<never>(2, build.beside),
            reason: "The push bar runs from one of its rods to the other.",
          },
          {
            terms: { reach: 1, grip: 0.5, rearWheelDiameter: -0.5 },
            minimum: 0,
            reason: "The rear wheels stand under the push bar's reach.",
          },
          ...(["frontWheelDiameter", "rearWheelDiameter"] as const).map((
            wheel,
          ) => ({
            terms: { [wheel]: 0.5, tyreDepth: -1, wheelRim: -1, grip: -0.5 },
            minimum: build.hub,
            reason: "A wheel's spokes reach from its hub to its rim.",
          })),
          ...(free
            ? [
                {
                  terms: {
                    rearWheelDiameter: 1, clearance: 1, frontWheelDiameter: -1, grip: -2,
                  },
                  minimum: build.beside,
                  reason: "The front wheels turn about their pins under the bassinet.",
                },
              ]
            : []),
        ],
      },
      PRAM_REFERENCE,
    ),
    parts: [
      ...wheels.flatMap(({ wheel }) => wheel.parts),
      {
        // The floor, whose top is the bed.
        id: "bassinet",
        shape: { type: "box", width: across, height: floor, depth: bed },
        ...cloth,
      },
      ...walls.parts,
      ...hood.parts,
      ...declareBars<Dim>([
        ...ENDS.filter(({ end }) => end === "back" || !free).map(({ end }) =>
          bar(`${end}Axle`, { part: `${end}RightWheel` }, { part: `${end}LeftWheel` }),
        ),
        // A leg stands on each axle inside its wheel, or on the pin over a wheel
        // that turns, under the corner of the bassinet.
        ...ENDS.flatMap(({ end, edge, sign }) =>
          SIDES.map(({ side, edge: outer, sign: outward }) =>
            bar(
              `${end}${side}Leg`,
              end === "front" && free
                ? point(scaled(outward, middle), head, pin)
                : {
                    part: `${end}Axle`,
                    axes: "model",
                    offset: { x: scaled(scaled<never>(0.5, outward), barLength) },
                  },
              {
                part: "bassinet",
                align: { x: outer, y: "min", z: edge },
                offset: { x: scaled(-outward, wall), z: scaled(-sign, wall) },
              },
            ),
          ),
        ),
        // One arm inside each front wheel carries its axle and turns with it.
        ...(free
          ? SIDES.flatMap(({ side, sign }): Bar[] => {
              const inside = scaled(scaled<never>(0.5, sign), barLength);
              const over = scaled(sign, middle);
              return [
                bar(`front${side}Stub`, point(inside, frontRadius, ahead), point(over, frontRadius, ahead)),
                bar(`front${side}Arm`, point(inside, frontRadius, ahead), point(inside, crown, ahead)),
                bar(`front${side}Crown`, point(inside, crown, ahead), point(over, crown, pin)),
                bar(`front${side}Pin`, point(over, crown, pin), point(over, head, pin)),
              ];
            })
          : []),
        ...(
          [
            ["leftPushRod", "leftWall", "min", 1],
            ["rightPushRod", "rightWall", "max", -1],
          ] as const
        ).map(([rod, on, inner, side]) =>
          bar(
            rod,
            { part: on, align: { x: inner, y: "max", z: "min" } },
            point(scaled(scaled<never>(0.5, side), barLength), quantity<Dim>("handleHeight"), behind),
          ),
        ),
        bar(
          "bar",
          { part: "rightPushRod", align: { y: "max" } },
          { part: "leftPushRod", align: { y: "max" } },
          colors.handle,
        ),
      ]),
      ...(brake === undefined
        ? []
        : [
            {
              id: "brakeLever",
              shape: {
                type: "box" as const,
                width: brake.pedalWidth,
                height: build.pedal,
                depth: brake.pedalLength,
              },
              color: colors.handle,
              density: MATERIAL_DENSITIES.nylon,
            },
          ]),
    ],
    repeats: wheels.flatMap(({ wheel }) => wheel.repeats),
    // The tubes of the frame meet in their axes, and the push bar's rods in the tub's walls.
    fits: [
      ...wheels.flatMap(({ wheel }) => wheel.fits),
      {
        parts: ["bar", "leftPushRod", "rightPushRod", "leftWall", "rightWall", "backWall"],
        depth: gripRadius,
      },
      ...ENDS.map(({ end }) => ({
        parts: [
          "bassinet",
          ...(end === "back" || !free ? [`${end}Axle`] : []),
          ...SIDES.map(({ side }) => `${end}${side}Leg`),
        ],
        depth: gripRadius,
      })),
      ...(free
        ? SIDES.map(({ side }) => ({
            parts: ["Leg", "Pin", "Crown", "Arm", "Stub"].map((part) => `front${side}${part}`),
            depth: gripRadius,
          }))
        : []),
    ],
    connections: [
      ...(brake === undefined
        ? []
        : [
            {
              // The pedal reaches back from the middle of the rear axle.
              parent: {
                part: "backAxle",
                ...UPRIGHT,
                offset: { z: scaled(-1, gripRadius) },
              },
              child: { part: "brakeLever", align: { z: "max" as const } },
            },
          ]),
      {
        parent: {
          part: null,
          offset: { y: sum(quantity<Dim>("rearWheelDiameter"), quantity<Dim>("clearance")) },
        },
        child: { part: "bassinet", align: { y: "min" } },
      },
      ...walls.connections,
      ...wheels.flatMap(({ wheel }) => wheel.connections),
      ...hood.connections,
    ],
    joints: [
      ...wheels.map(({ id, at, radius, rides, wheel }) => ({
        id: `${id}Spin` as const,
        kind: "hinge" as const,
        at,
        travel: 360,
        rollingRadius: radius,
        ...(brake !== undefined && id.startsWith("back")
          ? {}
          : { strength: FREE_AXLE }),
        carries: wheel.moving,
        rides,
      })),
      ...(free
        ? SIDES.map(({ side, sign, swivel }) => ({
            id: swivel,
            kind: "hinge" as const,
            endless: true as const,
            at: {
              ...point(scaled(sign, middle), crown, pin),
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
            },

            carries: [
              `front${side}Stub`, `front${side}Arm`, `front${side}Crown`, `front${side}Pin`,
            ],
            rides: null,
          }))
        : []),
      ...hood.joints,
      ...(brake === undefined
        ? []
        : [
            {
              id: "brake" as const,
              kind: "hinge" as const,
              // Turned about the axle, the pedal's free end goes down.
              at: {
                part: "backAxle",
                axes: "model" as const,
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 0, z: -1 },
                },
              },
              travel: brake.travel,
              carries: ["brakeLever"],
              rides: null,
            },
          ]),
    ],
    sites: touching([
      ...(brake === undefined
        ? []
        : [
            {
              id: "brakePedal",
              at: {
                part: "brakeLever",
                align: { y: "max" },
              },
              width: brake.pedalWidth,
              depth: brake.pedalLength,
            } as const,
          ]),
      {
        // Beside the middle, where a brake's pedal stands.
        id: "axleStep",
        at: {
          part: "backAxle",
          ...UPRIGHT,
          offset: { x: scaled(0.25, barLength), y: gripRadius },
        },
      },
      {
        id: "grip",
        symmetry: "round",
        at: { part: "bar", ...UPRIGHT },
        aperture: grip,
        length: barLength,
      },
      {
        id: "bassinet",
        at: { part: "bassinet", align: { y: "max" } },
        width: difference(across, scaled(2, wall)),
        depth: difference(bed, scaled(2, wall)),
      },
    ]),
    relations: free
      ? [
          {
            // Whichever way each front wheel has turned.
            type: "apart",
            things: ["frontLeftWheel", "frontRightWheel"],
            from: [
              "bassinet", "backLeftWheel", "backRightWheel", "frontLeftLeg", "frontRightLeg",
              "backLeftLeg", "backRightLeg",
            ],
          },
          { type: "apart", things: ["frontLeftWheel"], from: ["frontRightWheel"] },
        ]
      : [],
    rig: {
      symmetries: sidesAlike([
        ["frontLeftSpin", "frontRightSpin"],
        ["backLeftSpin", "backRightSpin"],
        ...(free ? [["frontLeftSwivel", "frontRightSwivel"] as const] : []),
      ], "x", free ? [{ of: "frontLeftSwivel" }, { of: "frontRightSwivel" }] : []),
      couplings: [
        ...hood.couplings,
        ...(brake === undefined
          ? []
          : ["backLeftSpin", "backRightSpin"].map((spin) => ({
              type: "latch" as const,
              id: `${spin}Brake`,
              locked: { of: spin },
              by: { of: "brake" },
              free: { least: 0, most: scaled<never>(build.hold, brake.travel) },
            }))),
      ],
    },
    physics: { mass: quantity<Dim>("mass"), material: "composite", acoustic: "metal" },
  }, detail);
}
