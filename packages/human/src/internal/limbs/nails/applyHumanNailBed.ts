import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNail,
} from "@automovie/interface";

/**
 * Attach a nail's bed relief (and optional close-up free-edge step strip) to
 * its digit conic-loft family, adjusting the distal polar cap ring count so
 * cap rings resolve every nail net row inside the cap.
 *
 * Mathematical basis (`Derived` polar-cap ring spacing):
 * - A polar cap of axial length `H = end.tip - end.from` meshed in `N` rings
 *   at uniform steps of `sqrt(d)` (where `d = end.tip - s` is distance from
 *   the pole) has local ring spacing `Delta s(d) approx 2 sqrt(H * d) / (N + 1)`.
 * - At the farthest station inside the cap reached by a relief net
 *   (`far = min(H, end.tip - relief.stations.start)`), keeping ring spacing at
 *   or below the relief's B-spline row spacing
 *   `(relief.stations.end - relief.stations.start) / (relief.rows - 3)`
 *   requires `N >= ceil(2 sqrt(H * far) * (relief.rows - 3) / span) - 1`.
 */
export function applyHumanNailBed(
  family: IAutoMovieHumanConicLoft.IFamily,
  nail: Pick<IAutoMovieHumanNail.INail, "bed" | "strip">,
  close: boolean = false,
): IAutoMovieHumanConicLoft.IFamily {
  const nets: IAutoMovieHumanNail.INail["bed"][] = close
    ? [nail.bed, nail.strip]
    : [nail.bed];
  const reliefs: IAutoMovieHumanConicLoft.IFamily["reliefs"] = [
    ...(family.reliefs ?? []),
    ...nets,
  ];
  const end: IAutoMovieHumanConicLoft.ITip | null = family.tips?.[1] ?? null;
  if (end === null) return { ...family, reliefs };

  const length: number = end.tip - end.from;
  if (length <= 0)
    throw new Error(
      "nail bed attachment requires distal tip length end.tip > end.from",
    );

  const asked: number = Math.max(
    end.rings ?? 0,
    ...nets.map((relief: IAutoMovieHumanNail.INail["bed"]): number => {
      const span: number = relief.stations.end - relief.stations.start;
      const far: number = Math.min(length, end.tip - relief.stations.start);
      return far > 0 && span > 0
        ? Math.ceil((2 * Math.sqrt(length * far) * (relief.rows - 3)) / span) -
            1
        : 0;
    }),
  );
  return {
    ...family,
    reliefs,
    tips: [
      family.tips?.[0] ?? null,
      asked > 0 ? { ...end, rings: asked } : end,
    ],
  };
}
