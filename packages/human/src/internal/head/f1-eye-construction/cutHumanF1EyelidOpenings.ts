import { AutoMovieEngineSolidVector, AutoMovieEngineViewSection } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionJoin, IAutoMovieConstructionNode, IAutoMovieHumanF1, IAutoMovieHumanSegmentFrame, IAutoMovieViewPart } from "@automovie/interface";
import type { HumanF1EyeConstructionSection } from "./HumanF1EyeConstructionSection";
import { HUMAN_F1_EYE_CONSTRUCTION_GLOBE_DIAMETER_MM } from "./HUMAN_F1_EYE_CONSTRUCTION_GLOBE_DIAMETER_MM";
import { humanF1EyeConstructionFrame } from "./humanF1EyeConstructionFrame";
import { humanF1EyeConstructionLoft } from "./humanF1EyeConstructionLoft";
import { humanF1EyeConstructionSeat } from "./humanF1EyeConstructionSeat";
import { humanHeadMathSoftMax } from "../head-math/humanHeadMathSoftMax";


/** F1's orbital cuts and independent globes. */
/** Cut one continuous opening and pocket per eye. */
export function cutHumanF1EyelidOpenings(
  placed: IAutoMovieHumanF1.IAssembly,
  host: IAutoMovieConstructionNode,
  hostFace: string,
  sources: Map<string, IAutoMovieViewPart>,
): IAutoMovieConstructionNode {
  const eye: IAutoMovieHumanSegmentFrame = humanF1EyeConstructionFrame(placed);
  const inner: number = -AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(placed.point("endocanthion"), eye.origin),
    eye.axes[2],
  );
  const outer: number = AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(placed.point("exocanthion"), eye.origin),
    eye.axes[2],
  );
  const shape: HumanF1EyeConstructionSection[] = orbitalSections(inner, outer);
  const origin: AutoMovieVector3Tuple = humanF1EyeConstructionSeat(eye);
  let root: IAutoMovieConstructionNode = host;
  for (const side of [1, -1] as const) {
    const pocket: string = side === 1 ? "eye.pocket" : "eye.pocket.mirror";
    sources.set(pocket, humanF1EyeConstructionLoft(pocket, eye, origin, side, shape));
    root = subtract(root, hostFace, pocket);
  }
  return root;
}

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

/** The axial overlap of a corneal opening and its orbital chamber. */
function orbitalSections(inner: number, outer: number): HumanF1EyeConstructionSection[] {
  const chamber: number = HUMAN_F1_EYE_CONSTRUCTION_GLOBE_DIAMETER_MM / 2 + CHAMBER_ALLOWANCE_MM;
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
  return stations.map((station): HumanF1EyeConstructionSection => {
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

/** Smooth the larger reach through the 1.6 mm overlap while retaining its cap. */
function roundedReach(a: number, b: number): number {
  return a === 0 || b === 0
    ? Math.max(a, b)
    : humanHeadMathSoftMax(a, b, CHAMBER_BLEND_MM);
}

/** Use the chamber and the aperture on the same ray through the box diagonal. */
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
