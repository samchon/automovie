import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeHelicopter } from "../../vehicles/air/AutoMovieArchetypeHelicopter";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { fuselageStation } from "../vehicle-structures/fuselageStation";
import { HELICOPTER_BANDS } from "./HELICOPTER_BANDS";
import { HELICOPTER_UNITS } from "./HELICOPTER_UNITS";

/** A light helicopter standing on its skids. */
export function createHelicopter(
  params: AutoMovieArchetypeHelicopter.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHelicopter.Affordance,
  AutoMovieArchetypeHelicopter.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeHelicopter.Dimension
  >({
    family: "helicopter",
    units: HELICOPTER_UNITS,
    seed,
    fixed: params,
    bands: HELICOPTER_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHelicopter(dimensions.value, params.id),
  );
}

function declareHelicopter(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHelicopter.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHelicopter.Affordance,
  AutoMovieArchetypeHelicopter.Dimension
> {
  const { length, width, height, rotor, tailRotor, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeHelicopter.Dimension, number>
    >;
  // The overall length runs from the main rotor's tip ahead of the mast to
  // the tail rotor's tip behind its hub; the hub tops the height.
  const tail: number = sumArchetypeTerms(
    [-1, length],
    [0.5, rotor],
    [0.5, tailRotor],
  );
  const nose: number = sumArchetypeTerms([NOSE_AHEAD, length]);
  const shoulder: number = sumArchetypeTerms(
    [1, nose],
    [-SHOULDER_BEHIND, length],
  );
  const back: number = sumArchetypeTerms([-CABIN_BACK, length]);
  const floor: number = sumArchetypeTerms([FLOOR, height]);
  const roof: number = sumArchetypeTerms([ROOF, height]);
  const half: number = sumArchetypeTerms([0.5, width]);
  const boom: number = sumArchetypeTerms([BOOM, height]);
  const boomHalf: number = sumArchetypeTerms([BOOM_HALF, half]);
  const boomTip: number = sumArchetypeTerms([BOOM_TAPER, boomHalf]);
  const fin: number = sumArchetypeTerms([FIN, length]);
  // The windshield's chin and top across the cabin's height, and the skids'
  // half-tread.
  const chin: number = sumArchetypeTerms([1 - CHIN, floor], [CHIN, roof]);
  const brow: number = sumArchetypeTerms(
    [1 - NOSE_TOP, floor],
    [NOSE_TOP, roof],
  );
  const tread: number = sumArchetypeTerms([TREAD / 2, width]);

  const hub: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: sumArchetypeTerms([1, height], [-HUB_CAP]) },
  };
  // On the boom's left, +X.
  const tailHub: IAutoMovieModelAnchor = {
    part: null,
    offset: {
      x: sumArchetypeTerms([1, boomTip], [TAIL_HUB_OFFSET]),
      y: boom,
      z: tail,
    },
  };
  const hulls: IAutoMovieModelElement[] = [
    {
      // The bubble: a narrow chin at the nose, its full section from the
      // windshield's top back to the engine bay.
      id: "cabin",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation(
            nose,
            chin,
            brow,
            sumArchetypeTerms([NOSE_HALF, half]),
          ),
          ...fuselageStation(shoulder, floor, roof, half),
          ...fuselageStation(back, floor, roof, half),
        ],
      },
      color: BODY,
    },
    {
      // From the engine bay to the tail rotor's hub, narrowing.
      id: "tailboom",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation(
            back,
            sumArchetypeTerms([1, boom], [-1, boomHalf]),
            sumArchetypeTerms([1, boom], [1, boomHalf]),
            boomHalf,
          ),
          ...fuselageStation(
            tail,
            sumArchetypeTerms([1, boom], [-1, boomTip]),
            sumArchetypeTerms([1, boom], [1, boomTip]),
            boomTip,
          ),
        ],
      },
      color: BODY,
    },
    {
      // Above and below the boom's end, clear of the tail rotor's disc.
      id: "fin",
      shape: {
        type: "convex",
        points: [FIN_THICKNESS / 2, -FIN_THICKNESS / 2].flatMap((x) => [
          { x, y: sumArchetypeTerms([-1, fin]), z: 0 },
          { x, y: fin, z: 0 },
          { x, y: 0, z: fin },
        ]),
      },
      color: BODY,
    },
    {
      id: "rotor-hub",
      shape: { type: "sphere", radius: HUB_RADIUS },
      color: TRIM,
    },
  ];
  const bars: IBarRow[] = [
    {
      id: "mast",
      radius: MAST_RADIUS,
      from: { part: null, offset: { y: roof } },
      to: { part: "rotor-hub" },
      color: TRIM,
    },
    ...SIDES.flatMap(([side, sign]): IBarRow[] => [
      {
        id: `${side}-skid`,
        radius: SKID_RADIUS,
        from: {
          part: null,
          offset: {
            x: sumArchetypeTerms([sign, tread]),
            y: SKID_RADIUS,
            z: sumArchetypeTerms([1, nose], [-SKID_AHEAD, length]),
          },
        },
        to: {
          part: null,
          offset: {
            x: sumArchetypeTerms([sign, tread]),
            y: SKID_RADIUS,
            z: back,
          },
        },
        color: TRIM,
      },
      ...(
        [
          ["front", shoulder],
          ["rear", sumArchetypeTerms([1, back], [SKID_RADIUS * 4])],
        ] as const
      ).map(
        ([cross, z]): IBarRow => ({
          id: `${side}-${cross}-cross-tube`,
          radius: SKID_RADIUS,
          from: {
            part: null,
            offset: {
              x: sumArchetypeTerms([sign, tread]),
              y: SKID_RADIUS,
              z,
            },
          },
          to: {
            part: null,
            offset: { x: sumArchetypeTerms([sign, half]), y: floor, z },
          },
          color: TRIM,
        }),
      ),
    ]),
  ];
  const boxes: IBoxRow[] = [
    // The main blades rest across the body.
    ...SIDES.map(
      ([side, , root]): IBoxRow => ({
        id: `${side}-rotor-blade`,
        size: [
          sumArchetypeTerms([0.5, rotor]),
          BLADE_THICKNESS,
          MAIN_CHORD,
        ],
        on: { part: "rotor-hub" },
        by: { x: root },
        color: BLADE,
      }),
    ),
    // The tail blades rest upright.
    ...(
      [
        ["upper-tail-blade", "min"],
        ["lower-tail-blade", "max"],
      ] as const
    ).map(
      ([blade, root]): IBoxRow => ({
        id: blade,
        size: [
          BLADE_THICKNESS,
          sumArchetypeTerms([0.5, tailRotor]),
          TAIL_CHORD,
        ],
        on: tailHub,
        by: { y: root },
        color: BLADE,
      }),
    ),
  ];
  const placed = declareBoxes(boxes);
  return {
    id,
    name: "helicopter",
    dimensions,
    parts: [...hulls, ...declareBars(bars), ...placed.parts],
    connections: [
      { parent: hub, child: { part: "rotor-hub" } },
      {
        parent: { part: null, offset: { y: boom, z: tail } },
        child: { part: "fin" },
      },
      ...placed.connections,
    ],
    joints: [
      {
        id: "mainRotor",
        kind: "crank",
        at: hub,
        carries: ["rotor-hub", "left-rotor-blade", "right-rotor-blade"],
      },
      {
        id: "tailRotor",
        kind: "crank",
        at: {
          ...tailHub,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["upper-tail-blade", "lower-tail-blade"],
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}

/** The two sides, left at +X, and the edge of a main blade that meets the hub. */
const SIDES = [
  ["left", 1, "min"],
  ["right", -1, "max"],
] as const;

/**
 * Stations as shares of the length, provisional, read off the type's
 * three-view: the nose ahead of the mast, the windshield's top behind the
 * nose, the cabin's back behind the mast, the skids' front behind the nose
 * and the fin's half-height.
 */
const NOSE_AHEAD: number = 0.16;

/** See `NOSE_AHEAD`. */
const SHOULDER_BEHIND: number = 0.07;

/** See `NOSE_AHEAD`. */
const CABIN_BACK: number = 0.06;

/** See `NOSE_AHEAD`. */
const SKID_AHEAD: number = 0.03;

/** See `NOSE_AHEAD`. */
const FIN: number = 0.05;

/**
 * Heights as shares of the overall height, provisional: the cabin's floor and
 * roof and the tailboom's axis.
 */
const FLOOR: number = 0.15;

/** See `FLOOR`. */
const ROOF: number = 0.64;

/** See `FLOOR`. */
const BOOM: number = 0.42;

/**
 * The nose's section, provisional: its chin and top as shares of the cabin's
 * height and its half-width as a share of the hull's.
 */
const CHIN: number = 0.15;

/** See `CHIN`. */
const NOSE_TOP: number = 0.6;

/** See `CHIN`. */
const NOSE_HALF: number = 0.4;

/**
 * The tailboom, provisional: its half-section at the cabin as a share of the
 * hull's half-width and its taper to the tail.
 */
const BOOM_HALF: number = 0.25;

/** See `BOOM_HALF`. */
const BOOM_TAPER: number = 0.4;

/** The skids' tread as a share of the hull's width, provisional. */
const TREAD: number = 1.7;

/**
 * Metres, provisional: the hub's cap above the blades, the hub's and mast's
 * radii, a skid tube's radius, the main and tail blades' chords, a blade's
 * thickness, the tail hub's offset from the boom and the fin's thickness.
 */
const HUB_CAP: number = 0.15;

/** See `HUB_CAP`. */
const HUB_RADIUS: number = 0.15;

/** See `HUB_CAP`. */
const MAST_RADIUS: number = 0.07;

/** See `HUB_CAP`. */
const SKID_RADIUS: number = 0.04;

/** See `HUB_CAP`. */
const MAIN_CHORD: number = 0.254;

/** See `HUB_CAP`. */
const TAIL_CHORD: number = 0.1;

/** See `HUB_CAP`. */
const BLADE_THICKNESS: number = 0.03;

/** See `HUB_CAP`. */
const TAIL_HUB_OFFSET: number = 0.12;

/** See `HUB_CAP`. */
const FIN_THICKNESS: number = 0.05;

/** Colours: a white body, grey mast, hub and skids, dark blades. */
const BODY: string = "#efeee9";

/** See `BODY`. */
const TRIM: string = "#8e8f8b";

/** See `BODY`. */
const BLADE: string = "#34363a";
