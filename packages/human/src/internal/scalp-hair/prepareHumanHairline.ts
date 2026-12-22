import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IHumanScalpTrace } from "../hair-surface/IHumanScalpTrace";
import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import { HUMAN_HAIRLINE } from "./HUMAN_HAIRLINE";
import type { IHumanHairline } from "./IHumanHairline";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";

/**
 * Follow the hairline around one head: forehead, temples, sideburns, over and
 * behind the ears, and nape.
 *
 * Port of `build_anatomical_6zone_scalp_prior` and the frame and ear extents of
 * `extract_topological_ear_pinna` in CharBaby's
 * src/charbaby/hair/canonical_scalp.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors). The source finds the ear by how far it stands off the
 * head. Here the ear is its own surface and is read directly. Without one the
 * source's own default ear applies. The scalp is where the source's probability
 * reaches its 0.35.
 *
 * `bellShaped` is the round line with its midline raised by the measured height
 * in the band that `generate_procedural_groom` in the same project's
 * procedural_corpus.py gives a widow's peak.
 *
 * The source also roots hair on the upper neck. This hair rides the head alone,
 * so a meridian ends where the traced head does.
 *
 * @param skin Rest skin, +X forward and +Y up.
 * @param shape Hairline with a sourced boundary.
 * @param eyes Height of the scalp's equator, in metres. The canonical head
 *   places it midway between chin and vertex.
 * @returns Polar angle of the hairline from +Y at each azimuth, radians, given
 *   the head the meridian runs over.
 */
export function prepareHumanHairline(
  skin: IHumanHairlineSkin,
  shape: "bellShaped" | "mShaped" | "round",
  eyes?: number,
): (azimuth: number, trace: IHumanScalpTrace) => number {
  const line: IHumanHairline = HUMAN_HAIRLINE[shape === "mShaped" ? "mShaped" : "round"];
  const { centre, half, ear }: IFrame = frameHead(skin);
  const bell: number = shape === "bellShaped" ? BELL / half[1] : 0;
  // Register the frontal rise to the same eye plane as the scalp meridians.
  // The source's temple blend returns to the measured ear frame at the corner.
  const offset: number = ((eyes ?? centre[1]) - centre[1]) / half[1];

  /** Height over the hairline's floor, in half heights of the head. */
  function rise(point: AutoMovieVector3Tuple): number {
    const axn: number = Math.abs(point[2] - centre[2]) / half[2];
    const yn: number = (centre[0] - point[0]) / half[0];
    const zn: number = (point[1] - centre[1]) / half[1];
    const recession: number = line.recession * band((axn - 0.56) / 0.18) * clip((-0.12 - yn) / 0.3);
    const corner: number = clip(pow(axn / 0.78, 1.75));
    const front: number = line.front + offset * (1 - corner) - line.corner * corner + recession +
      bell * band(axn / 0.16);
    const anterior: number = front -
      line.peakDepth * band((yn - ear.front - line.peak) / 0.22) * clip((axn - 0.52) / 0.18);

    const bottom: number = ear.bottom + line.sideburnEnd * (ear.top - ear.bottom);
    const down: number = clip((ear.top + 0.18 - zn) / Math.max(ear.top + 0.18 - bottom, 0.05));
    const fore: number = ear.front - line.sideburn + line.sideburnTaper * pow(down, 1.15);
    const sideburn: number = clip((yn - fore) / 0.065) * clip((ear.front + 0.04 - yn) / 0.045) *
      clip((axn - 0.54) / 0.12) * clip((ear.top + 0.26 - zn) / 0.14);

    const back: number = ear.back + line.behindEar;
    const round: number = pow(clip((yn - back) / Math.max(0.92 - back, 0.2)), 0.75);
    const nape: number = line.nape + line.napeTaper * clip(pow(axn / 0.65, 1.5));
    const posterior: number = (1 - round) * (0.35 * ear.top + 0.65 * line.mastoid) + round * nape;
    const behind: number = clip((yn - ear.back + 0.02) / 0.11);
    const over: number = clip((yn - ear.front + 0.08) / 0.12) * (1 - behind);

    const floor: number = (1 - over - behind) * anterior + over * (ear.top + line.overEar) + behind * posterior;
    return zn - floor * (1 - sideburn) - Math.min(floor, bottom) * sideburn;
  }

  const found: Map<number, number> = new Map();
  return (azimuth: number, trace: IHumanScalpTrace): number => {
    const known: number | undefined = found.get(azimuth);
    if (known !== undefined) return known;
    function haired(polar: number): boolean {
      const point: AutoMovieVector3Tuple | null = trace(azimuth, polar);
      return point !== null && rise(point) >= EDGE;
    }
    let inner: number = 0;
    let outer: number = STRIDE;
    while (outer < Math.PI && haired(outer)) {
      inner = outer;
      outer += STRIDE;
    }
    if (inner === 0) throw new Error("The head has no scalp at its crown.");
    while (outer - inner > 1e-6) {
      const middle: number = (inner + outer) / 2;
      if (haired(middle)) inner = middle;
      else outer = middle;
    }
    found.set(azimuth, inner);
    return inner;
  };
}

