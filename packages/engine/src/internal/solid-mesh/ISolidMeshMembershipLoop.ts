import type {
  IAutoMovieSolidCycle,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

/** One loop's membership reading for a failure explanation. */
export interface ISolidMeshMembershipLoop {
  index: number;
  kind: IAutoMovieSolidMesh.ILoop["kind"];
  kept: boolean;
  centre: [number, number];
  foot: IAutoMovieSolidCycle.IFoot | null;
  edge: [number, number][];
}
