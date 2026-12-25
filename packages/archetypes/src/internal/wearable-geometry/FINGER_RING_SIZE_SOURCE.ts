import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The ring sizes: a ring's size is its inner circumference in millimetres. The
 * standard itself was not opened; a search quotes its least and largest size.
 *
 * @reference [ISO 8653:2016](https://www.iso.org/standard/65408.html): its least
 *   ring size, 41, and its largest, 76.
 */
export const FINGER_RING_SIZE_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "ISO 8653:2016, ring sizes",
  address: "https://www.iso.org/standard/65408.html",
  reads: "an inner circumference of 41 to 76 mm",
};
