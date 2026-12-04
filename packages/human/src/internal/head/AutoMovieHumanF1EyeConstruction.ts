import {
  AutoMovieEngineSolidBlend,
  AutoMovieEngineViewAxis,
  AutoMovieEngineViewSection,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieHumanEyeGlobe,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanEyeGlobe } from "../../generation/AutoMovieHumanEyeGlobe";
import { AutoMovieHumanHeadMath } from "../../generation/AutoMovieHumanHeadMath";
import { AutoMovieHumanSegmentFrame as Frame } from "../../generation/AutoMovieHumanSegmentFrame";

/** F1's orbital cuts and independent globes. */
export namespace AutoMovieHumanF1EyeConstruction {
  /** Cut one continuous opening and pocket per eye. */
  export function cut(
    placed: IAutoMovieHumanF1.IAssembly,
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
  ): IAutoMovieConstructionNode {
    const eye: IAutoMovieHumanSegmentFrame = frame(placed);
    const inner: number = -Frame.dot(
      Frame.sub(placed.point("endocanthion"), eye.origin),
      eye.axes[2],
    );
    const outer: number = Frame.dot(
      Frame.sub(placed.point("exocanthion"), eye.origin),
      eye.axes[2],
    );
    const shape: Section[] = orbitalSections(inner, outer);
    const origin: Vec = seat(eye);
    let root: IAutoMovieConstructionNode = host;
    for (const side of [1, -1] as const) {
      const pocket: string = side === 1 ? "eye.pocket" : "eye.pocket.mirror";
      sources.set(pocket, loft(pocket, eye, origin, side, shape));
      root = subtract(root, hostFace, pocket);
    }
    return root;
  }

  /** Each globe's closed conic loft, seated in its orbit with neutral gaze. */
  export function globes(
    placed: IAutoMovieHumanF1.IAssembly,
  ): IAutoMovieViewPart[] {
    const eye: IAutoMovieHumanSegmentFrame = frame(placed);
    const origin: Vec = seat(eye);
    const head: IAutoMovieHumanSegmentFrame | undefined =
      placed.frames.get("head");
    if (head === undefined)
      throw new Error("F1 needs its head frame for the globes' neutral gaze");
    const gaze: IAutoMovieHumanSegmentFrame = { origin, axes: head.axes };
    const globe = AutoMovieHumanEyeGlobe.derive();
    const { radial, limbusRadius } = AutoMovieHumanEyeGlobe.dimensions;
    const scale: number = GLOBE_DIAMETER_MM / (2 * radial);
    const anterior: (radius: number) => number = globeAnterior(globe);
    const angles: number[] = [
      ...Array.from({ length: 25 }, (_, i): number => (Math.PI * i) / 24),
      ...Array.from({ length: 7 }, (_, i): number =>
        Math.asin((limbusRadius + LIMBAL_WIDTH_MM * (i / 6 - 0.5)) / radial),
      ),
    ].sort((a, b) => b - a);
    const shape: Section[] = angles.map((angle): Section => {
      const r: number =
        angle === 0 || angle === Math.PI ? 0 : radial * Math.sin(angle);
      const depth: number =
        angle <= Math.PI / 2 ? anterior(r) : globe.axial * Math.cos(angle);
      const reach: number = r * scale;
      return {
        station: depth * scale,
        upper: reach,
        lower: reach,
        lateral: reach,
        medial: reach,
      };
    });
    return [
      loft("eye.globe", gaze, origin, 1, shape),
      loft("eye.globe.mirror", gaze, origin, -1, shape),
    ];
  }
}

type Vec = AutoMovieVector3Tuple;

interface Section {
  station: number;
  upper: number;
  lower: number;
  lateral: number;
  medial: number;
  shoulders?: [
    lateralUpper: number,
    lateralLower: number,
    medialUpper: number,
    medialLower: number,
  ];
}

