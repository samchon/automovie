import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { fuselageStation } from "../vehicle-structures/fuselageStation";
import { HELICOPTER_BANDS } from "./HELICOPTER_BANDS";
import { HELICOPTER_UNITS } from "./HELICOPTER_UNITS";

type Bind<Value> = IAutoMovieModelDeclaration.IBind<
  Value,
  AutoMovieArchetypeHelicopter.Dimension
>;

const LENGTH: IAutoMovieModelLimit<AutoMovieArchetypeHelicopter.Dimension> = {
  required: true,
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "Positive airframe measurement in metres.",
};
const RATIO: IAutoMovieModelLimit<AutoMovieArchetypeHelicopter.Dimension> = {
  ...LENGTH,
  unit: "",
  source: "Positive proportion of the specified airframe dimension.",
};

/** A light helicopter standing on its skids. */
export function createHelicopter(
  params: AutoMovieArchetypeHelicopter.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHelicopter.Affordance,
  AutoMovieArchetypeHelicopter.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const rotor = { dimension: "rotor" } as const;
  const tailRotor = { dimension: "tailRotor" } as const;
  const mass = { dimension: "mass" } as const;
  const form = {
    noseAheadRatio: { dimension: "noseAheadRatio" },
    shoulderBehindRatio: { dimension: "shoulderBehindRatio" },
    cabinBackRatio: { dimension: "cabinBackRatio" },
    skidAheadRatio: { dimension: "skidAheadRatio" },
    finRatio: { dimension: "finRatio" },
    floorRatio: { dimension: "floorRatio" },
    roofRatio: { dimension: "roofRatio" },
    boomRatio: { dimension: "boomRatio" },
    chinRatio: { dimension: "chinRatio" },
    noseTopRatio: { dimension: "noseTopRatio" },
    noseHalfRatio: { dimension: "noseHalfRatio" },
    boomHalfRatio: { dimension: "boomHalfRatio" },
    boomTaperRatio: { dimension: "boomTaperRatio" },
    treadRatio: { dimension: "treadRatio" },
    hubRadius: { dimension: "hubRadius" },
    mastRadius: { dimension: "mastRadius" },
    skidRadius: { dimension: "skidRadius" },
    mainChord: { dimension: "mainChord" },
    tailChord: { dimension: "tailChord" },
    bladeThickness: { dimension: "bladeThickness" },
    tailHubOffset: { dimension: "tailHubOffset" },
    finThickness: { dimension: "finThickness" },
  } as const;
  // The overall length runs from the main rotor's tip ahead of the mast to
  // the tail rotor's tip behind its hub; the hub tops the height.
  const tail: Bind<number> = { operator: "+", left: { operator: "+", left: { operator: "*", left: -1, right: length }, right: { operator: "*", left: 0.5, right: rotor } }, right: { operator: "*", left: 0.5, right: tailRotor } };
  const nose: Bind<number> = { operator: "*", left: form.noseAheadRatio, right: length };
  const shoulder: Bind<number> = { operator: "-", left: nose, right: { operator: "*", left: form.shoulderBehindRatio, right: length } };
  const back: Bind<number> = { operator: "*", left: { operator: "*", left: -1, right: form.cabinBackRatio }, right: length };
  const floor: Bind<number> = { operator: "*", left: form.floorRatio, right: height };
  const roof: Bind<number> = { operator: "*", left: form.roofRatio, right: height };
  const half: Bind<number> = { operator: "*", left: 0.5, right: width };
  const boom: Bind<number> = { operator: "*", left: form.boomRatio, right: height };
  const boomHalf: Bind<number> = { operator: "*", left: form.boomHalfRatio, right: half };
  const boomTip: Bind<number> = { operator: "*", left: form.boomTaperRatio, right: boomHalf };
  const fin: Bind<number> = { operator: "*", left: form.finRatio, right: length };
  // The windshield's chin and top across the cabin's height, and the skids'
  // half-tread.
  const chin: Bind<number> = { operator: "+", left: { operator: "*", left: { operator: "-", left: 1, right: form.chinRatio }, right: floor }, right: { operator: "*", left: form.chinRatio, right: roof } };
  const brow: Bind<number> = { operator: "+", left: { operator: "*", left: { operator: "-", left: 1, right: form.noseTopRatio }, right: floor }, right: { operator: "*", left: form.noseTopRatio, right: roof } };
  const tread: Bind<number> = { operator: "*", left: { operator: "/", left: form.treadRatio, right: 2 }, right: width };

  const hub: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: { y: { operator: "-", left: height, right: form.hubRadius } },
  };
  // On the boom's left, +X.
  const tailHub: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: {
      x: { operator: "+", left: boomTip, right: form.tailHubOffset },
      y: boom,
      z: tail,
    },
  };
  const hulls: Bind<IAutoMovieModelElement>[] = [
    {
      // The bubble: a narrow chin at the nose, its full section from the
      // windshield's top back to the engine bay.
      id: "cabin",
      shape: {
        type: "convex",
        points: [
          ...fuselageStation<AutoMovieArchetypeHelicopter.Dimension>(nose, chin, brow, { operator: "*", left: form.noseHalfRatio, right: half }),
          ...fuselageStation<AutoMovieArchetypeHelicopter.Dimension>(shoulder, floor, roof, half),
          ...fuselageStation<AutoMovieArchetypeHelicopter.Dimension>(back, floor, roof, half),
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
          ...fuselageStation<AutoMovieArchetypeHelicopter.Dimension>(back, { operator: "-", left: boom, right: boomHalf }, { operator: "+", left: boom, right: boomHalf }, boomHalf),
          ...fuselageStation<AutoMovieArchetypeHelicopter.Dimension>(tail, { operator: "-", left: boom, right: boomTip }, { operator: "+", left: boom, right: boomTip }, boomTip),
        ],
      },
      color: BODY,
    },
    {
      // Above and below the boom's end, clear of the tail rotor's disc.
      id: "fin",
      shape: {
        type: "convex",
        points: [0.5, -0.5].flatMap((side) => {
          const x: Bind<number> = { operator: "*", left: side, right: form.finThickness };
          return [
            { x, y: { operator: "*", left: -1, right: fin } as const, z: 0 },
            { x, y: fin, z: 0 },
            { x, y: 0, z: fin },
          ];
        }),
      },
      color: BODY,
    },
    {
      id: "rotor-hub",
      shape: { type: "sphere", radius: form.hubRadius },
      color: TRIM,
    },
  ];
  const bars: Bind<IBarRow>[] = [
    {
      id: "mast",
      radius: form.mastRadius,
      from: { part: null, offset: { y: roof } },
      to: { part: "rotor-hub" },
      color: TRIM,
    },
    ...SIDES.flatMap(([side, sign]): Bind<IBarRow>[] => [
      {
        id: `${side}-skid`,
        radius: form.skidRadius,
        from: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: tread },
            y: form.skidRadius,
            z: { operator: "-", left: nose, right: { operator: "*", left: form.skidAheadRatio, right: length } },
          },
        },
        to: {
          part: null,
          offset: {
            x: { operator: "*", left: sign, right: tread },
            y: form.skidRadius,
            z: back,
          },
        },
        color: TRIM,
      },
      ...(
        [
          ["front", shoulder],
          ["rear", { operator: "+", left: back, right: { operator: "*", left: form.skidRadius, right: 4 } }],
        ] as const
      ).map(
        ([cross, z]): Bind<IBarRow> => ({
          id: `${side}-${cross}-cross-tube`,
          radius: form.skidRadius,
          from: {
            part: null,
            offset: {
              x: { operator: "*", left: sign, right: tread },
              y: form.skidRadius,
              z,
            },
          },
          to: {
            part: null,
            offset: { x: { operator: "*", left: sign, right: half }, y: floor, z },
          },
          color: TRIM,
        }),
      ),
    ]),
  ];
  const boxes: Bind<IBoxRow>[] = [
    // The main blades rest across the body.
    ...SIDES.map(
      ([side, , root]): Bind<IBoxRow> => ({
        id: `${side}-rotor-blade`,
        size: [{ operator: "*", left: 0.5, right: rotor }, form.bladeThickness, form.mainChord],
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
      ([blade, root]): Bind<IBoxRow> => ({
        id: blade,
        size: [form.bladeThickness, { operator: "*", left: 0.5, right: tailRotor }, form.tailChord],
        on: tailHub,
        by: { y: root },
        color: BLADE,
      }),
    ),
  ];
  const placed = declareBoxes<AutoMovieArchetypeHelicopter.Dimension>(boxes);
  return {
    type: "model",
    id: params.id ?? "helicopter",
    location: params.location,
    name: "helicopter",
    draw: {
      family: "helicopter",
      units: HELICOPTER_UNITS,
      seed,
      fixed: params,
      bands: HELICOPTER_BANDS,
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
    parts: [...hulls, ...declareBars<AutoMovieArchetypeHelicopter.Dimension>(bars), ...placed.parts],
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

/** Colours: a white body, grey mast, hub and skids, dark blades. */
const BODY: string = "#efeee9";

/** See `BODY`. */
const TRIM: string = "#8e8f8b";

/** See `BODY`. */
const BLADE: string = "#34363a";
