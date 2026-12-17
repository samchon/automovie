/** Distance from one directed edge to the opposite triangle. */
export interface IGarmentDistance {
  readonly distance: number;
  readonly edge: number;
  readonly edgeOn: "cloth" | "other";
}
