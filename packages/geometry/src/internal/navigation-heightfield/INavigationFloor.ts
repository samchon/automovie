// Coordinates relative to the tile origin. XZ cells are square. Headroom
// uses the vertical voxel unit and is unbounded above the last solid.
export interface INavigationFloor {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly headroom: number;
}
