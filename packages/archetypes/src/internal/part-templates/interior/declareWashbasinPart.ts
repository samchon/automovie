import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeWashbasin } from "../../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { BASIN_MIXER } from "../../plumbing-fixtures/BASIN_MIXER";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { basinMixer } from "./basinMixer";
import { holedSlab } from "./holedSlab";

type Dimension = Exclude<AutoMovieArchetypeWashbasin.Dimension, "mass">;

/** Declare a washbasin that hangs on the wall at `Z = 0`, with its mixer behind the bowl. */
export function declareWashbasinPart(
  params: AutoMovieArchetypeWashbasin.IPartParams = {},
): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeWashbasin.REFERENCE.mass, stream, drawings, ...stated } = params;
  const size = sized<Dimension>(
    {
      ...middled<AutoMovieArchetypeWashbasin.Dimension>(AutoMovieArchetypeWashbasin.BANDS),
      ...AutoMovieArchetypeWashbasin.REFERENCE,
      ...BASIN_MIXER,
    },
    stated,
  );
  const { width, depth, rim, bowlWidth, bowlDepth } = size;
  const x: PartMeasure = times(0.5, width);
  const middle: PartMeasure = times(0.5, depth);
  const under: PartMeasure = minus(rim, size.basinDepth);
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...holedSlab(
            "porcelain",
            "basin",
            [times(-1, x), under, 0],
            [x, rim, depth],
            {
              x: [times(-0.5, bowlWidth), times(0.5, bowlWidth)],
              z: [
                minus(middle, times(0.5, bowlDepth)),
                plus(middle, times(0.5, bowlDepth)),
              ],
            },
            heft(3),
          ),
          floor: blockSolid(
            "porcelain",
            [times(-1, x), minus(under, size.floorThickness), 0],
            [x, under, depth],
            heft(3),
          ),
        },
        sites: {
          edge: edgeContact(width, [0, rim, depth], facing("+y")),
          bowl: padContact([bowlWidth, bowlDepth], [0, rim, middle], facing("+y")),
        },
      },
    },
    fixtures: {
      // In the middle of the deck behind the bowl.
      mixer: basinMixer(size, [0, rim, times(0.25, minus(depth, bowlDepth))], stream),
    },
    totalKg: mass,
    drawings,
  });
}
