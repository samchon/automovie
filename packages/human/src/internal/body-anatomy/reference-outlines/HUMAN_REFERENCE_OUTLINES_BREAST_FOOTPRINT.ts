import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/**
 * The breast's footprint about the bust point, women. The lateral edge is
 * where the setback reaches the amplitude, and the chest wall curves back
 * laterally, so the lateral edge is the near bound of the base, not the
 * anterior axillary line.
 */
export const HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT: IAutoMovieHumanReferenceOutlineTypes.IFootprint =
  {
    reading: "test_human_estimate_mass_footprints",
    normalization:
      "per stature; amplitude the bust point's projection over the wall's line (the inframammary fold to the back hull's first vertex above, in the point's sagittal plane); up and down the edges' heights from the bust point along that profile; lateral and medial the distances in the bust's section to where the setback reaches the amplitude; halfPointWidth the bust point's distance from the median plane",
    consumers: "trunk/AutoMovieHumanMassInterim.breast and breastAmplitude",
    people:
      "two women (f1, f2), three sides; m2's one breast reads 0.0009 of stature, no mass",
    values: {
      amplitude: 0.0101,
      up: 0.0254,
      down: 0.0254,
      lateral: 0.0102,
      medial: 0.0172,
      halfPointWidth: 0.0374,
    },
    spreads: {
      amplitude: 0.0058,
      up: 0.0068,
      down: 0.0089,
      lateral: 0.0027,
      medial: 0.0141,
      halfPointWidth: 0.0017,
    },
  };
