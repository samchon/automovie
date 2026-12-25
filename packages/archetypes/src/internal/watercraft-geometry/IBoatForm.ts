/** What an open boat has. Its parts, seats, sizes and their limits follow from it. */
export interface IBoatForm {
  /**
   * A flat `transom` across the stern, or a `sharp` stern that closes on a post
   * as the bow does. The sides of a sharp boat rise to both ends.
   */
  stern: "transom" | "sharp";

  /**
   * How its crew moves it, and so how they sit:
   *
   * - `sculls`: one rower amidships with two oars, a thwart ahead and a seat at the
   *   stern.
   * - `sweeps`: a row of thwarts, each with two rowers of one oar.
   * - `paddles`: a seat toward either end, both facing the bow, and no oars.
   */
  rowing: "sculls" | "sweeps" | "paddles";
}
