import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { touching } from "../contact-surfaces/touching";
import { stroked } from "../rig-ties/stroked";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { fuselageStation } from "../vehicle-structures/fuselageStation";
import { AIRCRAFT_BANDS } from "./AIRCRAFT_BANDS";
import { AIRCRAFT_BUILD } from "./AIRCRAFT_BUILD";
import { AIRCRAFT_COLORS } from "./AIRCRAFT_COLORS";
import { AIRCRAFT_UNITS } from "./AIRCRAFT_UNITS";
import { tieHandledDoors } from "../vehicle-structures/tieHandledDoors";
import { declareAircraftCabin } from "./declareAircraftCabin";
import { declareAircraftSurfaces } from "./declareAircraftSurfaces";

type Bind<Value> = IAutoMovieModelDeclaration.IBind<
  Value,
  AutoMovieArchetypeAircraft.Dimension
>;

const LENGTH: IAutoMovieModelLimit<AutoMovieArchetypeAircraft.Dimension> = {
  required: true,
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "Positive airframe measurement in metres.",
};
const RATIO: IAutoMovieModelLimit<AutoMovieArchetypeAircraft.Dimension> = {
  ...LENGTH,
  unit: "",
  source: "Positive proportion of the specified airframe dimension.",
};

/** A high-wing light aircraft standing on its gear. */
export function createAircraft(
  params: AutoMovieArchetypeAircraft.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAircraft.Affordance,
  AutoMovieArchetypeAircraft.Dimension
> {
  const { location, id, sizes, build: stated, colors: painted, ...fixed } = params;
  const build: AutoMovieArchetypeAircraft.IBuild = {
    ...AIRCRAFT_BUILD,
    ...stated,
  };
  const colors = { ...AIRCRAFT_COLORS, ...painted };
  const { propeller: airscrew, wheelbase } = build;
  const length = { dimension: "length" } as const;
  const span = { dimension: "span" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const form = {
    spinnerAheadRatio: { dimension: "spinnerAheadRatio" },
    firewallAheadRatio: { dimension: "firewallAheadRatio" },
    wingLeadAheadRatio: { dimension: "wingLeadAheadRatio" },
    fuselageBottomRatio: { dimension: "fuselageBottomRatio" },
    roofRatio: { dimension: "roofRatio" },
    tailBottomRatio: { dimension: "tailBottomRatio" },
    tailTopRatio: { dimension: "tailTopRatio" },
    fuselageWidthRatio: { dimension: "fuselageWidthRatio" },
    tailHalfWidthRatio: { dimension: "tailHalfWidthRatio" },
    cowlHalfWidthRatio: { dimension: "cowlHalfWidthRatio" },
    cowlHalfHeight: { dimension: "cowlHalfHeight" },
    wingThicknessRatio: { dimension: "wingThicknessRatio" },
    strutChordRatio: { dimension: "strutChordRatio" },
    strutRootRatio: { dimension: "strutRootRatio" },
    strutReachRatio: { dimension: "strutReachRatio" },
    strutRadius: { dimension: "strutRadius" },
    tailplaneSpanRatio: { dimension: "tailplaneSpanRatio" },
    tailplaneChordRatio: { dimension: "tailplaneChordRatio" },
    tailplaneThicknessRatio: { dimension: "tailplaneThicknessRatio" },
    finRootRatio: { dimension: "finRootRatio" },
    finTipRatio: { dimension: "finTipRatio" },
    finThickness: { dimension: "finThickness" },
    trackRatio: { dimension: "trackRatio" },
    mainTyreRadius: { dimension: "mainTyreRadius" },
    noseTyreRadius: { dimension: "noseTyreRadius" },
    tyreWidth: { dimension: "tyreWidth" },
    gearLegRadius: { dimension: "gearLegRadius" },
    spinnerRadius: { dimension: "spinnerRadius" },
    bladeChord: { dimension: "bladeChord" },
    bladeThickness: { dimension: "bladeThickness" },
  } as const;
  // Stations along +Z from the main axle: the spinner's tip, the propeller's
  // plane, the firewall, the wing's leading and trailing edges and the tail.
  const tip: Bind<number> = {
    operator: "*",
    left: form.spinnerAheadRatio,
    right: length,
  };
  const propeller: Bind<number> = {
    operator: "-",
    left: tip,
    right: form.spinnerRadius,
  };
  const firewall: Bind<number> = {
    operator: "*",
    left: form.firewallAheadRatio,
    right: length,
  };
  const chord = { dimension: "chord" } as const;
  const lead: Bind<number> = {
    operator: "*",
    left: form.wingLeadAheadRatio,
    right: length,
  };
  const trail: Bind<number> = { operator: "-", left: lead, right: chord };
  const tail: Bind<number> = { operator: "-", left: tip, right: length };

  // Heights: the propeller's axis clears the ground by the POH's clearance
  // with a blade straight down.
  const axis: number = airscrew.clearance + airscrew.diameter / 2;
  const bottom: Bind<number> = {
    operator: "*",
    left: form.fuselageBottomRatio,
    right: height,
  };
  const roof: Bind<number> = {
    operator: "*",
    left: form.roofRatio,
    right: height,
  };
  const cowl: Bind<number> = {
    operator: "+",
    left: axis,
    right: form.cowlHalfHeight,
  };
  const chin: Bind<number> = {
    operator: "-",
    left: axis,
    right: form.cowlHalfHeight,
  };
  const half: Bind<number> = {
    operator: "*",
    left: { operator: "/", left: form.fuselageWidthRatio, right: 2 },
    right: span,
  };
  const tailTop: Bind<number> = {
    operator: "*",
    left: form.tailTopRatio,
    right: height,
  };
  // The strut's station, its chord share back from the wing's leading edge.
  const strut: Bind<number> = {
    operator: "-",
    left: lead,
    right: { operator: "*", left: form.strutChordRatio, right: chord },
  };
  // The fin stands from the tail's top up to the overall height.
  const fin: Bind<number> = { operator: "-", left: height, right: tailTop };
  // The strut's root above the cabin's floor and its reach along the wing.
  const root: Bind<number> = {
    operator: "*",
    left: form.strutRootRatio,
    right: { operator: "-", left: roof, right: bottom },
  };

  const hulls: Bind<IAutoMovieModelElement>[] = [
    {
      // From the firewall to the spinner, narrowing round the axis.
      id: "cowling",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(firewall, bottom, cowl, half),
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(propeller, chin, cowl, { operator: "*", left: form.cowlHalfWidthRatio, right: half }),
        ],
      },
      color: colors.body,
    },
    {
      // From the cabin's back to the tail, its floor rising.
      id: "tailcone",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(trail, bottom, roof, half),
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(
            tail,
            { operator: "*", left: form.tailBottomRatio, right: height },
            tailTop,
            { operator: "*", left: form.tailHalfWidthRatio, right: half },
          ),
        ],
      },
      color: colors.body,
    },
    {
      id: "spinner",
      shape: { type: "sphere", radius: form.spinnerRadius },
      color: colors.spinner,
    },
  ];
  const boxes: Bind<IBoxRow>[] = [
    // The two-bladed propeller rests with its blades upright.
    ...(
      [
        ["upper-blade", "min"],
        ["lower-blade", "max"],
      ] as const
    ).map(
      ([blade, root]): Bind<IBoxRow> => ({
        id: blade,
        size: [form.bladeChord, airscrew.diameter / 2, form.bladeThickness],
        on: { part: "spinner" },
        by: { y: root },
        color: colors.blades,
      }),
    ),
  ];
  const halfSpan: Bind<number> = { operator: "*", left: 0.5, right: span };
  const reach: Bind<number> = {
    operator: "*",
    left: form.strutReachRatio,
    right: halfSpan,
  };
  const halfTrack: Bind<number> = {
    operator: "*",
    left: form.trackRatio,
    right: halfSpan,
  };
  const halfTyre: Bind<number> = {
    operator: "*",
    left: 0.5,
    right: form.tyreWidth,
  };
  const inner: Bind<number> = {
    operator: "-",
    left: halfTrack,
    right: halfTyre,
  };
  const outer: Bind<number> = {
    operator: "+",
    left: halfTrack,
    right: halfTyre,
  };
  const bars: Bind<IBarRow>[] = [
    ...SIDES.flatMap(([side, sign]): Bind<IBarRow>[] => [
      {
        id: `${side}-strut`,
        radius: form.strutRadius,
        from: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: half },
            y: { operator: "+", left: bottom, right: root },
            z: strut,
          },
        },
        to: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: reach },
            y: roof,
            z: strut,
          },
        },
        color: colors.struts,
      },
      {
        id: `${side}-gear-leg`,
        radius: form.gearLegRadius,
        from: {
          part: null,
          offset: { x: { operator: "*", left: sign, right: half }, y: bottom },
        },
        to: { part: `${side}-wheel`, align: { y: "min" } },
        color: colors.struts,
      },
      {
        id: `${side}-wheel`,
        radius: form.mainTyreRadius,
        from: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: inner },
            y: form.mainTyreRadius,
          },
        },
        to: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: outer },
            y: form.mainTyreRadius,
          },
        },
        color: colors.tyres,
      },
    ]),
    {
      id: "nose-gear-leg",
      radius: form.gearLegRadius,
      // From the cowling's sloping floor over the nose gear.
      from: {
        part: "cowling",
        cast: {
          from: { part: null, offset: { y: axis, z: wheelbase } },
          toward: { x: 0, y: -1, z: 0 },
          stop: "exit",
        },
      },
      to: { part: "nose-wheel" },
      color: colors.struts,
    },
    {
      id: "nose-wheel",
      radius: form.noseTyreRadius,
      from: {
        part: null,
        offset: { x: { operator: "*", left: -1, right: halfTyre }, y: form.noseTyreRadius, z: wheelbase },
      },
      to: {
        part: null,
        offset: { x: halfTyre, y: form.noseTyreRadius, z: wheelbase },
      },
      color: colors.tyres,
    },
  ];
  const hub: Bind<IAutoMovieModelConnection["parent"]> = {
    part: null,
    offset: { y: axis, z: propeller },
  };
  const placed = declareBoxes<AutoMovieArchetypeAircraft.Dimension>(boxes);
  const cabin = declareAircraftCabin({
    build,
    colors,
    firewall,
    lead,
    trail,
    strut,
    bottom,
    roof,
    cowl,
    half,
  });
  const surfaces = declareAircraftSurfaces({
    build,
    color: colors.body,
    roof,
    trail,
    tail,
    tailTop,
    fin,
  });
  const doors = tieHandledDoors<AutoMovieArchetypeAircraft.Dimension>(["leftDoor", "rightDoor"]);
  return {
    type: "model",
    id: id ?? "aircraft",
    location,
    name: "aircraft",
    draw: {
      family: "aircraft",
      units: AIRCRAFT_UNITS,
      seed,
      fixed,
      choices: {
        sizes: specimenChoice<AutoMovieArchetypeAircraft.Dimension>(
          sizes,
          AIRCRAFT_BANDS,
          AIRCRAFT_UNITS,
        ),
      },
      laws: {
        chord: { operator: "/", left: { dimension: "wingArea" }, right: span },
      },
      limits: {
        spinnerAheadRatio: RATIO,
        firewallAheadRatio: RATIO,
        wingLeadAheadRatio: RATIO,
        fuselageBottomRatio: RATIO,
        roofRatio: RATIO,
        tailBottomRatio: RATIO,
        tailTopRatio: RATIO,
        fuselageWidthRatio: RATIO,
        tailHalfWidthRatio: RATIO,
        cowlHalfWidthRatio: RATIO,
        cowlHalfHeight: LENGTH,
        wingThicknessRatio: RATIO,
        strutChordRatio: RATIO,
        strutRootRatio: RATIO,
        strutReachRatio: RATIO,
        strutRadius: LENGTH,
        tailplaneSpanRatio: RATIO,
        tailplaneChordRatio: RATIO,
        tailplaneThicknessRatio: RATIO,
        finRootRatio: RATIO,
        finTipRatio: RATIO,
        finThickness: LENGTH,
        trackRatio: RATIO,
        mainTyreRadius: LENGTH,
        noseTyreRadius: LENGTH,
        tyreWidth: LENGTH,
        gearLegRadius: LENGTH,
        spinnerRadius: LENGTH,
        bladeChord: LENGTH,
        bladeThickness: LENGTH,
      },
    },
    parts: [...hulls, ...cabin.parts, ...surfaces.parts, ...placed.parts, ...declareBars<AutoMovieArchetypeAircraft.Dimension>(bars)],
    fits: [
      ...(cabin.fits ?? []),
      ...(surfaces.fits ?? []),
      {
        parts: ["spinner", "upper-blade", "lower-blade"],
        depth: form.spinnerRadius,
      },
      ...SIDES.flatMap(([side]) => [
        {
          parts: [`${side}-strut`, `cabin-${side}`, "wing"],
          depth: form.strutRadius,
        },
        {
          parts: [`${side}-gear-leg`, "cabin-floor", `cabin-${side}`, `${side}-wheel`],
          depth: form.gearLegRadius,
        },
      ]),
      {
        parts: ["nose-gear-leg", "cowling"],
        depth: form.gearLegRadius,
      },
      {
        parts: ["nose-gear-leg", "nose-wheel"],
        depth: {
          operator: "max",
          left: form.noseTyreRadius,
          right: form.gearLegRadius,
        },
      },
    ],
    connections: [
      { parent: hub, child: { part: "spinner" } },
      ...placed.connections,
      ...cabin.connections,
      ...surfaces.connections,
    ],
    // A clearance is read at rest and at the ends of each joint, not on the way
    // between them.
    relations: [
      ...SIDES.map(([side]) => ({
        type: "apart" as const,
        things: [`${side}-door`, `${side}-door-handle`],
        from: [`${side}-strut`],
      })),
      // A seat fits between its door, the other seat, the roof and the tailcone.
      ...SIDES.map(([side]) => ({
        type: "apart" as const,
        things: [`${side}-seat`, `${side}-seat-base`, `${side}-seat-back`],
        from: [
          `cabin-${side}`,
          `${side}-door`,
          `${side}-door-pull`,
          "cabin-roof",
          "tailcone",
        ],
      })),
      {
        type: "apart",
        things: ["left-seat", "left-seat-back"],
        from: ["right-seat", "right-seat-back"],
      },
      // A pedal pushed to its stop does not reach the solid nose.
      {
        type: "apart",
        things: SIDES.flatMap(([side]) => [
          `${side}-seat-left-pedal`,
          `${side}-seat-right-pedal`,
        ]),
        from: ["cowling"],
      },
    ],
    joints: [
      {
        id: "propeller",
        kind: "hinge",
        endless: true,
        at: { ...hub, facing: { out: { x: 0, y: 0, z: 1 } } },
        carries: ["spinner", "upper-blade", "lower-blade"],
      },
      ...cabin.joints,
      ...surfaces.joints,
      ...SIDES.map(([side, sign]) => ({
        id: `${side}Wheel` as const,
        kind: "hinge" as const,
        endless: true as const,
        at: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: halfTrack } as const,
            y: form.mainTyreRadius,
          },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        rollingRadius: form.mainTyreRadius,
        carries: [`${side}-wheel`],
        rides: null,
      })),
      {
        // The pedals steer it: the left one toward the left.
        id: "noseSteer",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: form.noseTyreRadius, z: wheelbase },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: build.steer,
        reverse: build.steer,
        carries: ["nose-gear-leg"],
        rides: null,
      },
      {
        id: "noseWheel",
        kind: "hinge",
        endless: true,
        at: {
          part: null,
          offset: { y: form.noseTyreRadius, z: wheelbase },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        rollingRadius: form.noseTyreRadius,
        strength: FREE_AXLE,
        carries: ["nose-wheel"],
        rides: "noseSteer",
      },
    ],
    sites: touching([...cabin.sites, ...surfaces.sites]),
    rig: {
      channels: doors.channels,
      couplings: [
        ...(doors.couplings ?? []),
        ...cabin.couplings,
        ...surfaces.couplings,
        stroked<AutoMovieArchetypeAircraft.Dimension>("noseSteer", "leftPedal"),
      ],
    },
    physics: { mass, material: "aluminium" },
  };
}

/** The two sides, left at +X. */
const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;
