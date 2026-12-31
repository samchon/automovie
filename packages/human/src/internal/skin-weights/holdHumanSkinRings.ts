import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "../garment-wearer/IHumanSkinContour";
import type { IHumanSkinPlane } from "../garment-wearer/IHumanSkinPlane";
import { findHumanSkinTape } from "../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../garment-wearer/prepareHumanSkinContours";
import type { IHumanSkinHold } from "./IHumanSkinHold";

/** Way by which a ring moves on where it does not lie clear of the rest of the body, metres. */
const STEP: number = 0.01;
/** Moves after which there is no such ring, and the skin blends there as elsewhere. */
const STEPS: number = 20;
/** Share of a step to which the place is found where a ring lies clear at first. */
const FINEST: number = 0.1;
const LEVEL: IHumanSkinPlane = {
  left: { x: 0, y: 0, z: -1 },
  front: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
};

/**
 * Find the vertices of the rings of skin at which the turns of the limbs end.
 *
 * A ring is every vertex of the faces that its plane cuts, so no heat passes from one side of it to the other. One round a
 * limb goes farther out until it no longer runs round the trunk, and one round the trunk goes down until it runs round no
 * limb. Where both meet, the limb has the vertex, because its tape is a measure.
 *
 * @param rest The bones of the bound skin, metres.
 * @param onTrunkPlane Reports the final height in skin space of each successful
 *   trunk cut, before any shared vertices are assigned to the limbs.
 * @param onBand Reports the original triangles crossed by a successful cut,
 *   or distinguishes a joined contour from a cut with no contour at all.
 * @returns The bone round which the ring of each such vertex runs, by vertex, and the bones round which no ring lies clear.
 */
export function holdHumanSkinRings({ positions, indices, rest, holds, onTrunkPlane, onBand }: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly rest: readonly Pick<IAutoMovieResolvedBone, "bone" | "worldPosition">[];
  readonly holds: readonly IHumanSkinHold[];
  readonly onTrunkPlane?: (bone: string, height: number) => void;
  readonly onBand?: (bone: string, band: readonly number[] | "missing" | "joined") => void;
}): { readonly held: ReadonlyMap<number, string>; readonly missing: readonly string[] } {
  const held: Map<number, string> = new Map();
  if (holds.length === 0) return { held, missing: [] };
  let ground: number = Infinity;
  for (let i: number = 1; i < positions.length; i += 3)
    ground = Math.min(ground, positions[i]!);
  const places: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    rest.map(({ bone, worldPosition }) => [bone, worldPosition]),
  );
  const cut: ReturnType<typeof prepareHumanSkinContours> =
    prepareHumanSkinContours({
      positions: positions instanceof Float64Array ? positions : Float64Array.from(positions),
      indices: indices instanceof Uint32Array ? indices : Uint32Array.from(indices),
    });
  const limbs: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = holds.flatMap(
    ({ bone, toward }) =>
      toward === null ? [] : [[places.get(bone)!, places.get(toward)!] as const],
  );

  let found: boolean = false;
  /** The ring of the trunk at a height, or `null` where it runs round a limb too. */
  const roundTrunk = (
    { x }: IAutoMovieVector3,
    height: number,
  ): IHumanSkinContour | null => {
    const point: IAutoMovieVector3 = { x, y: height, z: 0 };
    const contours: readonly IHumanSkinContour[] = cut(point, LEVEL.up);
    const own: IHumanSkinContour | undefined = findHumanSkinTape(
      contours,
      point,
      LEVEL,
    )?.contour;
    const joined: boolean = limbs.some(([from, to]) => {
      const share: number = (from.y - height) / (from.y - to.y);
      return share > 0 && share < 1 && findHumanSkinTape(contours, AutoMovieGeometryVector3.addScaled(from, AutoMovieGeometryVector3.subtract(to, from), share), LEVEL)?.contour === own;
    });
    if (own && joined) found = true;
    return own && !joined ? own : null;
  };
  /** The ring of a limb at a way from its joint, or `null` where it also runs over the middle of the body. */
  const roundLimb = (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    way: number,
  ): IHumanSkinContour | null => {
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(to, from));
    const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.cross(up, LEVEL.front), up),
    );
    const point: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(from, up, way);
    const own: IHumanSkinContour | undefined = findHumanSkinTape(
      cut(point, up),
      point,
      { left: AutoMovieGeometryVector3.cross(up, front), front, up },
    )?.contour;
    if (!own || own.points.every(({ z }) => z * from.z >= 0)) return own ?? null;
    found = true;
    return null;
  };

  const trunkFirst: readonly IHumanSkinHold[] = [...holds].sort(
    (a, b) => Number(a.toward !== null) - Number(b.toward !== null),
  );
  const missing: string[] = [];
  for (const { bone, toward, height } of trunkFirst) {
    found = false;
    const from: IAutoMovieVector3 = places.get(bone)!;
    const ringAt = (step: number): IHumanSkinContour | null => (toward === null
      ? roundTrunk(from, ground + height - step * STEP)
      : roundLimb(
          from,
          places.get(toward)!,
          from.y - ground - height + step * STEP,
        ));
    let step: number = 0;
    let ring: IHumanSkinContour | null = ringAt(step);
    while (ring === null && ++step < STEPS) ring = ringAt(step);
    if (ring === null) {
      missing.push(bone);
      onBand?.(bone, found ? "joined" : "missing");
      continue;
    }
    // The ring lies clear from somewhere between the last two steps. Two people who differ by a hair get rings as near to each other.
    if (step > 0) for (let half: number = 1 / 2; half > FINEST; half /= 2) {
      const nearer: IHumanSkinContour | null = ringAt(step - half);
      if (nearer) [ring, step] = [nearer, step - half];
    }
    if (toward === null) onTrunkPlane?.(bone, ground + height - step * STEP);
    for (const face of ring.faces)
      for (const k of [0, 1, 2]) held.set(indices[3 * face + k]!, bone);
    onBand?.(bone, ring.faces);
  }
  return { held, missing };
}
