import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { tamperProfile } from "../bar-hospitality/tamperProfile";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** A wooden knob with the steel core that joins it to its face, kilograms per cubic metre. Estimated. */
const KNOB = 2500;

/** A tamper on its steel face with the hold round its knob. */
export function tamperPieces(
  size: Readonly<
    Record<Exclude<AutoMovieArchetypeBarHospitality.TamperDimension, "mass">, Measure>
  >,
  build: AutoMovieArchetypeBarHospitality.ITamperBuild,
  colors: Readonly<Record<AutoMovieArchetypeBarHospitality.TamperColored, string>>,
  { stand = 0, on }: { readonly stand?: Measure; readonly on?: string } = {},
): {
  readonly pieces: Record<"tamperFace" | "tamperKnob", IObjectPart.IPiece>;
  readonly grip: IObjectPart.ISite;
} {
  const { tamperDiameter, tamperHeight: height } = size;
  const { radius, face, knob, stations, grip } = tamperProfile<string>(build, tamperDiameter, height);
  const carried = on !== undefined ? { on } : {};
  const [foot, second, ...rest] = stations.map(({ y, outer }) => ({ y, radius: outer }));
  const seat = sum<string>(stand, face);
  return {
    pieces: {
      tamperFace: rodPiece(radius, face, {
        ...carried,
        matter: "steel",
        color: colors.tamperFace,
        at: [0, sum<string>(stand, scaled<string>(0.5, face)), 0],
      }),
      tamperKnob: turnedPiece([foot!, second!, ...rest], {
        ...carried,
        matter: "wood",
        kgPerM3: KNOB,
        color: colors.tamperKnob,
        at: [0, seat, 0],
      }),
    },
    grip: bodyGrip(
      [0, sum<string>(seat, scaled<string>(0.5, knob)), 0],
      "y+z",
      knob,
      grip,
      { ...carried, matter: "wood" },
    ),
  };
}
