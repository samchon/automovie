import type { ITennisNetResult } from "./ITennisNetResult";
import type { ITennisStripMesh } from "./ITennisStripMesh";
import { TENNIS_NET_PITCH } from "./TENNIS_NET_PITCH";
import { TENNIS_NET_TAPE } from "./TENNIS_NET_TAPE";
import { TENNIS_NET_TWINE } from "./TENNIS_NET_TWINE";
import { appendTennisStrip } from "./appendTennisStrip";
import { createTennisStripMesh } from "./createTennisStripMesh";

/**
 * Build a doubles net's open lattice and white binding in its local XY plane.
 * All inputs are metres. `halfSpan` is post-to-centre distance, `centre` and
 * `post` locate the physical cable, and `cordDiameter` and `strapWidth` size
 * its covering.
 */
export function buildTennisNet(
  halfSpan: number,
  centre: number,
  post: number,
  cordDiameter: number,
  strapWidth: number,
): ITennisNetResult {
  const tapeCentre: number = centre + (cordDiameter - TENNIS_NET_TAPE) / 2;
  const tapePost: number = post + (cordDiameter - TENNIS_NET_TAPE) / 2;
  const bottom: number = TENNIS_NET_TWINE / 2;
  const meshCentre: number = tapeCentre - TENNIS_NET_TAPE / 2 +
    TENNIS_NET_TWINE;
  const meshPost: number = tapePost - TENNIS_NET_TAPE / 2 + TENNIS_NET_TWINE;
  const spanCells: number = Math.ceil(halfSpan / TENNIS_NET_PITCH);
  const heightCells: number = Math.ceil((meshPost - bottom) / TENNIS_NET_PITCH);
  const twine: ITennisStripMesh = createTennisStripMesh();
  for (let i: number = -spanCells; i <= spanCells; ++i) {
    const t: number = i / spanCells;
    const x: number = t * halfSpan;
    const y: number = meshCentre + (meshPost - meshCentre) * Math.abs(t);
    appendTennisStrip(
      twine,
      [
        { x, y: bottom },
        { x, y },
      ],
      TENNIS_NET_TWINE,
      TENNIS_NET_TWINE,
      TENNIS_NET_TWINE / 3,
    );
  }
  for (let i: number = 0; i < heightCells; ++i) {
    const t: number = i / heightCells;
    const y: number = bottom + t * (meshPost - bottom);
    appendTennisStrip(
      twine,
      [
        { x: -halfSpan, y },
        { x: 0, y: bottom + t * (meshCentre - bottom) },
        { x: halfSpan, y },
      ],
      TENNIS_NET_TWINE,
      TENNIS_NET_TWINE,
      -TENNIS_NET_TWINE / 3,
    );
  }
  const tape: ITennisStripMesh = createTennisStripMesh();
  appendTennisStrip(
    tape,
    [
      { x: -halfSpan, y: tapePost },
      { x: 0, y: tapeCentre },
      { x: halfSpan, y: tapePost },
    ],
    TENNIS_NET_TAPE,
    cordDiameter + TENNIS_NET_TWINE,
  );
  appendTennisStrip(
    tape,
    [
      { x: 0, y: 0 },
      { x: 0, y: tapeCentre },
    ],
    strapWidth,
    cordDiameter + TENNIS_NET_TWINE,
  );
  return { twine: twine, tape: tape };
}
