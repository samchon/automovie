import type { IHumanMouthCrownLaw } from "../mouth-prior/IHumanMouthCrownLaw";

/**
 * A crown law's held sections as shares, `[height, width, labial, lingual]`,
 * from the neck's to the last: the neck's reaching half the depth each way,
 * the law's, and its contact section where the law holds none, whole in
 * width with its reaches on the line between its neighbours. The widths at
 * and below the contact height are not the law's (`humanToothCrownSections`).
 *
 * @param law The kind's crown law.
 * @returns The sections by increasing height.
 */
export function humanToothCrownLawRows(law: IHumanMouthCrownLaw): [number, number, number, number][] {
  const rows: [number, number, number, number][] = [
    [0, 1, 0.5, 0.5],
    ...law.shares.map((share: number, i: number): [number, number, number, number] => [
      share,
      law.width[i]!,
      law.labial[i]!,
      law.lingual[i]!,
    ]),
  ];
  const after: number = rows.findIndex((row: [number, number, number, number]): boolean => row[0] >= law.contact);
  if (after < 1) throw new Error(`crown law's contact ${law.contact} lies outside its sections`);
  const [s0, , l0, g0] = rows[after - 1]!;
  const [s1, , l1, g1] = rows[after]!;
  const t: number = (law.contact - s0) / (s1 - s0);
  if (s1 > law.contact) rows.splice(after, 0, [law.contact, 1, l0 + t * (l1 - l0), g0 + t * (g1 - g0)]);
  return rows;
}
