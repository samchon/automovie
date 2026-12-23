/**
 * Independently negotiable features of a portable delivery.
 *
 * @todo Waits for the engine to carry fire, smoke and dust as one volume of
 *   fields; then `flames` goes, and a delivery negotiates that volume.
 */
export type AutoMovieExportFeature =
  | "geometry"
  | "hierarchy"
  | "skin"
  | "influences"
  | "dual-quaternion"
  | "strain"
  | "correctives"
  | "contact"
  | "morph"
  | "driver"
  | "material"
  | "texture"
  | "camera"
  | "crop"
  | "light"
  | "area-light"
  | "shadow"
  | "exposure"
  | "tone-mapping"
  | "focus"
  | "environment"
  | "fog"
  | "medium"
  | "animation"
  | "text"
  | "graphics"
  | "flames"
  | "audio"
  | "physics"
  | "visibility"
  | "postprocessing"
  | "topology"
  | "timing";
