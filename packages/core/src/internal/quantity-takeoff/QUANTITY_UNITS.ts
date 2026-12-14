import type {
  AutoMovieQuantitySubject,
  AutoMovieQuantityUnit,
} from "@automovie/interface";

/*
 * The unit each subject is measured in; the mapped type covers every subject.
 */
export const QUANTITY_UNITS: { [subject in AutoMovieQuantitySubject]: AutoMovieQuantityUnit } =
  {
    "space-floor-area": "m2",
    "space-volume": "m3",
    "opening-area": "m2",
    "connector-length": "m",
    "element-count": "count",
    "opening-count": "count",
    "model-occurrence-count": "count",
  };
