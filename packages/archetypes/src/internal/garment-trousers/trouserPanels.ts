import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

/** A mirror reverses the order of the two runs beside a dart. */
export function trouserPanels(panels: readonly D.IPiece[]): G.IBlock["ports"] {
  const waist = (panel: D.IPiece): G.IPort => {
    const edges = G.panel(panel).ports;
    const waistRuns = panel.runs
      .filter(({ id }) => id.startsWith("waistband"))
      .map(({ id }) => edges[id]!);
    if (panel.mirror) waistRuns.reverse();
    return {
      runs: waistRuns.flatMap((port) => port.runs),
      spans: waistRuns.flatMap((port) => port.spans),
    };
  };
  const [leftFront, leftBack, rightFront, rightBack] = panels;
  return {
    "waist.frontLeft": waist(leftFront!),
    "waist.frontRight": waist(rightFront!),
    "waist.backLeft": waist(leftBack!),
    "waist.backRight": waist(rightBack!),
  };
}
