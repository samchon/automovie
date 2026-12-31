import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";


/** Follow each panel's stitch loop, skipping the cloth taken up by a dart. */
export function skirtPanels(panels: readonly IAutoMovieGarmentDeclaration.IPiece[]): AutoMovieArchetypeGarmentPiece.IBlock["ports"] {
  const waist = (panel: IAutoMovieGarmentDeclaration.IPiece, side: string): AutoMovieArchetypeGarmentPiece.IPort => {
    const edges = AutoMovieArchetypeGarmentPiece.panel(panel).ports;
    const waistRuns = panel.runs
      .filter(({ id }) => id === `waist.${side}` || id.startsWith(`waist.${side}.`))
      .map(({ id }) => edges[id]!);
    return {
      runs: waistRuns.flatMap((port) => port.runs),
      spans: waistRuns.flatMap((port) => port.spans),
    };
  };
  const [front, back] = panels;
  return {
    "waist.frontLeft": waist(front!, "left"),
    "waist.frontRight": waist(front!, "right"),
    "waist.backLeft": waist(back!, "left"),
    "waist.backRight": waist(back!, "right"),
  };
}
