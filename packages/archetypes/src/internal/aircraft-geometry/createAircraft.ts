import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeAircraft } from "../../vehicles/air/AutoMovieArchetypeAircraft";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { fuselageStation } from "../vehicle-structures/fuselageStation";
import { AIRCRAFT_BANDS } from "./AIRCRAFT_BANDS";
import { AIRCRAFT_UNITS } from "./AIRCRAFT_UNITS";

/** A high-wing light aircraft standing on its gear. */
export function createAircraft(
  params: AutoMovieArchetypeAircraft.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeAircraft.Affordance,
  AutoMovieArchetypeAircraft.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeAircraft.Dimension
  >({
    family: "aircraft",
    units: AIRCRAFT_UNITS,
    seed,
    fixed: params,
    bands: AIRCRAFT_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareAircraft(dimensions.value, params.id),
  );
}

function declareAircraft(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeAircraft.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAircraft.Affordance,
  AutoMovieArchetypeAircraft.Dimension
> {
  const { length, span, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeAircraft.Dimension, number>
  >;
  // Stations along +Z from the main axle: the spinner's tip, the propeller's
  // plane, the firewall, the wing's leading and trailing edges and the tail.
  const tip: number = sumArchetypeTerms([SPINNER_AHEAD, length]);
  const propeller: number = sumArchetypeTerms([1, tip], [-SPINNER_RADIUS]);
  const firewall: number = sumArchetypeTerms([FIREWALL_AHEAD, length]);
  const chord: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: WING_AREA, powers: { span: -1 } }] },
    { span },
  );
  const lead: number = sumArchetypeTerms([WING_LEAD_AHEAD, length]);
  const trail: number = sumArchetypeTerms([1, lead], [-1, chord]);
  const tail: number = sumArchetypeTerms([1, tip], [-1, length]);

  // Heights: the propeller's axis clears the ground by the POH's clearance
  // with a blade straight down.
  const axis: number = PROPELLER_CLEARANCE + PROPELLER_DIAMETER / 2;
  const bottom: number = sumArchetypeTerms([FUSELAGE_BOTTOM, height]);
  const roof: number = sumArchetypeTerms([ROOF, height]);
  const cowl: number = axis + COWL_HALF_HEIGHT;
  const chin: number = axis - COWL_HALF_HEIGHT;
  const half: number = sumArchetypeTerms([FUSELAGE_WIDTH / 2, span]);
  const tailTop: number = sumArchetypeTerms([TAIL_TOP, height]);
  const tailplane: number = sumArchetypeTerms([TAILPLANE_CHORD, length]);
  const strut: number = sumArchetypeTerms([1 - STRUT_CHORD, chord]);
  // The fin stands from the tail's top up to the overall height.
  const fin: number = sumArchetypeTerms([1, height], [-1, tailTop]);
  // The strut's root above the cabin's floor and its reach along the wing.
  const root: number = sumArchetypeTerms(
    [STRUT_ROOT, roof],
    [-STRUT_ROOT, bottom],
  );

  const hulls: IAutoMovieModelElement[] = [
    {
      // From the firewall to the spinner, narrowing round the axis.
      id: "cowling",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation(firewall, bottom, cowl, half),
          ...fuselageStation(
            propeller,
            chin,
            cowl,
            sumArchetypeTerms([COWL_HALF_WIDTH, half]),
          ),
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
          ...fuselageStation(firewall, bottom, cowl, half),
          ...fuselageStation(lead, bottom, roof, half),
          ...fuselageStation(trail, bottom, roof, half),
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
          ...fuselageStation(trail, bottom, roof, half),
          ...fuselageStation(
            tail,
            sumArchetypeTerms([TAIL_BOTTOM, height]),
            tailTop,
            sumArchetypeTerms([TAIL_HALF_WIDTH, half]),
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
        points: [FIN_THICKNESS / 2, -FIN_THICKNESS / 2].flatMap((x) => [
          { x, y: 0, z: 0 },
          { x, y: 0, z: sumArchetypeTerms([FIN_ROOT, length]) },
          { x, y: fin, z: sumArchetypeTerms([FIN_TIP, length]) },
          { x, y: fin, z: 0 },
        ]),
      },
      color: BODY,
    },
    {
      id: "spinner",
      shape: { type: "sphere", radius: SPINNER_RADIUS },
      color: SPINNER,
    },
  ];
  const boxes: IBoxRow[] = [
    // One wing across the roof, its chord the POH's area over the span.
    {
      id: "wing",
      size: [span, sumArchetypeTerms([WING_THICKNESS, chord]), chord],
      on: { part: "cabin", align: { y: "max", z: "min" } },
      by: { y: "min", z: "min" },
      color: BODY,
    },
    {
      id: "tailplane",
      size: [
        sumArchetypeTerms([TAILPLANE_SPAN, length]),
        sumArchetypeTerms([TAILPLANE_THICKNESS, tailplane]),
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
      ([blade, root]): IBoxRow => ({
        id: blade,
        size: [BLADE_CHORD, PROPELLER_DIAMETER / 2, BLADE_THICKNESS],
        on: { part: "spinner" },
        by: { y: root },
        color: BLADE,
      }),
    ),
  ];
  const bars: IBarRow[] = [
    ...SIDES.flatMap(([side, sign, edge]): IBarRow[] => [
      {
        id: `${side}-strut`,
        radius: STRUT_RADIUS,
        from: {
          part: "cabin",
          align: { x: edge, y: "min", z: "min" },
          offset: { y: root, z: strut },
        },
        to: {
          part: "wing",
          align: { y: "min", z: "min" },
          offset: {
            x: sumArchetypeTerms([(sign * STRUT_REACH) / 2, span]),
            z: strut,
          },
        },
        color: TRIM,
      },
      {
        id: `${side}-gear-leg`,
        radius: GEAR_LEG_RADIUS,
        from: {
          part: null,
          offset: { x: sumArchetypeTerms([sign, half]), y: bottom },
        },
        to: { part: `${side}-wheel`, align: { y: "min" } },
        color: TRIM,
      },
      {
        id: `${side}-wheel`,
        radius: MAIN_TYRE_RADIUS,
        from: {
          part: null,
          offset: {
            x: sumArchetypeTerms(
              [(sign * TRACK) / 2, span],
              [(-sign * TYRE_WIDTH) / 2],
            ),
            y: MAIN_TYRE_RADIUS,
          },
        },
        to: {
          part: null,
          offset: {
            x: sumArchetypeTerms(
              [(sign * TRACK) / 2, span],
              [(sign * TYRE_WIDTH) / 2],
            ),
            y: MAIN_TYRE_RADIUS,
          },
        },
        color: TYRE,
      },
    ]),
    {
      id: "nose-gear-leg",
      radius: GEAR_LEG_RADIUS,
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
      radius: NOSE_TYRE_RADIUS,
      from: {
        part: null,
        offset: { x: -TYRE_WIDTH / 2, y: NOSE_TYRE_RADIUS, z: WHEELBASE },
      },
      to: {
        part: null,
        offset: { x: TYRE_WIDTH / 2, y: NOSE_TYRE_RADIUS, z: WHEELBASE },
      },
      color: TYRE,
    },
  ];
  const hub: IAutoMovieModelConnection["parent"] = {
    part: null,
    offset: { y: axis, z: propeller },
  };
  const placed = declareBoxes(boxes);
  return {
    id,
    name: "aircraft",
    dimensions,
    parts: [...hulls, ...placed.parts, ...declareBars(bars)],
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
 * Handbook): the propeller's 76 in diameter, its 11.25 in ground clearance,
 * the 65 in wheelbase and the 174 sq ft wing area, in metres.
 */
const PROPELLER_DIAMETER: number = 76 * 0.0254;

/** See `PROPELLER_DIAMETER`. */
const PROPELLER_CLEARANCE: number = 11.25 * 0.0254;

/** See `PROPELLER_DIAMETER`. */
const WHEELBASE: number = 65 * 0.0254;

/** See `PROPELLER_DIAMETER`. */
const WING_AREA: number = 174 * 0.3048 ** 2;

/**
 * Stations ahead of the main axle as shares of the length, provisional, read
 * off the type's three-view: the spinner's tip, the firewall and the wing's
 * leading edge.
 */
const SPINNER_AHEAD: number = 0.3;

/** See `SPINNER_AHEAD`. */
const FIREWALL_AHEAD: number = 0.18;

/** See `SPINNER_AHEAD`. */
const WING_LEAD_AHEAD: number = 0.1;

/**
 * Heights as shares of the overall height, provisional, read off the type's
 * three-view: the fuselage's floor, the cabin's roof under the wing and the
 * tail's floor and top.
 */
const FUSELAGE_BOTTOM: number = 0.25;

/** See `FUSELAGE_BOTTOM`. */
const ROOF: number = 0.72;

/** See `FUSELAGE_BOTTOM`. */
const TAIL_BOTTOM: number = 0.42;

/** See `FUSELAGE_BOTTOM`. */
const TAIL_TOP: number = 0.53;

/**
 * Widths, provisional: the fuselage's as a share of the span, the tail's and
 * the cowling's front as shares of the fuselage's.
 */
const FUSELAGE_WIDTH: number = 0.1;

/** See `FUSELAGE_WIDTH`. */
const TAIL_HALF_WIDTH: number = 0.15;

/** See `FUSELAGE_WIDTH`. */
const COWL_HALF_WIDTH: number = 0.55;

/** The cowling's half-height round the propeller's axis, metres, provisional. */
const COWL_HALF_HEIGHT: number = 0.25;

/**
 * The wing, provisional: its thickness as a share of the chord, each strut's
 * place as a share of the chord behind the leading edge, its root as a share
 * of the cabin's height and its reach as a share of the half-span.
 */
const WING_THICKNESS: number = 0.12;

/** See `WING_THICKNESS`. */
const STRUT_CHORD: number = 0.3;

/** See `WING_THICKNESS`. */
const STRUT_ROOT: number = 0.2;

/** See `WING_THICKNESS`. */
const STRUT_REACH: number = 0.55;

/** A strut's radius, metres, provisional. */
const STRUT_RADIUS: number = 0.04;

/**
 * The tail, provisional, as shares of the length: the tailplane's span and
 * chord and the fin's root and tip chords; the tailplane's thickness as a
 * share of its chord and the fin's thickness in metres.
 */
const TAILPLANE_SPAN: number = 0.42;

/** See `TAILPLANE_SPAN`. */
const TAILPLANE_CHORD: number = 0.13;

/** See `TAILPLANE_SPAN`. */
const TAILPLANE_THICKNESS: number = 0.08;

/** See `TAILPLANE_SPAN`. */
const FIN_ROOT: number = 0.17;

/** See `TAILPLANE_SPAN`. */
const FIN_TIP: number = 0.07;

/** See `TAILPLANE_SPAN`. */
const FIN_THICKNESS: number = 0.08;

/**
 * The gear, provisional: the main track as a share of the span, the 6.00-6
 * main and 5.00-5 nose tyres' radii, a tyre's width and a leg's radius, in
 * metres.
 */
const TRACK: number = 0.23;

/** See `TRACK`. */
const MAIN_TYRE_RADIUS: number = 0.22;

/** See `TRACK`. */
const NOSE_TYRE_RADIUS: number = 0.18;

/** See `TRACK`. */
const TYRE_WIDTH: number = 0.15;

/** See `TRACK`. */
const GEAR_LEG_RADIUS: number = 0.03;

/** The propeller, provisional: the spinner's radius and a blade's chord and thickness, metres. */
const SPINNER_RADIUS: number = 0.17;

/** See `SPINNER_RADIUS`. */
const BLADE_CHORD: number = 0.12;

/** See `SPINNER_RADIUS`. */
const BLADE_THICKNESS: number = 0.03;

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
