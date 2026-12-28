import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { TORCH_HEAD } from "./TORCH_HEAD";

/** A flashlight's head, which stands on the barrel and ends at the light's length. */
export function drawTorchHead(): AutoMovieArchetypeDetail.ISelection<AutoMovieArchetypeTorch.Dimension>["drawings"] {
  return [{ part: "head", form: TORCH_HEAD }];
}
