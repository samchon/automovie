import type {
  IAutoMovieConvexSpaceCell,
  IAutoMovieHalfSpacePlane,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The volume of a room as one convex prism in the world for each triangle of its
 * plan.
 *
 * Ports `buildingPrismCells` of automovie `aae68a6b2c`
 * (`building-construction/buildingPrismCells.ts`).
 *
 * @param region The room's plan.
 * @param place Takes a point of the upright building to the world.
 * @param bottom Height of its floor in the building, metres.
 * @param height Its clear height, metres.
 */
export function prismBuildingCells(
  region: IAutoMovieRegionTriangulation,
  place: (point: IAutoMovieVector3) => IAutoMovieVector3,
  bottom: number,
  height: number,
): IAutoMovieConvexSpaceCell[] {
  const points: IAutoMovieVector3[] = region.points.map(
    ({ x, y }: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
      place({ x, y: bottom, z: y }),
  );
  const cells: IAutoMovieConvexSpaceCell[] = [];
  for (let index: number = 0; index < region.triangles.length; index += 3) {
    const corners: IAutoMovieVector3[] = region.triangles
      .slice(index, index + 3)
      .map((at: number): IAutoMovieVector3 => points[at]!);
    const floor: number = corners[0]!.y;
    const planes: IAutoMovieHalfSpacePlane[] = [
      { normal: { x: 0, y: -1, z: 0 }, offset: -floor },
      { normal: { x: 0, y: 1, z: 0 }, offset: floor + height },
      ...corners.map(
        (from: IAutoMovieVector3, at: number): IAutoMovieHalfSpacePlane => {
          const to: IAutoMovieVector3 = corners[(at + 1) % 3]!;
          const length: number = Math.hypot(to.x - from.x, to.z - from.z);
          const x: number = (to.z - from.z) / length;
          const z: number = (from.x - to.x) / length;
          return { normal: { x, y: 0, z }, offset: x * from.x + z * from.z };
        },
      ),
    ];
    cells.push({ id: String(index / 3), planes });
  }
  return cells;
}
