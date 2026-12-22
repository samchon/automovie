/** One closed end of a view loft and its collapsed world point. */
export interface ICreatePole {
  end: "bottom" | "top";
  point: [number, number, number];
}
