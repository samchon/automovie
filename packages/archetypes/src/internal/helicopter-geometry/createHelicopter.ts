import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { dressHelicopter } from "../vehicle-detail/dressHelicopter";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { fuselageStation } from "../vehicle-structures/fuselageStation";
import { tieHandledDoors } from "../vehicle-structures/tieHandledDoors";
import { HELICOPTER_BANDS } from "./HELICOPTER_BANDS";
import { HELICOPTER_BUILD } from "./HELICOPTER_BUILD";
import { HELICOPTER_COLORS } from "./HELICOPTER_COLORS";
import { HELICOPTER_SIDES } from "./HELICOPTER_SIDES";
import { HELICOPTER_UNITS } from "./HELICOPTER_UNITS";
import { mainBladeMirror } from "./mainBladeMirror";
import type { HelicopterLength } from "./HelicopterLength";
import { declareHelicopterBlades } from "./declareHelicopterBlades";
import { declareHelicopterCabin } from "./declareHelicopterCabin";

type Dimension = AutoMovieArchetypeHelicopter.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

const LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "Positive airframe measurement in metres.",
};
const RATIO: IAutoMovieModelLimit<Dimension> = {
  ...LENGTH,
  unit: "",
  source: "Positive proportion of the specified airframe dimension.",
};

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** A light helicopter standing on its skids. */
export function createHelicopter(
  params: AutoMovieArchetypeHelicopter.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHelicopter.Affordance, Dimension> {
  const { location, id, sizes, detail, build: stated, colors: painted, ...fixed } = params;
  const build: AutoMovieArchetypeHelicopter.IBuild = {
    ...HELICOPTER_BUILD,
    ...stated,
  };
  const { mainRotor: main, tailRotor: rear } = build;
  const colors = { ...HELICOPTER_COLORS, ...painted };
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const rotor = quantity<Dimension>("rotor");
  const tailRotor = quantity<Dimension>("tailRotor");
  const hubRadius = quantity<Dimension>("hubRadius");
  const skidRadius = quantity<Dimension>("skidRadius");
  const share = (part: Dimension, whole: HelicopterLength): HelicopterLength => ({
    operator: "*",
    left: quantity<Dimension>(part),
    right: whole,
  });

  // The overall length runs from the main rotor's tip ahead of the mast to
  // the tail rotor's tip behind its hub; the hub tops the height.
  const tail = sum<Dimension>(
    difference(scaled(0.5, rotor), length),
    scaled(0.5, tailRotor),
  );
  const nose = share("noseAheadRatio", length);
  const shoulder = difference<Dimension>(
    nose,
    share("shoulderBehindRatio", length),
  );
  const back = scaled<Dimension>(-1, share("cabinBackRatio", length));
  // The engine's bay narrows from the cabin's back to the boom.
  const stern = difference<Dimension>(back, build.engine);
  const floor = share("floorRatio", height);
  const roof = share("roofRatio", height);
  const half = scaled<Dimension>(0.5, quantity<Dimension>("width"));
  const boom = share("boomRatio", height);
  const boomHalf = share("boomHalfRatio", half);
  const boomTip = share("boomTaperRatio", boomHalf);
  const fin = share("finRatio", length);
  /** A height across the cabin, 0 at its floor and 1 at its roof. */
  const across = (ratio: Dimension): HelicopterLength =>
    sum<Dimension>(floor, share(ratio, difference<Dimension>(roof, floor)));
  const tread: HelicopterLength = {
    operator: "*",
    left: { operator: "/", left: quantity<Dimension>("treadRatio"), right: 2 },
    right: quantity<Dimension>("width"),
  };

  const hub: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: { y: difference(height, hubRadius) },
  };
  // On the boom's left, +X.
  const tailHub: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: {
      x: sum(boomTip, quantity("tailHubOffset")),
      y: boom,
      z: tail,
    },
  };
  const beam = (z: HelicopterLength, reach: HelicopterLength) =>
    fuselageStation<Dimension>(
      z,
      difference(boom, reach),
      sum(boom, reach),
      reach,
    );
  const hulls: Bind<IAutoMovieModelElement>[] = [
    {
      // Solid, for the engine and its tanks fill it.
      id: "engine-bay",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation<Dimension>(back, floor, roof, half),
          ...beam(stern, boomHalf),
        ],
      },
      color: colors.body,
    },
    {
      // From the engine to the tail rotor's hub, narrowing.
      id: "tailboom",
      shape: {
        type: "convex",
        points: [...beam(stern, boomHalf), ...beam(tail, boomTip)],
      },
      hollow: build.skin,
      color: colors.body,
    },
    {
      // Above and below the boom's end, clear of the tail rotor's disc.
      id: "fin",
      shape: {
        type: "convex",
        points: [0.5, -0.5].flatMap((side) => {
          const x = scaled<Dimension>(side, quantity<Dimension>("finThickness"));
          return [
            { x, y: scaled<Dimension>(-1, fin), z: 0 },
            { x, y: fin, z: 0 },
            { x, y: 0, z: fin },
          ];
        }),
      },
      color: colors.body,
    },
    {
      id: "rotor-hub",
      shape: { type: "sphere", radius: hubRadius },
      color: colors.trim,
    },
  ];
  const bars: Bind<IBarRow>[] = [
    {
      id: "mast",
      radius: quantity<Dimension>("mastRadius"),
      from: { part: null, offset: { y: roof } },
      to: { part: "rotor-hub" },
      color: colors.trim,
    },
    {
      id: "tail-shaft",
      radius: rear.shaft,
      from: { part: null, offset: { x: boomTip, y: boom, z: tail } },
      to: tailHub,
      color: colors.trim,
    },
    ...SIDES.flatMap(([side, sign]): Bind<IBarRow>[] => {
      const runner = (z: HelicopterLength): Bind<IAutoMovieModelAnchor> => ({
        part: null,
        offset: { x: scaled(sign, tread), y: skidRadius, z },
      });
      return [
        {
          id: `${side}-skid`,
          radius: skidRadius,
          from: runner(difference(nose, share("skidAheadRatio", length))),
          to: runner(back),
          color: colors.trim,
        },
        ...(
          [
            ["front", shoulder],
            ["rear", sum<Dimension>(back, scaled(build.crossTube, skidRadius))],
          ] as const
        ).map(
          ([cross, z]): Bind<IBarRow> => ({
            id: `${side}-${cross}-cross-tube`,
            radius: skidRadius,
            from: runner(z),
            to: { part: null, offset: { x: scaled(sign, half), y: floor, z } },
            color: colors.trim,
          }),
        ),
      ];
    }),
  ];

  const thickness = quantity<Dimension>("bladeThickness");
  const look = {
    thickness,
    trailing: build.trailing,
    thickest: build.thickest,
    color: colors.blades,
  };
  // Blade 0 rests along +X, and its leading edge goes round about +Y.
  const blades = declareHelicopterBlades({
    ...look,
    part: "rotor-blade",
    joint: "mainBlade",
    count: main.blades,
    radius: scaled(0.5, rotor),
    chord: quantity<Dimension>("mainChord"),
    at: { ...hub, turn: { y: 90 } },
    rotor: "mainRotor",
    lever: "rightCollective",
    travel: main.pitch,
  });
  // Blade 0 rests upright, and its leading edge goes round about +X.
  const tailBlades = declareHelicopterBlades({
    ...look,
    part: "tail-blade",
    joint: "tailBlade",
    count: rear.blades,
    radius: scaled(0.5, tailRotor),
    chord: quantity<Dimension>("tailChord"),
    at: { ...tailHub, turn: { x: -90, z: -90 } },
    rotor: "tailRotor",
    lever: "leftPedal",
    travel: rear.left,
    reverse: rear.right,
  });
  const cabin = declareHelicopterCabin({
    build,
    colors,
    back,
    shoulder,
    floor,
    roof,
    half,
    nose: {
      z: nose,
      half: share("noseHalfRatio", half),
      low: across("chinRatio"),
      high: across("noseTopRatio"),
    },
  });
  const seats = SIDES.flatMap(([side]) =>
    (["front", "rear"] as const).map((row) => ({ side, row })),
  );
  const chair = (side: string, row: string): string[] => [
    `${side}-${row}-seat`,
    `${side}-${row}-seat-base`,
    `${side}-${row}-seat-back`,
  ];
  const doors = tieHandledDoors<Dimension>([
    "leftFrontDoor",
    "leftRearDoor",
    "rightFrontDoor",
    "rightRearDoor",
  ]);
  return dressHelicopter({
    type: "model",
    id: id ?? "helicopter",
    location,
    name: "helicopter",
    draw: {
      family: "helicopter",
      units: HELICOPTER_UNITS,
      seed,
      fixed,
      choices: {
        sizes: specimenChoice<Dimension>(sizes, HELICOPTER_BANDS, HELICOPTER_UNITS),
      },
      limits: {
        noseAheadRatio: RATIO,
        shoulderBehindRatio: RATIO,
        cabinBackRatio: RATIO,
        skidAheadRatio: RATIO,
        finRatio: RATIO,
        floorRatio: RATIO,
        roofRatio: RATIO,
        boomRatio: RATIO,
        chinRatio: RATIO,
        noseTopRatio: RATIO,
        noseHalfRatio: RATIO,
        boomHalfRatio: RATIO,
        boomTaperRatio: RATIO,
        treadRatio: RATIO,
        hubRadius: LENGTH,
        mastRadius: LENGTH,
        skidRadius: LENGTH,
        mainChord: LENGTH,
        tailChord: LENGTH,
        bladeThickness: LENGTH,
        tailHubOffset: LENGTH,
        finThickness: LENGTH,
      },
    },
    parts: [
      ...hulls,
      ...cabin.parts,
      ...declareBars<Dimension>(bars),
      blades.part,
      tailBlades.part,
    ],
    repeats: [blades.repeat, tailBlades.repeat],
    groups: [
      mainBladeMirror(
        { name: "mainBlades", value: main.blades, least: 2, reason: "A rotor's blades balance each other." },
        rear.gearing,
      ),
      {
        index: "blade",
        count: { name: "tailBlades", value: rear.blades, least: 2, reason: "A rotor's blades balance each other." },
        each: {
          symmetries: {
            sides: { values: [{ coordinate: { of: "tailBlade{blade}" }, factor: -1, offset: 0 }] },
          },
        },
      },
    ],
    fits: [
      ...(cabin.fits ?? []),
      {
        parts: ["mast", "rotor-hub", blades.part.id],
        depth: {
          operator: "max",
          left: { operator: "max", left: hubRadius, right: quantity<Dimension>("mastRadius") },
          right: scaled(0.5, thickness),
        },
      },
      {
        parts: ["tail-shaft", tailBlades.part.id],
        depth: { operator: "max", left: rear.shaft, right: scaled(0.5, thickness) },
      },
      {
        parts: ["fin", "tailboom"],
        depth: scaled(0.5, quantity<Dimension>("finThickness")),
      },
      ...SIDES.map(([side]) => ({
        parts: [
          `${side}-skid`,
          `${side}-front-cross-tube`,
          `${side}-rear-cross-tube`,
          `cabin-${side}`,
          "cabin-floor",
        ],
        depth: skidRadius,
      })),
    ],
    connections: [
      { parent: hub, child: { part: "rotor-hub" } },
      {
        parent: { part: null, offset: { y: boom, z: tail } },
        child: { part: "fin" },
      },
      ...cabin.connections,
      blades.connection,
      tailBlades.connection,
    ],
    relations: [
      // A seat fits between its door, its neighbour, the row behind and the roof.
      ...seats.map(({ side, row }) => ({
        type: "apart" as const,
        things: chair(side, row),
        from: [
          `cabin-${side}`,
          `${side}-${row}-door`,
          `${side}-${row}-door-pull`,
          "cabin-roof",
          "cabin-back",
          ...(side === "left" ? chair("right", row) : []),
          ...(row === "front" ? chair(side, "rear") : []),
        ],
      })),
      // The controls clear seats, nose and console at either end of their ways.
      {
        type: "apart",
        things: [
          "cyclic",
          "cyclic-bar",
          "left-cyclic-grip",
          "right-cyclic-grip",
          "left-collective",
          "left-collective-grip",
          "right-collective",
          "right-collective-grip",
        ],
        from: [...chair("left", "front"), ...chair("right", "front"), "console"],
      },
      {
        type: "apart",
        things: SIDES.flatMap(([side]) => [
          `${side}-seat-left-pedal`,
          `${side}-seat-right-pedal`,
        ]),
        from: ["nose-shell", "nose-plate", "nose-pane", "windshield", "console"],
      },
    ],
    joints: [
      {
        id: "mainRotor",
        kind: "hinge",
        endless: true,
        at: hub,
        carries: ["rotor-hub"],
        rides: null,
      },
      {
        // One gearbox drives both, so a state names the main rotor alone.
        id: "tailRotor",
        kind: "hinge",
        endless: true,
        at: {
          ...tailHub,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["tail-shaft"],
        rides: null,
      },
      ...cabin.joints,
    ],
    sites: touching(cabin.sites),
    rig: {
      channels: doors.channels,
      symmetries: sidesAlike(
        HELICOPTER_SIDES.pairs,
        "x",
        HELICOPTER_SIDES.opposed.map((of) => ({ of })),
      ),
      couplings: [
        ...(doors.couplings ?? []),
        geared<Dimension>("tailRotor", "mainRotor", rear.gearing),
        ...cabin.couplings,
      ],
    },
    physics: { mass: quantity<Dimension>("mass"), material: "aluminium" },
  }, detail, {
    back, stern, tail, floor, roof, half, boom, boomHalf, boomTip, fin,
    blades: main.blades,
    cabin: cabin.drawings!,
  });
}
