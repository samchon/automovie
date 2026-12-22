import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { fuselageStation } from "../vehicle-structures/fuselageStation";
import { AIRCRAFT_BANDS } from "./AIRCRAFT_BANDS";
import { AIRCRAFT_UNITS } from "./AIRCRAFT_UNITS";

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
  const tip: Bind<number> = { operator: "*", left: form.spinnerAheadRatio, right: length };
  const propeller: Bind<number> = { operator: "-", left: tip, right: form.spinnerRadius };
  const firewall: Bind<number> = { operator: "*", left: form.firewallAheadRatio, right: length };
  const chord = { dimension: "chord" } as const;
  const lead: Bind<number> = { operator: "*", left: form.wingLeadAheadRatio, right: length };
  const trail: Bind<number> = { operator: "-", left: lead, right: chord };
  const tail: Bind<number> = { operator: "-", left: tip, right: length };

  // Heights: the propeller's axis clears the ground by the POH's clearance
  // with a blade straight down.
  const axis: number = PROPELLER_CLEARANCE + PROPELLER_DIAMETER / 2;
  const bottom: Bind<number> = { operator: "*", left: form.fuselageBottomRatio, right: height };
  const roof: Bind<number> = { operator: "*", left: form.roofRatio, right: height };
  const cowl: Bind<number> = { operator: "+", left: axis, right: form.cowlHalfHeight };
  const chin: Bind<number> = { operator: "-", left: axis, right: form.cowlHalfHeight };
  const half: Bind<number> = { operator: "*", left: { operator: "/", left: form.fuselageWidthRatio, right: 2 }, right: span };
  const tailTop: Bind<number> = { operator: "*", left: form.tailTopRatio, right: height };
  const tailplane: Bind<number> = { operator: "*", left: form.tailplaneChordRatio, right: length };
  const strut: Bind<number> = { operator: "*", left: { operator: "-", left: 1, right: form.strutChordRatio }, right: chord };
  // The fin stands from the tail's top up to the overall height.
  const fin: Bind<number> = { operator: "-", left: height, right: tailTop };
  // The strut's root above the cabin's floor and its reach along the wing.
  const root: Bind<number> = { operator: "*", left: form.strutRootRatio, right: { operator: "-", left: roof, right: bottom } };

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
      color: BODY,
    },
    {
      // To the wing's trailing edge; the windshield rises from the cowling's
      // top to the roof at the wing's leading edge.
      id: "cabin",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(firewall, bottom, cowl, half),
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(lead, bottom, roof, half),
          ...fuselageStation<AutoMovieArchetypeAircraft.Dimension>(trail, bottom, roof, half),
        ],
      },
      color: BODY,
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
      color: BODY,
    },
    {
      // Its leading edge sweeps back to its tip at the overall height.
      id: "fin",
      shape: {
        type: "convex",
        points: [0.5, -0.5].flatMap((side) => {
          const x: Bind<number> = { operator: "*", left: side, right: form.finThickness };
          return [
            { x, y: 0, z: 0 },
            { x, y: 0, z: { operator: "*", left: form.finRootRatio, right: length } as const },
            { x, y: fin, z: { operator: "*", left: form.finTipRatio, right: length } as const },
            { x, y: fin, z: 0 },
          ];
        }),
      },
      color: BODY,
    },
    {
      id: "spinner",
      shape: { type: "sphere", radius: form.spinnerRadius },
      color: SPINNER,
    },
  ];
  const boxes: Bind<IBoxRow>[] = [
    // One wing across the roof, its chord the POH's area over the span.
    {
      id: "wing",
      size: [span, { operator: "*", left: form.wingThicknessRatio, right: chord }, chord],
      on: { part: "cabin", align: { y: "max", z: "min" } },
      by: { y: "min", z: "min" },
      color: BODY,
    },
    {
      id: "tailplane",
      size: [
        { operator: "*", left: form.tailplaneSpanRatio, right: length },
        { operator: "*", left: form.tailplaneThicknessRatio, right: tailplane },
        tailplane,
      ],
      on: { part: null, offset: { y: tailTop, z: tail } },
      by: { z: "min" },
      color: BODY,
    },
    // The two-bladed propeller rests with its blades upright.
    ...(
      [
        ["upper-blade", "min"],
        ["lower-blade", "max"],
      ] as const
    ).map(
      ([blade, root]): Bind<IBoxRow> => ({
        id: blade,
        size: [form.bladeChord, PROPELLER_DIAMETER / 2, form.bladeThickness],
        on: { part: "spinner" },
        by: { y: root },
        color: BLADE,
      }),
    ),
  ];
  const halfSpan: Bind<number> = { operator: "*", left: 0.5, right: span };
  const reach: Bind<number> = { operator: "*", left: form.strutReachRatio, right: halfSpan };
  const halfTrack: Bind<number> = { operator: "*", left: form.trackRatio, right: halfSpan };
  const halfTyre: Bind<number> = { operator: "*", left: 0.5, right: form.tyreWidth };
  const inner: Bind<number> = { operator: "-", left: halfTrack, right: halfTyre };
  const outer: Bind<number> = { operator: "+", left: halfTrack, right: halfTyre };
  const bars: Bind<IBarRow>[] = [
    ...SIDES.flatMap(([side, sign, edge]): Bind<IBarRow>[] => [
      {
        id: `${side}-strut`,
        radius: form.strutRadius,
        from: {
          part: "cabin",
          align: { x: edge, y: "min", z: "min" },
          offset: { y: root, z: strut },
        },
        to: {
          part: "wing",
          align: { y: "min", z: "min" },
          offset: {
            x: { operator: "*", left: sign, right: reach },
            z: strut,
          },
        },
        color: TRIM,
      },
      {
        id: `${side}-gear-leg`,
        radius: form.gearLegRadius,
        from: {
          part: null,
          offset: { x: { operator: "*", left: sign, right: half }, y: bottom },
        },
        to: { part: `${side}-wheel`, align: { y: "min" } },
        color: TRIM,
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
        color: TYRE,
      },
    ]),
    {
      id: "nose-gear-leg",
      radius: form.gearLegRadius,
      // From the cowling's sloping floor over the nose gear.
      from: {
        part: "cowling",
        cast: {
          from: { part: null, offset: { y: axis, z: WHEELBASE } },
          toward: { x: 0, y: -1, z: 0 },
          stop: "exit",
        },
      },
      to: { part: "nose-wheel" },
      color: TRIM,
    },
    {
      id: "nose-wheel",
      radius: form.noseTyreRadius,
      from: {
        part: null,
        offset: { x: { operator: "*", left: -1, right: halfTyre }, y: form.noseTyreRadius, z: WHEELBASE },
      },
      to: {
        part: null,
        offset: { x: halfTyre, y: form.noseTyreRadius, z: WHEELBASE },
      },
      color: TYRE,
    },
  ];
  const hub: Bind<IAutoMovieModelConnection["parent"]> = {
    part: null,
    offset: { y: axis, z: propeller },
  };
  const placed = declareBoxes<AutoMovieArchetypeAircraft.Dimension>(boxes);
  return {
    type: "model",
    id: params.id ?? "aircraft",
    location: params.location,
    name: "aircraft",
    draw: {
      family: "aircraft",
      units: AIRCRAFT_UNITS,
      seed,
      fixed: params,
      bands: AIRCRAFT_BANDS,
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
    parts: [...hulls, ...placed.parts, ...declareBars<AutoMovieArchetypeAircraft.Dimension>(bars)],
    connections: [
      { parent: hub, child: { part: "spinner" } },
      ...placed.connections,
      {
        parent: { part: "tailplane", align: { z: "min" } },
        child: { part: "fin" },
      },
    ],
    joints: [
      {
        id: "propeller",
        kind: "crank",
        at: { ...hub, facing: { out: { x: 0, y: 0, z: 1 } } },
        carries: ["spinner", "upper-blade", "lower-blade"],
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}

/** The two sides, left at +X, and the cabin's edge on each. */
const SIDES = [
  ["left", 1, "max"],
  ["right", -1, "min"],
] as const;

/**
 * The Cessna 172S POH, section 1 (Textron Aviation, 172S Pilot's Operating
 * Handbook): the propeller's 76 in diameter, its 11.25 in ground clearance and
 * the 65 in wheelbase in metres.
 */
const PROPELLER_DIAMETER: number = 76 * AutoMovieArchetypeUnits.INCH;

/** See `PROPELLER_DIAMETER`. */
const PROPELLER_CLEARANCE: number = 11.25 * AutoMovieArchetypeUnits.INCH;

/** See `PROPELLER_DIAMETER`. */
const WHEELBASE: number = 65 * AutoMovieArchetypeUnits.INCH;

/** Colours: a white body, grey struts and legs, black tyres and blades, a red spinner. */
const BODY: string = "#ecebe6";

/** See `BODY`. */
const TRIM: string = "#b9b9b4";

/** See `BODY`. */
const TYRE: string = "#1d1d1d";

/** See `BODY`. */
const BLADE: string = "#2b2b2b";

/** See `BODY`. */
const SPINNER: string = "#9b2328";
