/**
 * Shared rest-skin acceleration structure serving both watertight ray-parity
 * inside checks (`isInsideHumanSkin`) and nearest-hit ray casts
 * (`castHumanSkinRay`) from one static BVH build.
 */
export interface IHumanRestMeshQuery {
  /** Whether `point` lies inside the closed skin via the positive `(1, 1, 1)` parity ray. */
  isInside(point: readonly [number, number, number]): boolean;
  /** Distance along unit `direction` from `origin` to the nearest hit ahead (`> 1e-9`), or `Infinity`. */
  cast(
    origin: readonly [number, number, number],
    direction: readonly [number, number, number],
  ): number;
}
