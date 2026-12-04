import { AutoMovieEngineSolidBlend } from "@automovie/engine";
import type { IAutoMovieHumanEyeGlobe, IAutoMovieHumanF1, IAutoMovieHumanSegmentFrame, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanEyeGlobe } from "../../../generation/AutoMovieHumanEyeGlobe";

import type { Vec } from "./Vec";
import type { Section } from "./Section";
import { GLOBE_DIAMETER_MM } from "./GLOBE_DIAMETER_MM";
import { seat } from "./seat";
import { frame } from "./frame";
import { loft } from "./loft";

/** Each globe's closed conic loft, seated in its orbit with neutral gaze. */
export function createHumanF1Eyeballs(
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

// Topographical transition between the cornea and sclera, in the biometric model.
const LIMBAL_WIDTH_MM: number = 1.5;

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