/** The head's box and its ears in that box. */
interface IFrame {
  readonly centre: AutoMovieVector3Tuple;
  /** Half extents, metres. */
  readonly half: AutoMovieVector3Tuple;
  readonly ear: {
    readonly front: number;
    readonly back: number;
    readonly top: number;
    readonly bottom: number;
  };
}

/**
 * Box the skin that hangs more on the head than 0.35, from the vertex to under
 * the chin, as the source boxes its cranium. This head also carries much of the
 * neck, so the box ends at the menton.
 */
function frameHead(skin: IHumanHairlineSkin): IFrame {
  const { positions }: ReturnType<typeof viewPreparedMesh> = viewPreparedMesh(skin.bodyMesh);
  const binding: IAutoMovieMeshSkin | null = skin.bodyMesh.skin;
  if (binding === null) throw new Error("A hairline needs a skinned head.");
  const stride: number = binding.influences ?? 4;
  const carried: Uint8Array = Uint8Array.from(
    binding.joints,
    (joint: string): number => (HEAD.test(joint) ? 1 : 0),
  );
  const boneIndices: ArrayLike<number> = binding.boneIndices;
  const weights: ArrayLike<number> = binding.weights;
  const vertexCount: number = positions.length / 3;
  let low0: number = Infinity;
  let low2: number = Infinity;
  let high0: number = -Infinity;
  let high1: number = -Infinity;
  let high2: number = -Infinity;
  const chin: number = skin.mouth.menton[1] / 1000;
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const v3: number = 3 * vertex;
    const py: number = positions[v3 + 1]!;
    if (py < chin) continue;
    let weight: number = 0;
    const slotEnd: number = stride * (vertex + 1);
    for (let slot: number = stride * vertex; slot < slotEnd; ++slot)
      if (carried[boneIndices[slot]!] === 1) weight += weights[slot]!;
    if (weight <= 0.35) continue;
    const px: number = positions[v3]!;
    const pz: number = positions[v3 + 2]!;
    if (px < low0) low0 = px;
    if (pz < low2) low2 = pz;
    if (px > high0) high0 = px;
    if (py > high1) high1 = py;
    if (pz > high2) high2 = pz;
  }
  const centre: AutoMovieVector3Tuple = [
    (low0 + high0) / 2,
    (chin + high1) / 2,
    (low2 + high2) / 2,
  ];
  const half: AutoMovieVector3Tuple = [
    (high0 - low0) / 2,
    (high1 - chin) / 2,
    (high2 - low2) / 2,
  ];
  // Detect overflow in head bounding-box extents.
  if (
    half[0] <= 0 || half[0] === Infinity ||
    half[1] <= 0 || half[1] === Infinity ||
    half[2] <= 0 || half[2] === Infinity
  )
    throw new Error("A hairline needs a head of finite size.");

  const isEar: Uint8Array = Uint8Array.from(
    skin.owners,
    (owner: string): number => (EARS.has(owner) ? 1 : 0),
  );
  const coordinates: ArrayLike<number> = skin.coordinates;
  const backs: number[] = [];
  const heights: number[] = [];
  const cx: number = centre[0];
  const cy: number = centre[1];
  const invHalf0: number = 1 / half[0];
  const invHalf1: number = 1 / half[1];
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const v3: number = 3 * vertex;
    if (isEar[coordinates[v3]!] !== 1) continue;
    backs.push((cx - positions[v3]!) * invHalf0);
    heights.push((positions[v3 + 1]! - cy) * invHalf1);
  }
  if (backs.length < 8)
    return { centre, half, ear: { front: -0.02, back: 0.38, top: 0.25, bottom: -0.36 } };
  return {
    centre,
    half,
    ear: {
      front: quantile(backs, 0.02), back: quantile(backs, 0.98),
      top: quantile(heights, 0.985), bottom: quantile(heights, 0.015),
    },
  };
}

/** Quantile by linear interpolation, as `numpy.percentile` takes it. */
function quantile(values: number[], share: number): number {
  values.sort((a: number, b: number): number => a - b);
  const at: number = share * (values.length - 1);
  const below: number = Math.floor(at);
  const next: number = values[Math.min(below + 1, values.length - 1)]!;
  return values[below]! + (at - below) * (next - values[below]!);
}

const pow: typeof AutoMovieGeometryMath.pow = AutoMovieGeometryMath.pow;

function band(distance: number): number {
  return Math.exp(-distance * distance);
}

function clip(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Rise of a bell-shaped midline above the average hairline, metres.
 * Source: Zhang et al. 2026, PMC13597767, figure 1: "approximately 2 cm higher
 * than the population average".
 */
const BELL: number = 0.02;

/**
 * Lowest rise of the scalp. The source's probability is a logistic 0.065 wide,
 * and its `build_canonical_scalp_map` admits it from 0.35.
 */
const EDGE: number = 0.065 * Math.log(0.35 / 0.65);

/** Search step along a meridian, a degree: 1.5 mm of skin, under every zone. */
const STRIDE: number = Math.PI / 180;

/** The head joint and the joints it carries. */
const HEAD: RegExp = /^(head|jaw|tongue\w*|(left|right)(Eye|UpperLid|LowerLid))$/u;

/** Ear surfaces of the generated and the native head. */
const EARS: ReadonlySet<string> = new Set(["auricle.left", "auricle.right", "ear", "ear.mirror"]);
