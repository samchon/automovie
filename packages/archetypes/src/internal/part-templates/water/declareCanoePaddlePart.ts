import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCanoePaddle } from "../../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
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
import { paddleBlade } from "./paddleBlade";

/** Declare a wooden paddle along `X`, its middle at the origin and its blade toward `-X`. */
export function declareCanoePaddlePart(
  params: AutoMovieArchetypeCanoePaddle.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build, drawings, ...stated } = params;
  const { blade } = { ...AutoMovieArchetypeCanoePaddle.BUILD, ...build };
  const size = sized<AutoMovieArchetypeCanoePaddle.Dimension>(
    { ...AutoMovieArchetypeCanoePaddle.REFERENCE, ...middled(AutoMovieArchetypeCanoePaddle.BANDS) },
    stated,
  );
  const { length, shaftDiameter, gripLength, topGripLength, topGripDiameter } = size;
  const radius: PartMeasure = times(0.5, shaftDiameter);
  const knob: PartMeasure = times(0.5, topGripDiameter);
  const tip: PartMeasure = times(-0.5, length);
  const root: PartMeasure = plus(tip, size.bladeLength);
  const crown: PartMeasure = minus(times(0.5, length), knob);
  const along = facing("+y", "+x");
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          shaft: barSolid("birch", [radius, 0], [root, 0, 0], [crown, 0, 0], BY_VOLUME),
          topGrip: barSolid(
            "birch",
            [knob, 0],
            [crown, 0, times(-0.5, topGripLength)],
            [crown, 0, times(0.5, topGripLength)],
            BY_VOLUME,
          ),
          ...paddleBlade("birch", blade, { ...size, root }, -1),
        },
        sites: {
          shaft: gripContact(
            minus(crown, root),
            radius,
            [times(0.5, plus(root, crown)), 0, 0],
            along,
          ),
          shaftGrip: gripContact(gripLength, radius, [plus(root, size.gripSetback), 0, 0], along),
          grip: gripContact(topGripLength, knob, [crown, 0, 0], facing("+x", "+z")),
          tip: padContact(
            [product(times(2, blade.tip.half), size.bladeWidth), size.bladeThickness],
            [tip, 0, 0],
            facing("-x"),
          ),
        },
      },
    },
    totalKg: size.mass,
    drawings,
  });
}
