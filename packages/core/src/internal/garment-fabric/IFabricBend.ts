import type { ISoftBodyDihedralFold } from "../soft-body-bending/ISoftBodyDihedralFold";

export interface IFabricBend {
  readonly vertices: readonly number[];
  readonly stiffness: number;
  readonly angle: ISoftBodyDihedralFold["angle"];
  readonly gradient: ISoftBodyDihedralFold["gradient"];
}
