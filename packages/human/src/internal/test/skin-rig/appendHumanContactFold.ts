import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Sides of each ring of the fold. */
const SIDES: number = 16;

/** Rings of the fold, a metre per eight rings from its foot to its tip. */
const RINGS: number = 17;

/** Height of the fold's foot below the figure's origin, metres. */
const FOOT: number = -3;

/**
 * Append to a synthetic figure's body an open tube of radius 0.2 m from 3 m to
 * 1 m below its origin, hinged at a new `spine` link halfway up, whose halves
 * are two implicit contact regions carried by `hips` and `spine`.
 *
 * The spine's weight rises by smoothstep across the half metre about the
 * hinge, and the ring at the hinge belongs to neither region. Flexing `spine`
 * by 150 degrees folds the upper half onto the lower one, so the renderer's
 * contact projection writes the body's own pieces, far from the figure's
 * face. The tube's vertices belong to the first owner and keep unit colour
 * factors when the body carries colours.
 *
 * @param mesh The body, indexed, skinned with plain arrays and without
 *   normals or texture coordinates; extended in place.
 * @param coordinates The body's owner coordinates, three per vertex;
 *   extended in place.
 * @returns The `spine` link that the figure's rig needs on its `hips` at the origin.
 */
export function appendHumanContactFold(
  mesh: IAutoMovieMesh,
  coordinates: number[],
): { readonly link: string; readonly parent: string; readonly at: IAutoMovieVector3; readonly most: number } {
  const { skin, indices }: IAutoMovieMesh = mesh;
  if (
    skin === null || indices === null || mesh.normals !== null || mesh.uvs !== null ||
    !Array.isArray(skin.boneIndices) || !Array.isArray(skin.weights) ||
    !Array.isArray(mesh.positions) || !Array.isArray(indices) ||
    (mesh.colors !== undefined && !Array.isArray(mesh.colors))
  )
    throw new Error("The fold extends an indexed body skinned with plain arrays.");
  const base: number = mesh.positions.length / 3;
  const hips: number = skin.joints.push("hips") - 1;
  const spine: number = skin.joints.push("spine") - 1;
  // Region fitting reads only the fold's own normals, which point radially.
  const normals: number[] = new Array<number>(mesh.positions.length).fill(0);
  const vertexRegions: number[] = new Array<number>(base).fill(-1);
  for (let ring: number = 0; ring < RINGS; ++ring) {
    const height: number = (2 * ring) / (RINGS - 1);
    const t: number = Math.min(1, Math.max(0, (height - 0.75) / 0.5));
    const child: number = AutoMovieGeometryUnitStepOperations.smoothstep(t);
    for (let side: number = 0; side < SIDES; ++side) {
      const angle: number = (2 * Math.PI * side) / SIDES;
      const x: number = AutoMovieGeometryMath.cos(angle);
      const z: number = AutoMovieGeometryMath.sin(angle);
      mesh.positions.push(0.2 * x, FOOT + height, 0.2 * z);
      normals.push(x, 0, z);
      skin.boneIndices.push(hips, spine, 0, 0);
      skin.weights.push(1 - child, child, 0, 0);
      mesh.colors?.push(1, 1, 1);
      coordinates.push(0, 0, 0);
      vertexRegions.push(ring < 8 ? 0 : ring > 8 ? 1 : -1);
    }
  }
  // Counter-clockwise seen from outside, as the renderer's tube winds.
  for (let ring: number = 0; ring + 1 < RINGS; ++ring)
    for (let side: number = 0; side < SIDES; ++side) {
      const a: number = base + ring * SIDES + side;
      const b: number = base + ring * SIDES + ((side + 1) % SIDES);
      indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map((region: number): IAutoMovieImplicitRegion => {
    const field: IAutoMovieImplicitRegion | null = AutoMovieGeometryImplicitSkinning.fitRegion(
      mesh.positions,
      normals,
      vertexRegions.flatMap((owner: number, vertex: number): number[] => owner === region ? [vertex] : []),
      [0, FOOT + region, 0, 0, FOOT + region + 1, 0],
      [region === 1, region === 0],
      40,
      0.05, // Cut one twentieth at the hinge only, as on the body's joined regions.
    );
    if (field === null) throw new Error(`The fold's region ${region} has no field.`);
    return field;
  });
  mesh.contact = { regions, vertexRegions, carriers: ["hips", "spine"], pairs: [[0, 1]], clearance: 0.00025 };
  return { link: "spine", parent: "hips", at: { x: 0, y: FOOT + 1, z: 0 }, most: 150 };
}
