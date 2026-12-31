import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector2,
} from "@automovie/interface";

/**
 * Loft corresponding corners in link metres, closing both convex ends.
 *
 * The side follows the positive outline and then +Z. The sheet shares its
 * first rail with the chosen outline corner. Reflection reverses each triangle
 * once to keep the same outside. Contact and drawing use the same triangles.
 */
export function buildFigureBranch(
  { sections, membrane }: IAutoMovieHumanBranch,
  id: string,
  reflected: boolean,
): IAutoMovieRigSolidMesh[] {
  const count: number = sections[0]!.outline.length;
  const shell: IAutoMovieRigSolidMesh = mesh(id, count, true);
  const sheet: IAutoMovieRigSolidMesh | undefined = membrane &&
    mesh(id + "/sheet", 2, false);
  for (const [i, { at, outline }] of sections.entries()) {
    for (const [j, point] of outline.entries())
      vertex(shell, i * count + j, point, at);
    if (sheet && membrane) {
      vertex(sheet, i * 2, outline[membrane.corner]!, at);
      vertex(sheet, i * 2 + 1, membrane.edge[i]!, at);
    }
  }
  return sheet ? [shell, sheet] : [shell];

  function vertex(
    part: IAutoMovieRigSolidMesh,
    i: number,
    { x, y }: IAutoMovieVector2,
    z: number,
  ): void {
    part.positions[3 * i] = reflected ? -x : x;
    part.positions[3 * i + 1] = y;
    part.positions[3 * i + 2] = z;
  }

  function mesh(
    name: string,
    width: number,
    closed: boolean,
  ): IAutoMovieRigSolidMesh {
    const spans: number = sections.length - 1;
    const strips: number = closed ? width : width - 1;
    const caps: number = closed ? width - 2 : 0;
    const indices: Uint32Array = new Uint32Array(6 * (spans * strips + caps));
    let next: number = 0;
    function face(a: number, b: number, c: number): void {
      indices[next++] = a;
      indices[next++] = reflected ? c : b;
      indices[next++] = reflected ? b : c;
    }
    for (let row = 0; row < spans; ++row)
      for (let k = 0; k < strips; ++k) {
        const a: number = row * width + k;
        const b: number = row * width + (k + 1) % width;
        face(a, b, a + width);
        face(b, b + width, a + width);
      }
    const end: number = spans * width;
    for (let k = 1; k <= caps; ++k) {
      face(0, k + 1, k);
      face(end, end + k, end + k + 1);
    }
    return {
      kind: "mesh",
      id: name,
      material: "branch",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      positions: new Float64Array(3 * width * sections.length),
      indices,
      closed,
    };
  }
}
