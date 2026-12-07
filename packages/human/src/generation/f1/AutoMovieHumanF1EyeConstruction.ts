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
import { AutoMovieHumanSegmentFrame as Frame } from "../AutoMovieHumanSegmentFrame";
import { AutoMovieHumanF1EyelidPort } from "./AutoMovieHumanF1EyelidPort";

/** F1's orbital cuts and independent globes. */
export namespace AutoMovieHumanF1EyeConstruction {
  /**
   * Open the fissures in F1's fitted face and carve their orbital pockets.
   * Each pocket is its globe's own surface grown by a thin conjunctival gap,
   * so the lids rest on the eye at F1's margins.
   */
  export function cut(
    placed: IAutoMovieHumanF1.IAssembly,
    host: IAutoMovieConstructionNode,
    hostFace: string,
    sources: Map<string, IAutoMovieViewPart>,
  ): IAutoMovieConstructionNode {
    const trunk = sources.get(hostFace);
    if (trunk === undefined) throw new Error("F1's eyelids need the trunk source");
    const gaze = gazeFrame(placed);
    const grown: number =
      (GLOBE_DIAMETER_MM / 2 + CONJUNCTIVAL_GAP_MM) / (GLOBE_DIAMETER_MM / 2);
    const shape: Section[] = globeShape().map(
      (row): Section => ({
        station: row.station * grown,
        upper: row.upper * grown,
        lower: row.lower * grown,
        lateral: row.lateral * grown,
        medial: row.medial * grown,
      }),
    );
    const positive = loft("eye.pocket", gaze, gaze.origin, 1, shape);
    const negative = loft("eye.pocket.mirror", gaze, gaze.origin, -1, shape);
    sources.set(positive.name, positive);
    sources.set(negative.name, negative);
    return AutoMovieHumanF1EyelidPort.attach(placed, host, trunk, [
      positive,
      negative,
    ]);
  }

  /** Each globe's closed conic loft, seated in its orbit with neutral gaze. */
  export function globes(
    placed: IAutoMovieHumanF1.IAssembly,
  ): IAutoMovieViewPart[] {
    const gaze = gazeFrame(placed);
    const shape: Section[] = globeShape();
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
// Thin tear-film and conjunctival-sac clearance between the globe and the inner
// face of the lids: kept open so the separate globe never meets the skin, yet
// thin enough near the equator so the pocket clears F1's recessed lateral canthus.
const CONJUNCTIVAL_GAP_MM: number = 0.2;

/* The globe's rotational sections about its gaze axis: biometric cornea and
 * sclera scaled to F1's diameter, with the visible cap advanced. */
function globeShape(): Section[] {
  const { radial, limbusRadius } = AutoMovieHumanEyeGlobe.dimensions;
  const visibleCap = AutoMovieEngineEnvelope.prepareSmoother();
  const angles: number[] = [
    ...Array.from({ length: 25 }, (_, i): number => (Math.PI * i) / 24),
    ...Array.from({ length: 7 }, (_, i): number =>
      Math.asin((limbusRadius + LIMBAL_WIDTH_MM * (i / 6 - 0.5)) / radial),
    ),
  ].sort((a, b) => b - a);
  return angles.map((angle): Section => {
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
        : 1.41 - (1.41 - equatorOffset) * radiusShare ** 2;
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
}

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

function gazeFrame(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieHumanSegmentFrame {
  const head = placed.frames.get("head");
  const eye = placed.frames.get("eye");
  if (head === undefined || eye === undefined)
    throw new Error("F1 needs its head and eye frames for the globes' gaze");
  return { origin: eye.origin, axes: head.axes };
}

function loft(
  name: string,
  frame: IAutoMovieHumanSegmentFrame,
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
  return {
    name,
    axis: AutoMovieEngineViewAxis.straight(
      reflect(origin),
      Frame.scale(reflect(frame.axes[1]), -side),
      reflect(frame.axes[2]),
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
    fullness: { kind: "shoulder", shoulder: outline((): number => ellipse) },
    pole: "both",
    order: 32,
    samples: 128,
  };
}
