import { AutoMovieEngineSolidBlend } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanEyeGlobe, IAutoMovieHumanF1, IAutoMovieHumanSegmentFrame, IAutoMovieViewPart } from "@automovie/interface";
import type { HumanF1EyeConstructionSection } from "./HumanF1EyeConstructionSection";
import { HUMAN_F1_EYE_CONSTRUCTION_GLOBE_DIAMETER_MM } from "./HUMAN_F1_EYE_CONSTRUCTION_GLOBE_DIAMETER_MM";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { humanF1EyeConstructionFrame } from "./humanF1EyeConstructionFrame";
import { humanF1EyeConstructionLoft } from "./humanF1EyeConstructionLoft";
import { humanF1EyeConstructionSeat } from "./humanF1EyeConstructionSeat";


/** Each globe's closed conic loft, seated in its orbit with neutral gaze. */
export function createHumanF1Eyeballs(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieViewPart[] {
  const eye: IAutoMovieHumanSegmentFrame = humanF1EyeConstructionFrame(placed);
  const origin: AutoMovieVector3Tuple = humanF1EyeConstructionSeat(eye);
  const head: IAutoMovieHumanSegmentFrame | undefined =
    placed.frames.get("head");
  if (head === undefined)
    throw new Error("F1 needs its head frame for the globes' neutral gaze");
  const gaze: IAutoMovieHumanSegmentFrame = { origin, axes: head.axes };
  const globe = humanEyeGlobeDerive();
  const { radial, limbusRadius } = humanEyeGlobeDimensions;
  const scale: number = HUMAN_F1_EYE_CONSTRUCTION_GLOBE_DIAMETER_MM / (2 * radial);
  const anterior: (radius: number) => number = globeAnterior(globe);
  const angles: number[] = [
    ...Array.from({ length: 25 }, (_, i): number => (Math.PI * i) / 24),
    ...Array.from({ length: 7 }, (_, i): number =>
      Math.asin((limbusRadius + LIMBAL_WIDTH_MM * (i / 6 - 0.5)) / radial),
    ),
  ].sort((a, b) => b - a);
  const shape: HumanF1EyeConstructionSection[] = angles.map((angle): HumanF1EyeConstructionSection => {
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
    humanF1EyeConstructionLoft("eye.globe", gaze, origin, 1, shape),
    humanF1EyeConstructionLoft("eye.globe.mirror", gaze, origin, -1, shape),
  ];
}

// Topographical transition between the cornea and sclera, in the biometric model.
const LIMBAL_WIDTH_MM: number = 1.5;

/** Connect the cornea and sclera across the limbal span with their actual 2-jets. */
function globeAnterior(
  globe: IAutoMovieHumanEyeGlobe.IDerived,
): (radius: number) => number {
  const { radial, cornealRadius, limbusRadius } =
    humanEyeGlobeDimensions;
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
