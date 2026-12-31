import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanEar } from "./IHumanEar";
import type { traceHumanEar } from "./traceHumanEar";

type Ray = ReturnType<typeof traceHumanEar>;

/** Four floor samples and the rounded foot precede the antihelix. */
const WALL: number = 8;

/**
 * Draw the positive plate and the conchal excavation on the same rays.
 * In each radial plane the roof crosses the cutter at the first rim
 * station. The cutter follows the undercut below it and exits inside
 * the returning lip. The two poles remain separate even on a shallow bowl.
 */
export function sketchHumanConcha(
  { middle: [back, up], helix, place }: IHumanEar,
  rays: readonly Ray[],
  floor: number,
  end: AutoMovieVector3Tuple,
  detail: number,
): Readonly<Record<"ear" | "concha", IHumanSkinSketch>> {
  const radius = ([x, y]: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(x - back, y - up);
  let roof: number = floor + helix;
  let high: number = floor;
  for (const { section, rim } of rays) {
    // The positive operand must cover even a raised crus. A mean
    // rim height can lie below the floor of an eccentric concha.
    for (let i = 0; i <= WALL; ++i) roof = Math.max(roof, section[i]![2]);
    high = Math.max(high, rim[2]);
  }
  const top: number = Math.max(high, roof) + helix;
  const sections = rays.map(({ section }) => {
    const contact = section[WALL]!;
    const reach: number = radius(contact);
    const inner: number = Math.min(reach, radius(section[WALL + 1]!),
      radius(section[WALL + 2]!), radius(section[WALL + 3]!));
    const z: number = contact[2];
    // Work in radius and plate height until both outlines are complete.
    // Finish the rise to the roof inside the narrowest return. The
    // cutter exits above the horizontal lip even under a folded tragus.
    const cover: AutoMovieVector2Tuple[] = [];
    for (let k = 1; k <= WALL; ++k) {
      const t: number = k / (WALL + 1);
      const r: number = t * reach;
      const rise: number = inner > 0 ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(inner, 0, r) : 0;
      cover.push([r, z + (roof - z) * rise]);
    }
    const exit: AutoMovieVector2Tuple[] = [[inner, (z + top) / 2], [inner, top]];
    const project = ([r, height]: AutoMovieVector2Tuple): AutoMovieVector3Tuple => {
      const t: number = reach > 0 ? r / reach : 0;
      return place([back + t * (contact[0] - back), up + t * (contact[1] - up), height]);
    };
    const lip = place(contact);
    return {
      shell: [...cover.map(project), lip, ...section.slice(WALL + 1).map(place)],
      cut: [...section.slice(0, WALL).map(place), lip, ...exit.map(project)],
    };
  });
  const rows = (part: "shell" | "cut"): AutoMovieVector3Tuple[][] =>
    sections[0]![part].map((_, i) => sections.map((ray) => ray[part][i]!));
  return {
    ear: { detail, rows: rows("shell"), start: place([back, up, roof]), end: place(end) },
    concha: {
      detail, rows: rows("cut"),
      start: place([back, up, floor]), end: place([back, up, top + helix]),
    },
  };
}
