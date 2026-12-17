/** One declared channel, such as `Zrotation`. */
export interface IBvhChannel {
  kind: "position" | "rotation";
  axis: "x" | "y" | "z";
}
