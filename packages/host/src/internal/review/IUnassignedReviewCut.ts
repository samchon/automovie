/** The reason a review window cannot identify one cut. */
export interface IUnassignedReviewCut {
  success: false;
  type: "ambiguous" | "unavailable";
  reason: string;
}
