import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

/** A mirror reverses the order of the two runs beside a dart. */
export function trouserPanels(panels: readonly IAutoMovieGarmentDeclaration.IPiece[]): AutoMovieArchetypeGarment.IBlock["ports"] {
  const waist = (panel: IAutoMovieGarmentDeclaration.IPiece): AutoMovieArchetypeGarment.IPort => {
    const edges = AutoMovieArchetypeGarment.panel(panel).ports;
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
