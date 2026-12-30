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
import { turnedFrame } from "../part-templates/turnedFrame";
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
  const { size, kg } = ownSizes(reference, params, Object.values(params.build ?? {}));
  const { shell, skin, hoop, rods, snares }: AutoMovieArchetypeSideDrum.IBuild = {
    ...SIDE_DRUM_BUILD,
    ...params.build,
  };
  const { diameter, depth } = size;
  const foot: Measure = times(hoop.proud, depth);
  const dress = sideDrumDress(params.build);
  const groups: IObjectPart.IGroup[] = [];
  const pieces: Record<string, IObjectPart.IPiece> = dressPieces(
    drumPieces("shell", { diameter, depth }, [0, foot, 0], false, { shell, skin, hoop }, DRUM),
    dress,
  );
  if (rods !== null) {
    const rim = times(times(0.5, hoop.wide), diameter);
    const wall = times(less(0.5, times(0.5, shell)), diameter);
    const bearing = "bearing{rod}";
    const index = { dimension: "{rod.previous}" };
    const row = dressPieces({
      rod: rodPiece(times(times(0.5, rods.thick), diameter), times(less(plus(1, times(2, hoop.proud)), hoop.height), depth), {
        matter: "steel", on: bearing, at: [rim, times(plus(0.5, hoop.proud), depth), 0],
      }),
      lug: boxPiece([less(rim, wall), times(rods.lug.high, depth), times(rods.lug.wide, diameter)], {
        matter: "steel", on: bearing,
        at: [times(0.5, plus(rim, wall)), plus(foot, times(0.5, depth)), 0],
      }),
    }, dress);
    groups.push({
      count: { name: "rods", value: rods.count, least: 1, reason: "Each rod holds its own lug." },
      index: "rod", first: 1,
      each: {
        fixed: { [bearing]: turnedFrame("y", MEASURE.over(times(plus(0.5, index), 360), rods.count)) },
        pieces: { "rod{rod}": row.rod!, "lug{rod}": row.lug! },
      },
    });
  }
  if (snares !== null) {
    const strand = times(times(0.5, snares.thick), diameter);
    const fraction = MEASURE.over({ dimension: "{snare.previous}" }, less(snares.count, 1));
    const row = dressPieces({
      snare: rodPiece(strand, times(snares.long, diameter), {
        matter: "steel",
        at: [0, less(foot, strand), times(times(snares.wide, less(fraction, 0.5)), diameter)],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    }, dress);
    groups.push({
      count: { name: "snares", value: snares.count, least: 2, reason: "Two outer strands span the snare width." },
      index: "snare", first: 1,
      each: { pieces: { "snare{snare}": row.snare! } },
    });
  }
  return declareObjectPart({
    kg,
    groups,
    pieces,
    sites: {
      head: {
        at: [0, plus(foot, depth), 0],
        surface: { type: "round", radius: times(0.5, diameter) },
        matter: "plastic",
      },
      sling: {
        at: [times(0.5, diameter), plus(foot, times(less(plus(1, hoop.proud), hoop.height), depth)), 0],
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
