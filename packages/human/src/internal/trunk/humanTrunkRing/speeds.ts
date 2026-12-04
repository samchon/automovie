import type { IAutoMovieHumanArmRootArc, IAutoMovieHumanTrunkGuides, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";

export function speeds(
  s: IAutoMovieHumanTrunkSection,
  arc?: IAutoMovieHumanArmRootArc,
): number[] {
  const rates: number[] = AutoMovieHumanTrunkGuides.SECTORS.map(
    (sector: IAutoMovieHumanTrunkGuides.ISector, i: number): number => {
      const [a, b]: [number, number] = sector.shares(s);
      const span: number = AutoMovieHumanTrunkQuadrant.phase(
        AutoMovieHumanTrunkGuides.KNOT[
          AutoMovieHumanTrunkGuides.ORDER[i + 1]!
        ] -
          AutoMovieHumanTrunkGuides.KNOT[AutoMovieHumanTrunkGuides.ORDER[i]!],
      );
      const own: number =
        AutoMovieHumanTrunkQuadrant.arclength(s, sector.side, a, b) / span;

      // The arc's flank rates carry the torso's by its weight, so at the vault
      // the folds run at the torso's own speeds.
      if (arc !== undefined && (i === 2 || i === 3))
        return arc.torso * own + (1 - arc.torso) * arc.rates[i - 2]!;
      return own;
    },
  );

  const speeds: number[] = AutoMovieHumanTrunkGuides.ORDER.map(
    (_: unknown, j: number): number =>
      j === 0
        ? rates[0]!
        : j === AutoMovieHumanTrunkGuides.ORDER.length - 1
          ? rates[rates.length - 1]!
          : (rates[j - 1]! + rates[j]!) / 2,
  );

  // The arc's lateral guide stands on the arm's ellipse, where no torso
  // flank reaches: it runs at the arc's own speed, the mean of its two
  // sectors' path rates, while the axillary guides keep the torso's, so the
  // trunk's top ring still agrees with the ring outside the arc. At the
  // torso's speed a guide standing out at the abducted arm closed a long
  // chord slowly, and the arc drew two straight wings meeting at a beak
  // outside the arm (the shoulders' blades).
  if (arc !== undefined) speeds[3] = (arc.rates[0]! + arc.rates[1]!) / 2;
  return speeds;
}
