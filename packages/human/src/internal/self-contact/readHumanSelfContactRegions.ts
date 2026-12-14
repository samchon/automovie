import type {
  IAutoMovieHelperBone,
  IAutoMovieMeshSkin,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";

/**
 * Split a skinned body and its parts into self-contact regions.
 *
 * A body vertex belongs to the region of the joint its largest weight binds,
 * the first of equal weights; a roll helper's vertex to the bone the helper
 * rolls, since a twist helper only shares out its bone's roll; a vertex of a
 * `lining` owner to `lining`. Each part's vertices, following the body's in
 * order, belong to the region of its name. Regions are numbered as the
 * skin's joints first meet them, then `lining`, then the parts.
 */
export function readHumanSelfContactRegions(input: {
  skin: Pick<
    IAutoMovieMeshSkin,
    "joints" | "rollHelpers" | "boneIndices" | "weights" | "influences"
  >;
  helpers?: readonly Pick<IAutoMovieHelperBone, "bone" | "parent" | "twistSwing">[];
  owners: readonly string[];
  coordinates: ArrayLike<number>;
  lining: ReadonlySet<string>;
  parts: readonly { name: string; vertexCount: number }[];
}): { regions: string[]; vertexRegions: Int32Array } {
  const regions: string[] = [];
  const numbers: Map<string, number> = new Map();
  const number = (name: string): number => {
    let found: number | undefined = numbers.get(name);
    if (found === undefined) {
      found = regions.length;
      regions.push(name);
      numbers.set(name, found);
    }
    return found;
  };
  const rolled: Map<string, string> = new Map(
    (input.skin.rollHelpers ?? []).map(
      (helper: IAutoMovieSkinRollHelper): [string, string] => [
        helper.name,
        helper.parent,
      ],
    ),
  );
  // Skeleton helpers are parent-first. A twist-swing corrective helper rides
  // the parent bone by half of its source bone's swing and carries the source's
  // skin; other helpers belong to their carrying body bone.
  for (const helper of input.helpers ?? []) {
    const carrier: string = helper.twistSwing?.source ?? helper.parent;
    rolled.set(helper.bone, rolled.get(carrier) ?? carrier);
  }
  const jointRegions: number[] = input.skin.joints.map(
    (joint: string): number => number(rolled.get(joint) ?? joint),
  );
  const ownerLining: boolean[] = input.owners.map((owner: string): boolean =>
    input.lining.has(owner),
  );
  const lining: number = ownerLining.some(Boolean) ? number("lining") : -1;
  const bodyCount: number = input.coordinates.length / 3;
  const vertexRegions: Int32Array = new Int32Array(
    bodyCount +
      input.parts.reduce(
        (sum: number, part): number => sum + part.vertexCount,
        0,
      ),
  );
  const stride: number =
    input.skin.influences ??
    (bodyCount > 0 ? input.skin.boneIndices.length / bodyCount : 4);
  // Sum weights per contact region across all influence slots so multi-helper
  // 8-slot rows assign each vertex to its true dominant anatomical region
  // (keeping the first joint on exact ties).
  const regionWeights: Float64Array = new Float64Array(regions.length);
  const touched: number[] = [];
  for (let v: number = 0; v < bodyCount; ++v) {
    if (ownerLining[input.coordinates[3 * v]!] === true) {
      vertexRegions[v] = lining;
      continue;
    }
    const off: number = stride * v;
    touched.length = 0;
    for (let k: number = 0; k < stride; ++k) {
      const w: number = input.skin.weights[off + k]!;
      if (!(w > 0)) continue;
      const r: number = jointRegions[input.skin.boneIndices[off + k]!]!;
      if (regionWeights[r] === 0) touched.push(r);
      regionWeights[r] = regionWeights[r]! + w;
    }
    let bestRegion: number = jointRegions[input.skin.boneIndices[off]!]!;
    let bestWeight: number = -1;
    for (const r of touched) {
      const w: number = regionWeights[r]!;
      if (w > bestWeight) {
        bestWeight = w;
        bestRegion = r;
      }
      regionWeights[r] = 0;
    }
    vertexRegions[v] = bestRegion;
  }
  let at: number = bodyCount;
  for (const part of input.parts) {
    vertexRegions.fill(number(part.name), at, at + part.vertexCount);
    at += part.vertexCount;
  }
  return { regions, vertexRegions };
}
