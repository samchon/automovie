import { buildHumanMeasuredWall } from "../../conic/measured-section/buildHumanMeasuredWall";

type Arc = readonly [fullness: number, axial: number, lateral: number];
type Section = readonly [
  station: number, front: number, back: number,
  flank: readonly [advance: number, reach: number], anterior: Arc, posterior: Arc,
];

/** Reflect the two measured quadrant pairs across the nose's local midplane. */
export function buildHumanNasalSections(sections: readonly Section[]): { knots: number[]; values: number[][] } {
  function arc(index: 4 | 5) {
    return {
      source: "spline" as const,
      median: sections.map((s) => s[index][0]),
      axial: sections.map((s) => s[index][1]),
      lateral: sections.map((s) => s[index][2]),
    };
  }
  const { knots, values } = buildHumanMeasuredWall({
    stations: sections.map((s) => s[0]),
    front: sections.map((s) => s[1]),
    back: sections.map((s) => s[2]),
    positive: {
      contact: sections.map((s) => s[3][0]),
      reach: sections.map((s) => s[3][1]),
      front: arc(4), back: arc(5),
    },
    negative: "mirror",
  });
  return { knots, values };
}