// Mean transverse extent of the two independent Aera LOD0 globes, mm.
const GLOBE_DIAMETER_MM: number = 27.060943841934204;
// Topographical transition between the cornea and sclera, in the biometric model.
const LIMBAL_WIDTH_MM: number = 1.5;
// F1 estimate from the observed gap under the upper lid.
const SEAT_ADVANCE_MM: number = 2.1;
const LOWER_REACH_MM: number = 9.2;
const UPPER_REACH_MM: number = 4.3;
const CHAMBER_ALLOWANCE_MM: number = 1;
const CHAMBER_BLEND_MM: number = 1.6;
const BORE_SHOULDER = { minimum: 0.045, allowance: 0.035 };
const LID_RIM_CHORD_M: number = 0.00045;
const FISSURE: readonly [station: number, upper: number, span: number][] = [
  [1, 0, 0],
  [6, 3.5, 0.68],
  [8.5, UPPER_REACH_MM, 1],
  [11.5, UPPER_REACH_MM, 1],
  [15, UPPER_REACH_MM, 1],
  [23, UPPER_REACH_MM, 1],
  [34, 0, 0],
];

/* Connect the cornea and sclera across the limbal span with their actual 2-jets. */
function globeAnterior(
  globe: IAutoMovieHumanEyeGlobe.IDerived,
): (radius: number) => number {
  const { radial, cornealRadius, limbusRadius } =
    AutoMovieHumanEyeGlobe.dimensions;
  const half: number = LIMBAL_WIDTH_MM / 2;
  const inner: number = limbusRadius - half;
  const outer: number = limbusRadius + half;
  const cornea = (radius: number): number =>
    Math.sqrt(cornealRadius * cornealRadius - radius * radius);
  const sclera = (radius: number): number =>
    Math.sqrt(Math.max(0, radial * radial - radius * radius));
  const a: number = cornea(inner);
  const b: number = sclera(outer);
  const span: number = LIMBAL_WIDTH_MM;
  const scale: number = globe.axial / radial;
  const jets: readonly number[] = [
    globe.cornealCentre + a,
    (-inner / a) * span,
    -((cornealRadius * cornealRadius) / a ** 3) * span * span,
    -((scale * radial * radial) / b ** 3) * span * span,
    ((-scale * outer) / b) * span,
    scale * b,
  ];
  return (radius: number): number => {
    if (radius <= inner) return globe.cornealCentre + cornea(radius);
    if (radius >= outer) return scale * sclera(radius);
    return AutoMovieEngineSolidBlend.basis((radius - inner) / span)[0]!.reduce(
      (depth: number, weight: number, i: number): number =>
        depth + weight * jets[i]!,
      0,
    );
  };
}

function seat(eye: IAutoMovieHumanSegmentFrame): Vec {
  return Frame.add(eye.origin, Frame.scale(eye.axes[0], SEAT_ADVANCE_MM));
}

/* The axial overlap of a corneal opening and its orbital chamber. */
function orbitalSections(inner: number, outer: number): Section[] {
  const chamber: number = GLOBE_DIAMETER_MM / 2 + CHAMBER_ALLOWANCE_MM;
  const stations: number[] = [
    ...new Set([
      ...FISSURE.map(([station]): number => station),
      ...Array.from({ length: 12 }, (_, i): number => 4 + 1.13 * i),
      ...Array.from(
        { length: 9 },
        (_, i): number => -chamber * Math.cos((Math.PI * i) / 8),
      ),
    ]),
  ].sort((a, b): number => a - b);
  return stations.map((station): Section => {
    const radius: number =
      chamber * Math.sqrt(Math.max(0, 1 - (station / chamber) ** 2));
    const upper: number = aperture(station, 1);
    const lower: number = (LOWER_REACH_MM * upper) / UPPER_REACH_MM;
    const scale: number = aperture(station, 2);
    const lateral: number = outer * scale;
    const medial: number = inner * scale;
    return {
      station,
      upper: roundedReach(radius, upper),
      lower: roundedReach(radius, lower),
      lateral: roundedReach(radius, lateral),
      medial: roundedReach(radius, medial),
      shoulders: [
        shoulder(radius, upper, lateral),
        shoulder(radius, lower, lateral),
        shoulder(radius, upper, medial),
        shoulder(radius, lower, medial),
      ],
    };
  });
}

function aperture(station: number, column: 1 | 2): number {
  const i: number = FISSURE.findIndex(([s]): boolean => s >= station);
  if (i <= 0) return 0;
  const a = FISSURE[i - 1]!;
  const b = FISSURE[i]!;
  return (
    a[column] + ((b[column] - a[column]) * (station - a[0])) / (b[0] - a[0])
  );
}

