import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineSolidBlend,
  AutoMovieEngineViewAxis,
  AutoMovieEngineViewSection,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieHumanEyeGlobe,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanEyeGlobe } from "../AutoMovieHumanEyeGlobe";
import { AutoMovieHumanEyelid } from "../AutoMovieHumanEyelid";
import { AutoMovieHumanF1FacePriors } from "../AutoMovieHumanF1FacePriors";
import { AutoMovieHumanHeadMath } from "../AutoMovieHumanHeadMath";
import { AutoMovieHumanSegmentFrame as Frame } from "../AutoMovieHumanSegmentFrame";
import { AutoMovieHumanF1EyelidPort } from "./AutoMovieHumanF1EyelidPort";

/** F1's orbital cuts and independent globes. */
export namespace AutoMovieHumanF1EyeConstruction {
  /** Open the fissures in F1's fitted face and carve their orbital pockets. */
  export function cut(
    placed: IAutoMovieHumanF1.IAssembly,
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
  ): IAutoMovieConstructionNode {
    const eye: IAutoMovieHumanSegmentFrame = frame(placed);
    const inner: Vec = Frame.toLocal(eye, placed.point("endocanthion"));
    const outer: Vec = Frame.toLocal(eye, placed.point("exocanthion"));
    const shape: Section[] = orbitalSections(inner, outer);
    const trunk = sources.get(hostFace);
    if (trunk === undefined) throw new Error("F1's eyelids need the trunk source");
    const positive = loft("eye.pocket", eye, eye.origin, 1, shape);
    const negative = loft("eye.pocket.mirror", eye, eye.origin, -1, shape);
    sources.set(positive.name, positive);
    sources.set(negative.name, negative);
    return AutoMovieHumanF1EyelidPort.attach(placed, eye, host, trunk, [
      positive,
      negative,
    ]);
  }

