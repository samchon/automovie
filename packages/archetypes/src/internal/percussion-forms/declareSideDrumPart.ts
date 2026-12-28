import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { MEASURE } from "../authored-measures/MEASURE";
import { SIDE_DRUM_BUILD } from "../instrument-construction/SIDE_DRUM_BUILD";
import { sideDrumDress } from "../instrument-construction/sideDrumDress";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { drumPieces } from "./drumPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Densities of the shell and the skins as they are declared, estimates, and of the rings that
 * stand for flanged hoops of steel, kg/m³. With that of the hoops the reference drum has its
 * reference mass.
 */
const DRUM = { shell: 800, skin: 285, hoop: 3773 } as const;

/** A drum standing on its lower hoop, with its tension rods and the snares under its lower skin. */
export function declareSideDrumPart(
  params: AutoMovieArchetypeSideDrum.IPartParams,
  reference: typeof AutoMovieArchetypeSideDrum.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build?.rods, params.build?.snares]);
  const { shell, skin, hoop, rods, snares }: AutoMovieArchetypeSideDrum.IBuild = {
    ...SIDE_DRUM_BUILD,
    ...params.build,
  };
  const { diameter, depth } = size;
  const foot: Measure = times(hoop.proud, depth);
  const dress = sideDrumDress(params.build);
  const pieces: Record<string, IObjectPart.IPiece> = dressPieces(
    drumPieces("shell", { diameter, depth }, [0, foot, 0], false, { shell, skin, hoop }, DRUM),
    dress,
  );
  /** The pieces of a row, `rod1` and so on, which the one dress of their name draws. */
  const alike = (
    name: string,
    count: number,
    piece: (index: number) => IObjectPart.IPiece,
  ): void => {
    for (let index: number = 0; index < count; ++index)
      pieces[`${name}${index + 1}`] = dressPieces({ [name]: piece(index) }, dress)[name]!;
  };
  if (rods !== null) {
    // A rod goes through the rims of both hoops, half way between two of them beside the sling,
    // and through its lug, which stands in the shell's wall.
    const rim: Measure = times(hoop.wide / 2, diameter);
    const wall: Measure = times(0.5 - shell / 2, diameter);
    /** Half the turn of a rod about the drum's axis. */
    const half = (index: number): number => ((0.5 + index) * Math.PI) / rods.count;
    const out = (index: number, distance: Measure, y: Measure): IObjectPart.Point => [
      times(Math.cos(2 * half(index)), distance),
      y,
      times(-Math.sin(2 * half(index)), distance),
    ];
    alike("rod", rods.count, (index) =>
      rodPiece(times(rods.thick / 2, diameter), times(1 + 2 * hoop.proud - hoop.height, depth), {
        matter: "steel",
        at: out(index, rim, times(0.5 + hoop.proud, depth)),
      }),
    );
    alike("lug", rods.count, (index) =>
      boxPiece([less(rim, wall), times(rods.lug.high, depth), times(rods.lug.wide, diameter)], {
        matter: "steel",
        at: out(index, times(0.5, plus(rim, wall)), plus(foot, times(0.5, depth))),
        turn: [0, Math.sin(half(index)), 0, Math.cos(half(index))],
      }),
    );
  }
  if (snares !== null) {
    // The strands lie side by side on the lower skin's outer face.
    const strand: Measure = times(snares.thick / 2, diameter);
    alike("snare", snares.count, (index) =>
      rodPiece(strand, times(snares.long, diameter), {
        matter: "steel",
        at: [
          0,
          less(foot, strand),
          times(snares.wide * (index / (snares.count - 1) - 0.5), diameter),
        ],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    );
  }
  return declareObjectPart({
    kg,
    pieces,
    sites: {
      head: {
        at: [0, plus(foot, depth), 0],
        surface: { type: "round", radius: times(0.5, diameter) },
        matter: "plastic",
      },
      sling: {
        at: [times(0.5, diameter), plus(foot, times(1 + hoop.proud - hoop.height, depth)), 0],
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
