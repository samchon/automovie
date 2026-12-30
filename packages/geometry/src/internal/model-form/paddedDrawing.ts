import type { IAutoMovieMesh, IAutoMovieModelDrawing, IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { drawingBudget } from "./drawingBudget";
import { drawingRings } from "./drawingRings";
import { roundSegments } from "./roundSegments";

/** Offset a rounded rectangle along both quarter-circle rims and close its positive end. */
export function paddedDrawing({
  width, height, depth, along = "y", round, corner = round, crown = 0,
}: IAutoMovieModelDrawing.IPadded): IAutoMovieMesh {
  const size = { x: width, y: height, z: depth };
  const half: number = size[along] / 2;
  const u: number = size[next[along]] / 2;
  const v: number = size[next[next[along]]] / 2;
  const side: number = Math.min(u, v);
  if (crown < 0 || round < 0 || corner < 0 ||
      round >= side || corner >= side || 2 * round >= size[along] - crown)
    throw new RangeError("The padded block needs room for both rims, the corners and the crown.");

  // Share the deviation between the outline and the height profile.
  const within: number = DRAWN_DEVIATION / 2;
  const corners: number = corner ? roundSegments(corner, 90, { within }) : 0;
  const turns: number = round ? roundSegments(round, 90, { within }) : 0;
  // At scale t the rise is crown * (1 - t²). A step h misses by at most crown * h² / 4.
  const rises: number = Math.ceil(Math.sqrt(crown / (4 * within)));
  const samples: number = 4 * (corners + 1);
  drawingBudget(samples * (2 * (turns + 1) + rises));
  const rings = drawingRings(samples);
  const outline = Array.from({ length: samples }, (_, i) => {
    const quadrant: number = Math.floor(i / (corners + 1));
    const step: number = i % (corners + 1);
    const angle: number = corners ? step / corners * Math.PI / 2 : 0;
    const a: number = step === corners ? 1 : 1 - cosBinary64(angle);
    const b: number = step === corners ? 0 : 1 - sinBinary64(angle);
    return {
      x: quadrant === 0 || quadrant === 3 ? 1 : -1,
      y: quadrant < 2 ? 1 : -1,
      dx: quadrant % 2 ? b : a,
      dy: quadrant % 2 ? a : b,
    };
  });

  function row(level: number, inset: number, scale: number): void {
    const radius: number = Math.max(0, corner - inset);
    rings.add((i): IAutoMovieVector3 => {
      const { x, y, dx, dy } = outline[i]!;
      const a: number = scale * x * (u - inset - dx * radius);
      const b: number = scale * y * (v - inset - dy * radius);
      if (along === "x") return { x: level, y: a, z: b };
      if (along === "y") return { x: b, y: level, z: a };
      return { x: a, y: b, z: level };
    });
  }

  const rim = [{ rise: 0, inset: round }];
  for (let i = 1; i <= turns; ++i) {
    const angle: number = i / turns * Math.PI / 2;
    const inset: number = i === turns ? 0 : round * (1 - sinBinary64(angle));
    if (inset < corner && corner < rim[rim.length - 1]!.inset) {
      // The inward offset reaches a sharp corner between two rows.
      const ratio: number = 1 - corner / round;
      rim.push({ rise: round * (1 - Math.sqrt((1 - ratio) * (1 + ratio))), inset: corner });
    }
    rim.push({ rise: i === turns ? round : round * (1 - cosBinary64(angle)), inset });
  }
  for (const { rise, inset } of rim) row(-half + rise, inset, 1);
  for (const { rise, inset } of rim.reverse()) row(half - crown - rise, inset, 1);
  if (rises) {
    for (let i = rises - 1; i > 0; --i) {
      const t: number = i / rises;
      row(half - crown * t * t, round, t);
    }
    // Slopes on a meridian are proportional to t. Halving a slope turns its
    // tangent by at most atan(1 / sqrt(8)), below 20 degrees. Only the last
    // interval reaches zero slope, where the shortest meridian turns most.
    let t: number = 1 / rises;
    while (2 * (crown * t) > (side - round) * (Math.PI / 9)) {
      t /= 2;
      row(half - crown * t * t, round, t);
    }
    row(half, round, 0);
  }
  return rings.close();
}

const next = { x: "y", y: "z", z: "x" } as const;
