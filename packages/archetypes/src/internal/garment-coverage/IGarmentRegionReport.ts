import type { IGarmentOpening } from "./IGarmentOpening";
import type { IGarmentWitnessReport } from "./IGarmentWitnessReport";

/** Coverage evidence of one requirement. */
export interface IGarmentRegionReport {
  /** Requirement name. */
  name: string;

  /**
   * The region is nonempty, a listed panel is present, every listed panel is
   * bound, no opening or uncovered vertex exists, the covered area reaches the
   * required area and every witness passed or is concealed.
   */
  success: boolean;

  /** No shell named by the requirement is present. */
  missing: boolean;

  /** Region area on the measured skin in square metres. */
  requiredArea: number;

  /**
   * Area of held listed panel triangles inside the region in square metres,
   * once per overlapping layer, measured on their skin triangles.
   */
  coveredArea: number;

  /**
   * Required skin points that no held listed panel triangle reaches, each as
   * its lowest render vertex, ascending.
   */
  uncovered: number[];

  /** Listed panel boundary edges inside the region, by shell then edge order. */
  openings: IGarmentOpening[];

  witnesses: IGarmentWitnessReport;
}
