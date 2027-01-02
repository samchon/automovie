import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieModel } from "@automovie/interface";

import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanEyePiece } from "../skin-rig/IHumanEyePiece";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { resolveHumanEye } from "./resolveHumanEye";

const DEFAULT_SKIN_RGB: readonly [number, number, number] =
  humanSkinReflectance(0.025, 0.6, 0.02).rgb;

const GINGIVA_COLOR: { readonly r: number; readonly g: number; readonly b: number; readonly a: number; readonly hex: null } = {
  r: 0.385,
  g: 0.138,
  b: 0.116,
  a: 1,
  hex: null,
};

const DEFAULT_MATERIALS: IAutoMovieModel["materials"] = [
  {
    id: "human.skin",
    name: "human.skin",
    baseColor: { r: DEFAULT_SKIN_RGB[0], g: DEFAULT_SKIN_RGB[1], b: DEFAULT_SKIN_RGB[2], a: 1, hex: null },
    metallic: 0,
    roughness: 0.75,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.eye",
    name: "human.eye",
    baseColor: { r: 0.94, g: 0.94, b: 0.95, a: 1, hex: null },
    metallic: 0,
    roughness: 0.15,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.enamel",
    name: "human.enamel",
    baseColor: { r: 0.737, g: 0.665, b: 0.47, a: 1, hex: null },
    metallic: 0,
    roughness: 0.25,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.gingiva",
    name: "human.gingiva",
    baseColor: GINGIVA_COLOR,
    metallic: 0,
    roughness: 0.4,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.tongue",
    name: "human.tongue",
    baseColor: { r: 0.38, g: 0.168, b: 0.172, a: 1, hex: null },
    metallic: 0,
    roughness: 0.35,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.mucosa",
    name: "human.mucosa",
    baseColor: GINGIVA_COLOR,
    metallic: 0,
    roughness: 0.4,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
];

const MUCOSA_FACTOR: readonly [number, number, number] = [
  GINGIVA_COLOR.r / DEFAULT_SKIN_RGB[0],
  GINGIVA_COLOR.g / DEFAULT_SKIN_RGB[1],
  GINGIVA_COLOR.b / DEFAULT_SKIN_RGB[2],
];

const DEFAULT_EYE: Parameters<typeof resolveHumanEye>[0] = { iris: "brown" };

/**
 * Colour a bound skin whose person states no authored pigmentation.
 *
 * Supplies default skin, eye and mouth materials, applies oral mucosa vertex
 * factors to mouth lining vertices, and paints default brown irises in O(V)
 * on eye globes.
 */
export function colorHumanSkin(
  { owners, coordinates }: { readonly owners: readonly string[]; readonly coordinates: ArrayLike<number> },
  eyes: readonly { readonly positions: ArrayLike<number>; readonly iris?: IHumanEyePiece["iris"] }[],
): {
  readonly materials: IAutoMovieModel["materials"];
  readonly skin: number[] | null;
  readonly eyes: readonly (number[] | null)[];
  readonly lining: number;
} {
  const liningOwner: readonly boolean[] = owners.map((name: string): boolean =>
    HUMAN_MOUTH_LINING_OWNERS.has(name),
  );
  let count: number = 0;
  let skin: number[] | null = null;
  for (let v: number = 0; v < coordinates.length; v += 3) {
    if (!liningOwner[coordinates[v]!]) continue;
    ++count;
    skin ??= new Array<number>(coordinates.length).fill(1);
    skin[v] = MUCOSA_FACTOR[0];
    skin[v + 1] = MUCOSA_FACTOR[1];
    skin[v + 2] = MUCOSA_FACTOR[2];
  }
  return {
    materials: DEFAULT_MATERIALS.map((entry) => ({ ...entry, baseColor: { ...entry.baseColor } })),
    skin,
    eyes: eyes.map(({ positions, iris }) =>
      iris ? paintGlobeDefault(positions, iris.side, iris.globe) : null,
    ),
    lining: count,
  };
}

function paintGlobeDefault(
  positions: ArrayLike<number>,
  side: "left" | "right",
  globe = resolveHumanEyeGlobe(),
): number[] {
  const look = resolveHumanEye(DEFAULT_EYE, side, 0);
  const { hypot }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  let equator: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    equator = Math.max(equator, hypot(positions[v + 1]!, positions[v + 2]!));
  if (equator <= 0)
    throw new RangeError("An iris needs a globe with a positive radius.");
  const limbus: number = (globe.limbusRadius * equator) / globe.radial;
  const pupil: number = globe.pupilRadius / globe.limbusRadius;
  const factors: number[] = new Array<number>(positions.length).fill(1);
  const { stroma, collarette } = look.palette;
  const { ring, limbalWidth, limbalDarkness } = look.pattern;
  for (let v: number = 0; v < positions.length; v += 3) {
    if (positions[v]! <= 0) continue;
    const r: number = hypot(positions[v + 1]!, positions[v + 2]!) / limbus;
    if (r >= 1.05) continue;
    const cover: number = 1 - smoothstep(0.95, 1.05, r);
    const black: number = 1 - smoothstep(pupil - 0.05, pupil + 0.05, r);
    const inner: number = ring * (1 - smoothstep(pupil + 0.08, pupil + 0.42, r));
    const outer: number = smoothstep(1 - limbalWidth, 1, r) * limbalDarkness;
    const gain: number = 1 - outer;
    for (let c: number = 0; c < 3; ++c) {
      const irisColor: number = Math.min(1, (stroma[c]! + (collarette[c]! - stroma[c]!) * inner) * gain);
      const rgb: number = irisColor + (0.001 - irisColor) * black;
      factors[v + c] = 1 + (rgb - 1) * cover;
    }
  }
  return factors;
}

function smoothstep(a: number, b: number, x: number): number {
  const t: number = (x - a) / (b - a);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}
