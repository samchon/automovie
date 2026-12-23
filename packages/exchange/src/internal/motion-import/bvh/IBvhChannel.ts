/** One declared channel, such as `Zrotation`. */
export interface IBvhChannel {
  kind: "position" | "rotation" | "scale";
  axis: "x" | "y" | "z";
}
