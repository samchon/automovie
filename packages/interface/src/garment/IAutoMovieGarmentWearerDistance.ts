/** Euclidean distance in metres between two joint centres in the wearer's surface frame. */
export interface IAutoMovieGarmentWearerDistance {
  readonly type: "wearerDistance";
  readonly from: string;
  readonly to: string;
}