  /** Each globe's closed conic loft, seated in its orbit with neutral gaze. */
  export function globes(
    placed: IAutoMovieHumanF1.IAssembly,
  ): IAutoMovieViewPart[] {
    const gaze = gazeFrame(placed);
    const { radial, limbusRadius } = AutoMovieHumanEyeGlobe.dimensions;
    const visibleCap = AutoMovieEngineEnvelope.prepareSmoother();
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
        angle <= Math.PI / 2 ? anterior(r) : GLOBE.axial * Math.cos(angle);
      const reach: number = r * GLOBE_SCALE;
      const radiusShare: number = r / radial;
      // F1's corneal apex and posterior pole lie 0.237 and 1.410 mm
      // behind the biometric profile. Both fits share the 1.2 mm equator offset.
      const equatorOffset: number = 1.2;
      const recession: number =
        angle <= Math.PI / 2
          ? APEX_RECESSION_MM +
            (equatorOffset - APEX_RECESSION_MM) * radiusShare ** 6
          : 1.410 - (1.410 - equatorOffset) * radiusShare ** 2;
      const depthMm: number = depth * GLOBE_SCALE - recession;
      return {
        station:
          depthMm + VISIBLE_CAP_ADVANCE_MM * visibleCap(depthMm / CAP_BLEND_MM),
        upper: reach,
        lower: reach,
        lateral: reach,
        medial: reach,
      };
    });
    return [
      loft("eye.globe", gaze, gaze.origin, 1, shape),
      loft("eye.globe.mirror", gaze, gaze.origin, -1, shape),
    ];
  }

  /** The positive-side corneal apex and lens datum in the assembly frame, mm. */
  export function chamberLandmarks(
    placed: IAutoMovieHumanF1.IAssembly,
  ): readonly [apex: Vec, lens: Vec] {
    const gaze = gazeFrame(placed);
    return [
      Frame.toWorld(gaze, [CORNEAL_APEX_MM, 0, 0]),
      Frame.toWorld(gaze, [CHAMBER_DATUM_MM, 0, 0]),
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
  contacts?: [
    upperLateral: number,
    lowerLateral: number,
    lateralHeight: number,
    medialHeight: number,
  ];
}

// Transverse bounding extent of F1's positive-side globe in the head frame, mm.
const GLOBE_DIAMETER_MM: number = 29.955;
const GLOBE = AutoMovieHumanEyeGlobe.derive();
const GLOBE_SCALE =
  GLOBE_DIAMETER_MM / (2 * AutoMovieHumanEyeGlobe.dimensions.radial);
const APEX_RECESSION_MM: number = 0.237;
// The geometric join spans the gradual change of curvature around F1's limbus.
// This is the blend in biometric units, before scaling to F1's globe.
const LIMBAL_WIDTH_MM: number = 3.75;
const anterior = globeAnterior(GLOBE);
// The visible F1 eye surface sits ahead of the buried globe. Advance the
// anterior cap within the clearance of the fitted lid margins.
const VISIBLE_CAP_ADVANCE_MM: number = 0.76;
const CAP_BLEND_MM: number = 5;
const CORNEAL_APEX_MM =
  GLOBE.apex * GLOBE_SCALE - APEX_RECESSION_MM + VISIBLE_CAP_ADVANCE_MM;
const CHAMBER_DATUM_MM =
  CORNEAL_APEX_MM -
  AutoMovieHumanEyeGlobe.dimensions.anteriorChamberDepth * GLOBE_SCALE;
const LOWER_REACH_MM: number = 8.0;
const UPPER_REACH_MM: number = 3.8;
// F1 margin apex stations in the canthal frame, measured along its +Z axis.
const UPPER_APEX_STATION_MM: number = -5;
const LOWER_APEX_STATION_MM: number = 2;
const CHAMBER_ALLOWANCE_MM: number = 1;
const CHAMBER_BLEND_MM: number = 1.6;
// The lower margin turns inward near (12.7, -8.0) mm in the canthal
// section through the globe centre. Carry that radius into the pocket
// from its deeper wall, where the globe still needs the full clearance.
const LOWER_CHAMBER_RADIUS_MM: number = 14.95;
const LOWER_CHAMBER_TAPER_MM = { start: 7.5, end: 12.5 };
const BORE_SHOULDER = { minimum: 0.045, allowance: 0.035 };
const FISSURE: readonly [station: number, upper: number, span: number][] = [
  [1, 0, 0],
  [6, (3.5 / 4.3) * UPPER_REACH_MM, 0.68],
  [8.5, UPPER_REACH_MM, 1],
  [11.5, UPPER_REACH_MM, 1],
  [15, UPPER_REACH_MM, 1],
  [23, 0.57 * UPPER_REACH_MM, 1],
  [34, 0, 0],
];
// Canthal breadths relative to each landmark, at depths in F1's eye frame.
// The lateral front narrows beyond the canthus so the outer lid covers
// the pocket where the globe falls away.
const CANTHAL_SPAN: readonly [
  station: number,
  medial: number,
  lateral: number,
][] = [
  [1, 0, 0],
  [5, 0.72, 0.72],
  [6.567, 1, 1],
  [8, 0.94, 0.87],
  [10, 0.84, 0.78],
  [12, 0.75, 0.73],
  [14, 0.56, 0.68],
  [15.5, 0.43, 0.53],
  [17, 0.25, 0.34],
  [19, 0.13, 0.15],
  [23, 0.08, 0.08],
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

function orbitalSections(inner: Vec, outer: Vec): Section[] {
  const chamber: number = GLOBE_DIAMETER_MM / 2 + CHAMBER_ALLOWANCE_MM;
  const smooth = AutoMovieEngineEnvelope.prepareSmoother();
  const lowerTaper: number =
    LOWER_CHAMBER_TAPER_MM.end - LOWER_CHAMBER_TAPER_MM.start;
  const contactDepth: number =
    GLOBE_SCALE * anterior(UPPER_REACH_MM / GLOBE_SCALE);
  const marginDepth: number = AutoMovieHumanF1FacePriors.LID_MARGIN_UPPER_MM;
  const stations: number[] = [
    ...new Set([
      ...FISSURE.map(([station]): number => station),
      ...CANTHAL_SPAN.map(([station]): number => station),
      ...Array.from({ length: 12 }, (_, i): number => 4 + 1.13 * i),
      ...Array.from(
        { length: 9 },
        (_, i): number => -chamber * Math.cos((Math.PI * i) / 8),
      ),
      ...Array.from(
        { length: 9 },
        (_, i): number => contactDepth + (marginDepth * i) / 8,
      ),
    ]),
  ].sort((a, b): number => a - b);
  return stations.map((station): Section => {
    const i: number = FISSURE.findIndex(([s]): boolean => s >= station);
    const mix = (column: 1 | 2): number => {
      if (i <= 0) return 0;
      const a = FISSURE[i - 1]!;
      const b = FISSURE[i]!;
      return (
        a[column] + ((b[column] - a[column]) * (station - a[0])) / (b[0] - a[0])
      );
    };
    const radius: number = Math.sqrt(Math.max(0, chamber ** 2 - station ** 2));
    const lowerSupport: number =
      chamber -
      (chamber - LOWER_CHAMBER_RADIUS_MM) *
        smooth((station - LOWER_CHAMBER_TAPER_MM.start) / lowerTaper);
    const lowerRadius: number = Math.sqrt(
      Math.max(0, lowerSupport ** 2 - station ** 2),
    );
    const opening: number = mix(1);
    const rim: number = Math.max(
      0,
      Math.min(1, (station - contactDepth) / marginDepth),
    );
    // The upper margin rolls inward between its contact and its outer edge.
    const upper: number =
      opening - AutoMovieHumanEyelid.rule.offset * (4 * rim * (1 - rim)) ** 3;
    const lower: number = (LOWER_REACH_MM * opening) / UPPER_REACH_MM;
    const share: number = mix(2);
    const canthalRow: number = CANTHAL_SPAN.findIndex(
      ([s]): boolean => s >= station,
    );
    const canthal = (column: 1 | 2): number => {
      if (canthalRow <= 0) return 0;
      const a = CANTHAL_SPAN[canthalRow - 1]!;
      const b = CANTHAL_SPAN[canthalRow]!;
      return (
        a[column] + ((station - a[0]) * (b[column] - a[column])) / (b[0] - a[0])
      );
    };
    const lateralSpan: number = canthal(2);
    const medialSpan: number = canthal(1);
    const lateral: number = outer[2] * lateralSpan;
    const medial: number = -inner[2] * medialSpan;
    const span = (reach: number, chamberRadius: number = radius): number =>
      chamberRadius === 0 || reach === 0
        ? Math.max(chamberRadius, reach)
        : AutoMovieHumanHeadMath.softMax(
            chamberRadius,
            reach,
            CHAMBER_BLEND_MM,
          );
    const contact = (reach: number, place: number, gain: number): number =>
      place * gain * smooth((reach - radius) / CHAMBER_BLEND_MM);
    const shoulder = (
      vertical: number,
      breadth: number,
      verticalRadius: number = radius,
    ): number => {
      const ellipse: number = AutoMovieEngineViewSection.ELLIPSE;
      if (!(radius > 0 && vertical > 0 && breadth > 0)) return ellipse;
      const a: number = span(vertical, verticalRadius);
      const b: number = span(breadth);
      const diagonal: number = Math.hypot(a, b);
      const fissure: number = diagonal / Math.hypot(a / vertical, b / breadth);
      const chamberDiagonal: number = (radius + verticalRadius) / 2;
      const support: number =
        (2 * Math.max(chamberDiagonal, fissure)) / diagonal - 1;
      return Math.min(
        ellipse,
        Math.max(BORE_SHOULDER.minimum, support + BORE_SHOULDER.allowance),
      );
    };
    return {
      station,
      upper: span(upper),
      lower: span(lower, lowerRadius),
      lateral: span(lateral),
      medial: span(medial),
      contacts: [
        contact(upper, Math.max(UPPER_APEX_STATION_MM, -0.55 * medial), share),
        contact(lower, Math.min(LOWER_APEX_STATION_MM, 0.55 * lateral), share),
        contact(lateral, outer[1], lateralSpan),
        contact(medial, inner[1], medialSpan),
      ],
      shoulders: [
        shoulder(upper, lateral),
        shoulder(lower, lateral, lowerRadius),
        shoulder(upper, medial),
        shoulder(lower, medial, lowerRadius),
      ],
    };
  });
}

function frame(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieHumanSegmentFrame {
  const eye: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("eye");
  if (eye === undefined)
    throw new Error("F1 needs its eye frame for the orbital construction");
  return eye;
}

function gazeFrame(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieHumanSegmentFrame {
  const head = placed.frames.get("head");
  if (head === undefined)
    throw new Error("F1 needs its head frame for the globes' neutral gaze");
  return { origin: frame(placed).origin, axes: head.axes };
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
  const shoulder: IAutoMovieViewPart.IOutline = outline((): number => ellipse);
  const order: [number, number, number, number] =
    side === 1 ? [1, 0, 2, 3] : [0, 1, 3, 2];
  const touches:
    | IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>
    | undefined =
    shape[0]!.contacts === undefined
      ? undefined
      : [
          outline((row): number => row.contacts![side === 1 ? 1 : 0]),
          outline((row): number => -side * row.contacts![2]),
          outline((row): number => row.contacts![side === 1 ? 0 : 1]),
          outline((row): number => -side * row.contacts![3]),
        ];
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
    fullness:
      touches === undefined
        ? { kind: "shoulder", shoulder }
        : {
            kind: "top",
            shoulders: order.map((quarter): IAutoMovieViewPart.IOutline =>
              outline((row): number => row.shoulders![quarter]!),
            ) as IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>,
            touch: touches,
          },
    pole: "both",
    order: 32,
    // The canthal pocket needs finer angular chords where the curved lid rail
    // cuts across its rings. The globe has regular uncut rings.
    samples: touches === undefined ? 128 : 192,
  };
}
