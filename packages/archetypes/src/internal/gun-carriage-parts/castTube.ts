import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MEASURE } from "../authored-measures/MEASURE";
import { BORE_CONE } from "../firearm-geometry/BORE_CONE";
import { drawGunTube } from "../firearm-geometry/drawGunTube";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { turnedPiece } from "../object-parts/turnedPiece";
import type { ICastTube } from "./ICastTube";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A cast tube that tapers evenly from its breech to its muzzle, laid about its middle.
 *
 * @param build Its shares of its bore and of its length.
 * @param tube Its length and bore in metres and its middle in the frame carrying it along +Z.
 * @param more Its matter, color and mass.
 */
export function castTube(
  build: Readonly<AutoMovieArchetypeCannon.ITubeBuild>,
  tube: {
    readonly length: Measure;
    readonly bore: Measure;
    readonly middle: IObjectPart.Point;
    readonly on?: string;
  },
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3" | "color" | "kg">,
): ICastTube {
  const { length } = tube;
  const on = tube.on !== undefined ? { on: tube.on } : {};
  const outer: Measure = times(times(0.5, build.tube), tube.bore);
  const muzzle: Measure = times(build.muzzle, outer);
  const bore: Measure = times(0.5, tube.bore);
  const plug: Measure = times(build.bottom, tube.bore);
  const open: Measure = plus(plug, times(BORE_CONE, tube.bore));
  /** The outside radius at a height over the breech's end. */
  const wall = (at: Measure): Measure => {
    const taper: Measure = times(less(1, build.muzzle), outer);
    return less(outer, times(taper, MEASURE.over(at, length)));
  };
  /** A place so far along the bore from the middle and so far above it. */
  const place = (along: Measure, above: Measure): IObjectPart.Point => [
    tube.middle[0],
    plus(tube.middle[1], above),
    plus(tube.middle[2], along),
  ];
  return {
    outer,
    piece: turnedPiece(
      [
        { y: 0, radius: outer },
        { y: plug, radius: wall(plug) },
        { y: open, radius: wall(open), bore },
        { y: length, radius: muzzle, bore },
      ],
      {
        ...more,
        ...on,
        at: place(times(-0.5, length), 0),
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        drawing: drawGunTube<string>({ length, breech: outer, muzzle, bore, bottom: plug }),
      },
    ),
    sites: {
      mouth: {
        ...on,
        at: place(times(0.5, length), 0),
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: bore },
        depth: less(length, plug),
      },
      vent: {
        ...on,
        at: place(times(less(build.vent, 0.5), length), wall(times(build.vent, length))),
        surface: { type: "point" },
      },
    },
  };
}
