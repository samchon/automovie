import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanNail,
} from "@automovie/interface";

/**
 * A digit's family with its nail's bed: the family every reader of the digit takes, so the skin under the plate is the bed's.
 *
 * @param family The digit's family at the pose.
 * @param made Its nail.
 * @param close Whether the family is lofted for a close-up of the nail, with the free edge's strip; absent, the figure's level.
 */
export function humanF1NailsBedded(family: IAutoMovieHumanConicLoft.IFamily, made: IAutoMovieHumanF1Nails.IMade, close: boolean = false): IAutoMovieHumanConicLoft.IFamily {
  // The level. At the figure's cameras a hand 190 mm long fills 900 px, 0.21 mm a pixel, and a foot 0.28: the fold's wall, 1.84 mm,
  // reads and its net's 0.46 mm cell is the lofting rule's quarter of it, while the free edge's step, one thickness long, is two
  // pixels and cannot be told from the bed's slope. So the figure lofts the bed alone; the strip, whose 0.12 mm rows ask the cap
  // for 100 to 160 rings, is the close-up's.
  const nets: IAutoMovieHumanNail.INail["bed"][] = close
    ? [made.nail.bed, made.nail.strip]
    : [made.nail.bed];
  const reliefs: IAutoMovieHumanConicLoft.IFamily["reliefs"] = [
    ...(family.reliefs ?? []),
    ...nets,
  ];
  const end: IAutoMovieHumanConicLoft.ITip | null = family.tips?.[1] ?? null;
  if (end === null) return { ...family, reliefs };

  // A net shows only what the rings sample, and a digit's layers are cut to a net's rows only along its wall: inside the cap the
  // rings are the cap's own, `rings` of them at equal steps of the root of the distance to the pole, so a distance `d` before the
  // pole of a cap `H` long they stand `2 sqrt(H d) / (rings + 1)` apart. The cap takes as many as keep them within each nail net's
  // row spacing at that net's farthest station inside the cap, where they stand widest.
  const length: number = end.tip - end.from;
  const asked: number = Math.max(
    end.rings ?? 0,
    ...nets.map((relief: IAutoMovieHumanNail.INail["bed"]): number => {
      const far: number = Math.min(length, end.tip - relief.stations.start);
      return far > 0 ? Math.ceil((2 * Math.sqrt(length * far) * (relief.rows - 3)) / (relief.stations.end - relief.stations.start)) - 1 : 0;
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
