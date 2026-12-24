import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

/** A solved material as a performance shows it at a film second. */
export interface IPlayedMaterial {
  readonly wearer: string | undefined;
  positions(seconds: number): number[];
  /** A named rim, or null for an unknown name. */
  rim(name: string, seconds: number): IAutoMovieVector3[] | null;
  load(
    performer: string,
    side: "left" | "right",
    seconds: number,
  ): IAutoMovieVector3;
  surface(
    seconds: number,
  ): ReturnType<ReturnType<typeof Soft.prepareSoftBodySurfaceGeometry>>;
  /** A named site, null while the cloth is folded to nothing there and undefined for an unknown name. */
  site(
    id: string,
    seconds: number,
  ): IAutoMovieRigidTransform | null | undefined;
}
