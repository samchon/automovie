import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

/**
 * Where two people take a seat to carry it, or undefined for one that a person
 * moves alone or that has no edge a hand reaches under.
 *
 * - `sides`: the side edges of a shared slab on legs.
 * - `ends`: the front and rear edges of a slab whose sides the arms close.
 * - `boards`: the boards under the front and rear of a plinth on feet.
 */
export function seatLift(
  form: AutoMovieArchetypeSeat.IForm,
  raised: boolean,
): "sides" | "ends" | "boards" | undefined {
  if (form.base === "plinth") return raised ? "boards" : undefined;
  if (form.base === "column") return undefined;
  if (form.arms === "panels") return "ends";
  return form.shared ? "sides" : undefined;
}