/* Smooth the larger reach through the 1.6 mm overlap while retaining its cap. */
function roundedReach(a: number, b: number): number {
  return a === 0 || b === 0
    ? Math.max(a, b)
    : AutoMovieHumanHeadMath.softMax(a, b, CHAMBER_BLEND_MM);
}

/* Use the chamber and the aperture on the same ray through the box diagonal. */
function shoulder(radius: number, vertical: number, breadth: number): number {
  const ellipse: number = AutoMovieEngineViewSection.ELLIPSE;
  if (!(radius > 0 && vertical > 0 && breadth > 0)) return ellipse;
  const a: number = roundedReach(radius, vertical);
  const b: number = roundedReach(radius, breadth);
  const diagonal: number = Math.hypot(a, b);
  const fissure: number = diagonal / Math.hypot(a / vertical, b / breadth);
  const support: number = (2 * Math.max(radius, fissure)) / diagonal - 1;
  // Positive shoulder margin keeps the rounded bore regular at the transition.
  return Math.min(
    ellipse,
    Math.max(BORE_SHOULDER.minimum, support + BORE_SHOULDER.allowance),
  );
}

function frame(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieHumanSegmentFrame {
  const eye: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("eye");
  if (eye === undefined)
    throw new Error("F1 needs its eye frame for the orbital construction");
  return eye;
}

function loft(
  name: string,
  eye: IAutoMovieHumanSegmentFrame,
  origin: Vec,
  side: 1 | -1,
  shape: readonly Section[],
): IAutoMovieViewPart {
  const start: number = shape[0]!.station;
  const end: number = shape.at(-1)!.station;
  const rows: number = Math.ceil((end - start) / 0.5);
  const reflect = (p: Vec): Vec => [p[0], p[1], side * p[2]];
  const outline = (
    read: (row: Section) => number,
  ): IAutoMovieViewPart.IOutline => ({
    knots: shape.map((row, i) => ({
      site: `${name}.${i}`,
      station: row.station,
      value: read(row),
    })),
  });
  const ellipse: number = AutoMovieEngineViewSection.ELLIPSE;
  const order: [number, number, number, number] =
    side === 1 ? [1, 0, 2, 3] : [0, 1, 3, 2];
  const departures =
    shape[0]!.shoulders === undefined
      ? undefined
      : (order.map(
          (quarter): IAutoMovieViewPart.IOutline =>
            outline((row): number => row.shoulders![quarter]! - ellipse),
        ) as IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>);
  return {
    name,
    axis: AutoMovieEngineViewAxis.straight(
      reflect(origin),
      Frame.scale(reflect(eye.axes[1]), -side),
      reflect(eye.axes[2]),
    ),
    stations: Array.from({ length: rows + 1 }, (_, i): number =>
      i === rows ? end : start + ((end - start) * i) / rows,
    ),
    front: {
      positive: outline((row): number => (side === 1 ? row.lower : row.upper)),
      negative: outline((row): number => side === 1 ? -row.upper : -row.lower),
    },
    side: {
      positive: outline((row): number => row.lateral),
      negative: outline((row): number => -row.medial),
    },
    fullness: {
      kind: "shoulder",
      shoulder: outline((): number => ellipse),
      ...(departures === undefined ? {} : { departures }),
    },
    pole: "both",
    order: 32,
    samples: 128,
  };
}

function subtract(
  host: IAutoMovieConstructionNode,
  hostFace: string,
  name: string,
): IAutoMovieConstructionJoin {
  return {
    type: "join",
    kind: "diff",
    name: "cut." + name,
    host,
    part: { type: "source", name, source: name },
    seed: {
      type: "search",
      partFace: name,
      hostFace,
      phase: 0,
      from: 0.29,
      to: 0.9,
    },
    parameter: { type: "arc", rail: "square" },
    partWidth: { type: "chord", value: LID_RIM_CHORD_M },
    hostWidth: { type: "chord", value: LID_RIM_CHORD_M },
    continuity: "G2",
    count: 96,
    rows: 8,
    tolerance: 1e-11,
    grazing: 0.02,
    clamp: true,
  };
}
