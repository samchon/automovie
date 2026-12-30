import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IPaddleBladeBuild } from "./IPaddleBladeBuild";

/** The blade's stations from its shoulder on the shaft out to its tip. */
export function listPaddleStations<D extends string>({
  outline,
  shoulder,
  direction,
  length,
  width,
  shaft,
  ridge,
}: IPaddleBladeBuild<D>): readonly IStation<D>[] {
  const at = (along: number): Length<D> => sum(
    shoulder,
    scaled(scaled<never>(direction, along), length),
  );
  return [
    { x: at(0), half: scaled(outline.root, shaft), rise: 0 },
    ...[outline.shoulder, outline.round, { along: 1, ...outline.tip }].map(
      ({ along, half, rise }) => ({
        x: at(along),
        half: scaled(half, width),
        rise: scaled(rise, ridge),
      }),
    ),
  ];
}

type Length<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** One place along the blade, metres. */
interface IStation<D extends string> {
  x: Length<D>;

  /** Half the blade's width. */
  half: Length<D>;

  /** The centre ridge's height over the edges. */
  rise: Length<D>;
}
