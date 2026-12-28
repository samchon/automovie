import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanHairline,
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import { listLinkParents } from "../skin-rig/listLinkParents";
import { HUMAN_DEFAULT_HAIRLINES } from "./HUMAN_DEFAULT_HAIRLINES";
import type { IHumanHairline } from "./IHumanHairline";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";

/**
 * Follow the hairline around one head: forehead, temples, sideburns, over and
 * behind the ears, and nape.
 *
 * The ear is a surface of its own and is read directly. Without one the source's
 * default ear applies. The scalp is where the source's probability reaches 0.35.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the scalp of six zones,
 *   and the frame and the extents of the ear, ported. It finds the ear by how far it stands
 *   off the head. Also the band in which the middle of the hairline rises
 *
 * @param skin Rest skin, +X forward and +Y up.
 * @param shape Label of the hairline.
 * @param eyes Height of the scalp's equator, in metres. The canonical head
 *   places it midway between chin and vertex.
 * @param raised Height by which the forehead's line has moved up, metres.
 * @returns Height of a point of the head over the hairline, metres, negative
 *   outside it.
 */
export function prepareHumanHairline(
  skin: IHumanHairlineSkin,
  shape: AutoMovieHumanHairline,
  eyes?: number,
  raised: number = 0,
): (point: AutoMovieVector3Tuple) => number {
  const line: IHumanHairline = HUMAN_DEFAULT_HAIRLINES[shape];
  const { centre, half, ear }: IFrame = frameHead(skin);
  const bell: number = line.bell / half[1];
  // Register the frontal rise to the same eye plane as the scalp meridians.
  // The source's temple blend returns to the measured ear frame at the corner.
  const offset: number = ((eyes ?? centre[1]) - centre[1]) / half[1];
  const retreat: number = raised / half[1];

  /** Height over the hairline's floor, in half heights of the head. */
  function rise(point: AutoMovieVector3Tuple): number {
    const axn: number = Math.abs(point[2] - centre[2]) / half[2];
    const yn: number = (centre[0] - point[0]) / half[0];
    const zn: number = (point[1] - centre[1]) / half[1];
    const recession: number = line.recession *
      band((axn - 0.56) / 0.18) *
      clip((-0.12 - yn) / 0.3);
    const corner: number = clip(pow(axn / 0.78, line.arch));
    const front: number = line.front + offset * (1 -
      corner) - line.corner * corner + recession + retreat +
      bell * band(axn / 0.12);
    const anterior: number = front -
      line.peakDepth * band((yn - ear.front - line.peak) / 0.22) * clip((axn - 0.52) / 0.18);

    const bottom: number = ear.bottom +
      line.sideburnEnd * (ear.top -
      ear.bottom);
    const down: number = clip(
      (ear.top + 0.18 - zn) / Math.max(ear.top + 0.18 - bottom, 0.05),
    );
    const fore: number = ear.front - line.sideburn +
      line.sideburnTaper * pow(down, 1.15);
    const sideburn: number = clip((yn - fore) / 0.065) * clip((ear.front + 0.04 - yn) / 0.045) *
      clip((axn - 0.54) / 0.12) * clip((ear.top + 0.26 - zn) / 0.14);

    const back: number = ear.back + line.behindEar;
    const round: number = pow(
      clip((yn - back) / Math.max(0.92 - back, 0.2)),
      0.75,
    );
    const nape: number = line.nape +
      line.napeTaper * clip(pow(axn / 0.65, 1.5));
    const posterior: number = (1 -
      round) * (0.35 * ear.top +
      0.65 * line.mastoid) +
      round * nape;
    const behind: number = clip((yn - ear.back + 0.02) / 0.11);
    const over: number = clip((yn - ear.front + 0.08) / 0.12) * (1 - behind);

    const floor: number = (1 -
      over -
      behind) * anterior +
      over * (ear.top +
      line.overEar) +
      behind * posterior;
    return zn - floor * (1 - sideburn) - Math.min(floor, bottom) * sideburn;
  }

  return (point: AutoMovieVector3Tuple): number => half[1] *
    (rise(point) -
    EDGE);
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
 * neck, so the box ends at the menton. The ears set their own boundaries
 * within this frame. Their projection cannot widen or shift the cranium.
 */
function frameHead(skin: IHumanHairlineSkin): IFrame {
  const { positions }: IAutoMovieMesh = skin.bodyMesh;
  const binding: IAutoMovieMeshSkin | null = skin.bodyMesh.skin;
  if (binding === null) throw new Error("A hairline needs a skinned head.");
  const stride: number = binding.influences ?? 4;
  const parents: ReadonlyMap<string, string | null> = listLinkParents(
    skin.model.rig!.rig,
  );
  /** Whether a joint is the head or one that it carries. */
  function hangs(joint: string): boolean {
    const parent: string | null | undefined = parents.get(joint);
    return joint === "head" || (typeof parent === "string" && hangs(parent));
  }
  const carried: Uint8Array = Uint8Array.from(
    binding.joints,
    (joint: string): number => (hangs(joint) ? 1 : 0),
  );
  const boneIndices: ArrayLike<number> = binding.boneIndices;
  const weights: ArrayLike<number> = binding.weights;
  const vertexCount: number = positions.length / 3;
  const isEar: Uint8Array = Uint8Array.from(
    skin.owners,
    (owner: string): number => (HUMAN_EAR_OWNERS.has(owner) ? 1 : 0),
  );
  const coordinates: ArrayLike<number> = skin.coordinates;
  const earX: number[] = [];
  const earY: number[] = [];
  let low0: number = Infinity;
  let low2: number = Infinity;
  let high0: number = -Infinity;
  let high1: number = -Infinity;
  let high2: number = -Infinity;
  const chin: number = skin.mouth.menton[1] / 1000;
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const v3: number = 3 * vertex;
    if (isEar[coordinates[v3]!] === 1) {
      earX.push(positions[v3]!);
      earY.push(positions[v3 + 1]!);
      continue;
    }
    const py: number = positions[v3 + 1]!;
    if (py < chin - CHIN_EPS) continue;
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

  if (earX.length < 8)
    return { centre, half, ear: { front: -0.02, back: 0.38, top: 0.25, bottom: -0.36 } };
  const cx: number = centre[0];
  const cy: number = centre[1];
  const invHalf0: number = 1 / half[0];
  const invHalf1: number = 1 / half[1];
  const backs: number[] = new Array<number>(earX.length);
  const heights: number[] = new Array<number>(earY.length);
  for (let i: number = 0; i < earX.length; ++i) {
    backs[i] = (cx - earX[i]!) * invHalf0;
    heights[i] = (earY[i]! - cy) * invHalf1;
  }
  backs.sort((a, b) => a - b);
  heights.sort((a, b) => a - b);
  return {
    centre,
    half,
    ear: {
      front: quantile(backs, 0.02),
      back: quantile(backs, 0.98),
      top: quantile(heights, 0.985),
      bottom: quantile(heights, 0.015),
    },
  };
}

/**
 * Quantile by linear interpolation, as `numpy.percentile` takes it.
 *
 * @reference [NumPy](https://github.com/numpy/numpy): the percentile
 */
function quantile(values: readonly number[], share: number): number {
  const at: number = share * (values.length - 1);
  const below: number = Math.floor(at);
  const next: number = values[Math.min(below + 1, values.length - 1)]!;
  return values[below]! + (at - below) * (next - values[below]!);
}

const pow: typeof AutoMovieGeometryMath.pow = AutoMovieGeometryMath.pow;

function band(distance: number): number {
  return AutoMovieGeometryMath.exp(-distance * distance);
}

function clip(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Lowest rise of the scalp. The source's probability is a logistic 0.065 wide,
 * and its `build_canonical_scalp_map` admits it from 0.35.
 */
const EDGE: number = 0.065 * AutoMovieGeometryMath.log(0.35 / 0.65);

/** Rounding margin for menton millimetres converted back to metres, metres. */
const CHIN_EPS: number = 1e-12;
