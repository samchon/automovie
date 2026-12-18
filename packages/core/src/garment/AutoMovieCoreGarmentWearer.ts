import type {
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentLeftAxis } from "../internal/garment-wearer/garmentLeftAxis";
import { garmentProfileWearer } from "../internal/garment-wearer/garmentProfileWearer";
import { garmentWearerRows } from "../internal/garment-wearer/garmentWearerRows";
import { garmentWearerSection } from "../internal/garment-wearer/garmentWearerSection";

/** Anatomical landmarks and physical skin points shared by garment consumers. */
export namespace AutoMovieCoreGarmentWearer {
  /** One simple closed transverse contour in the segment's own frame. */
  export interface ISection extends IAutoMovieGarmentSection {
    /** Local metres along left and front, with no repeated closing point. */
    readonly points: readonly IAutoMovieVector2[];
    /** Physical row pairs for the crossings, lower first. A vertex repeats its row. */
    readonly edges: readonly [number, number][];
    /** Unit vector towards anatomical left in the wearer's frame. */
    readonly left: IAutoMovieVector3;
    /** Unit vector towards the front in the wearer's frame. */
    readonly front: IAutoMovieVector3;
    /** Segment's transverse plane normal in the wearer's frame. */
    readonly up: IAutoMovieVector3;
    /** Orientation in the local left, front plane. */
    readonly winding: "cw" | "ccw";
  }

  /** Cut one closed contour through the centre in metres and split its arcs at both anatomical planes. */
  export function section(
    wearer: IAutoMovieGarmentWearer,
    center: IAutoMovieVector3,
    segment: "pelvis" | "thorax" = "pelvis",
  ): IAutoMovieResult<ISection, IAutoMovieGeometryError, null> {
    return prepareSection(wearer, segment)(center);
  }

  /**
   * Capture one pose, physical seam map and region for repeated transverse
   * cuts. Prepare again when any of those inputs changes. Each call returns
   * detached points, source edges and anatomical axes.
   */
  export function prepareSection(
    wearer: IAutoMovieGarmentWearer,
    segment: "pelvis" | "thorax" = "pelvis",
  ): (
    center: IAutoMovieVector3,
  ) => IAutoMovieResult<ISection, IAutoMovieGeometryError, null> {
    return garmentWearerSection(wearer, segment);
  }

  /** Project the selected span horizontally. A jointless support uses +X left and +Z front. */
  export function leftAxis(
    joints: IAutoMovieGarmentWearer["joints"],
    segment: "pelvis" | "thorax" = "pelvis",
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
    return garmentLeftAxis(joints, segment);
  }

  /**
   * Read a body's colliders as the surface a garment lies on, in the body's
   * rest frame. Each collider is closed by itself, so neighbours may overlap;
   * shapes for the simulation alone stay out.
   */
  export function body(
    body: Pick<IAutoMovieHumanCanonicalBody.IBody, "profile">,
  ): IAutoMovieResult<IAutoMovieGarmentWearer, IAutoMovieGeometryError, null> {
    return garmentProfileWearer(body.profile);
  }

  /**
   * Resolve only declared aliases. Prefer the first accepted copy of each
   * physical point, or its first copy when none are accepted. An identity
   * mapping needs no buffer. Throws for invalid or separated seam aliases.
   */
  export function rows(
    wearer: Pick<IAutoMovieGarmentWearer, "positions" | "physicalVertices">,
    accepts?: (row: number) => boolean,
  ): Uint32Array | undefined {
    return garmentWearerRows(wearer, accepts);
  }
}
