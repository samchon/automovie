import { AutoMovieCompiler } from "@automovie/compiler";

import { sewnTrousers } from "../../scenes/data/sewnTrousers";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";

/**
 * Cut the trousers of an address that names them by a kind instead of declaring them. The
 * page cut them to their wearer's measures then, and it does so here.
 *
 * @param subject The trousers' subject id.
 * @param wearer The wearing performer's subject id.
 * @param body The performer's body.
 * @returns The declared trousers, or null for a body that is not installed or measured.
 */
export function savedTrousers(
  subject: string,
  wearer: string,
  body: string,
): IPlaygroundComposition.IGarment | null {
  if (!PlaygroundBodies.has(body)) return null;
  const compiler = new AutoMovieCompiler();
  try {
    const tape = compiler.model.product(PlaygroundBodies.source(body, wearer), { type: "tailorMeasurements" });
    return tape.value === null ? null : sewnTrousers(subject, wearer, tape.value);
  } finally {
    compiler.close();
  }
}
