import type { IHumanMouthCrownLaw } from "../mouth-prior/IHumanMouthCrownLaw";

/**
 * A crown law's held sections as shares, `[height, width, labial, lingual]`,
 * from the neck's to the last: the neck's reaching half the depth each way,
 * the law's, each at its share of the crown's visible top
 * (`IHumanMouthCrownLaw.visible`), and its contact section where the law
 * holds none, whole in width with its reaches on the line between its
 * neighbours, and the taper's below it at the law's shares of the contact
 * height, their reaches on the line from the neck's to the contact's. The
 * widths at and below the contact height are not the law's
 * (`humanToothCrownSections`).
 *
 * @param law The kind's crown law.
 * @returns The sections by increasing height.
 */
const LAW_ROWS_CACHE: WeakMap<
  IHumanMouthCrownLaw,
  readonly (readonly [number, number, number, number])[]
> = new WeakMap();

export function humanToothCrownLawRows(
  law: IHumanMouthCrownLaw,
): [number, number, number, number][] {
  const cached:
    | readonly (readonly [number, number, number, number])[]
    | undefined = LAW_ROWS_CACHE.get(law);
  if (cached !== undefined)
    return cached.map(
      (
        row: readonly [number, number, number, number],
      ): [number, number, number, number] => [row[0], row[1], row[2], row[3]],
    );
  const rows: [number, number, number, number][] = [
    [0, 1, 0.5, 0.5],
    ...law.shares.map((
      share: number,
      i: number,
    ): [number, number, number, number] => [
      1 - law.visible * (1 - share),
      law.width[i]!,
      law.labial[i]!,
      law.lingual[i]!,
    ]),
  ];
  const after: number = rows.findIndex(
    (row: [number, number, number, number]): boolean => row[0] >= law.contact,
  );
  if (after < 1)
    throw new Error(`crown law's contact ${law.contact} lies outside its sections`);
  const [s0, , l0, g0]: [number, number, number, number] = rows[after - 1]!;
  const [s1, , l1, g1]: [number, number, number, number] = rows[after]!;
  const t: number = (law.contact - s0) / (s1 - s0);
  if (s1 > law.contact)
    rows.splice(after, 0, [law.contact, 1, l0 + t * (l1 - l0), g0 + t * (g1 - g0)]);
  // Below the contacts the crown narrows on a straight line to its neck
  // (`humanToothCrownSections`). The loft's shape-preserving cubic takes a
  // zero slope at the contacts' widest section and so bows past a line held
  // only at its ends, by up to a quarter of the narrowing; held at the law's
  // shares of the contacts' height too, it bows only across the last.
  const neck: [number, number, number, number] = rows[0]!;
  const contact: [number, number, number, number] = rows.find(
    (row: [number, number, number, number]): boolean => row[0] === law.contact,
  )!;
  const taper: [number, number, number, number][] = law.shares
    .map((share: number): number => share * law.contact)
    .filter((at: number): boolean => !rows.some((
      row: [number, number, number, number],
    ): boolean => row[0] === at))
    .map((at: number): [number, number, number, number] => {
      const u: number = at / law.contact;
      return [
        at,
        1,
        neck[2] + u * (contact[2] - neck[2]),
        neck[3] + u * (contact[3] - neck[3]),
      ];
    });
  rows.push(...taper);
  rows.sort(
    (
      a: [number, number, number, number],
      b: [number, number, number, number],
    ): number => a[0] - b[0],
  );
  LAW_ROWS_CACHE.set(
    law,
    rows.map(
      (
        row: [number, number, number, number],
      ): readonly [number, number, number, number] => [
        row[0],
        row[1],
        row[2],
        row[3],
      ],
    ),
  );
  return rows;
}
