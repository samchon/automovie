/**
 * How much water each grade expects, as the order a handover is measured in.
 *
 * The numbers are ordinal only: they say a shower is wetter than a lobby, which
 * is the entire question a threshold answers, and nothing about litres.
 */
export const GRADE_ORDER: Map<string, number> = new Map<string, number>([
  ["dry", 0],
  ["damp", 1],
  ["wet", 2],
  ["immersed", 3],
]);
