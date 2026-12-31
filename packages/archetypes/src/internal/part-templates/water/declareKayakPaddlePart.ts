import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeKayakPaddle } from "../../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { KAYAK_PADDLE_PAIRS } from "../../watercraft-geometry/KAYAK_PADDLE_PAIRS";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { paddleBlade } from "./paddleBlade";

/**
 * Declare a paddle along `X` with a blade at either end, whose right half turns in a sleeve on the
 * left one.
 */
export function declareKayakPaddlePart(
  params: AutoMovieArchetypeKayakPaddle.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build, drawings, ...stated } = params;
  const { blade, ferrule } = { ...AutoMovieArchetypeKayakPaddle.BUILD, ...build };
  const size = sized<AutoMovieArchetypeKayakPaddle.Dimension>(
    { ...AutoMovieArchetypeKayakPaddle.REFERENCE, ...middled(AutoMovieArchetypeKayakPaddle.BANDS) },
    stated,
  );
  const { length, shaftDiameter, ferruleLength, featherTurn } = size;
  const radius: PartMeasure = times(0.5, shaftDiameter);
  const shoulder: PartMeasure = minus(times(0.5, length), size.bladeLength);
  const sleeve: PartMeasure = times(0.5, ferruleLength);
  /** One half of the paddle, toward `+X` for the left hand. */
  const side = (name: "left" | "right", way: -1 | 1) => {
    const along = facing("+y", way > 0 ? "-x" : "+x");
    const root: PartMeasure = times(way, shoulder);
    return {
      solids: {
        shaft: barSolid("epoxyGlassFibre", [radius, 0], [0, 0, 0], [root, 0, 0], BY_VOLUME),
        ...paddleBlade("epoxyGlassFibre", blade, { ...size, root }, way),
      },
      sites: {
        [`${name}ShaftGrip`]: gripContact(
          minus(shoulder, sleeve),
          radius,
          [product(times(0.5, way), plus(shoulder, sleeve)), 0, 0],
          along,
        ),
        [`${name}Grip`]: gripContact(
          size.gripLength,
          radius,
          [product(times(0.5, way), size.gripSpacing), 0, 0],
          along,
        ),
        [`${name}Tip`]: padContact(
          [product(times(2, blade.tip.half), size.bladeWidth), size.bladeThickness],
          [product(times(0.5, way), length), 0, 0],
          facing(way > 0 ? "+x" : "-x"),
        ),
      },
    } satisfies IPartMember;
  };
  const left = side("left", 1);
  const paddle = declareMechanismPart({
    members: {
      body: {
        ...left,
        solids: {
          ...left.solids,
          ferrule: tubeSolid(
            "epoxyGlassFibre",
            [product(times(0.5, ferrule), shaftDiameter), radius],
            ferruleLength,
            [times(-1, sleeve), 0, 0],
            { ...BY_VOLUME, turn: facing("+x") },
          ),
        },
      },
      feather: {
        ...side("right", -1),
        joint: {
          type: "hinge",
          at: [0, 0, 0],
          turn: facing("-x"),
          range: [times(-1, featherTurn), featherTurn],
          home: 0,
        },
      },
    },
    totalKg: size.mass,
    drawings,
  });
  // The right grip and blade ride the feather hinge. The left half stays fixed.
  return { ...paddle, rig: { ...paddle.rig, restPairs: [...KAYAK_PADDLE_PAIRS] } };
}
