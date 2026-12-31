import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBathtub } from "../../../models/architecture/interior/AutoMovieArchetypeBathtub";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { holedSlab } from "./holedSlab";

type Dimension = Exclude<AutoMovieArchetypeBathtub.Dimension, "mass" | "waterDepth">;

/** Declare a bath along the wall at `Z = 0`, whose bather leans on its `-X` end. */
export function declareBathtubPart(params: AutoMovieArchetypeBathtub.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass, drawings, ...stated } = params;
  const size = sized<Dimension>(
    { ...middled<AutoMovieArchetypeBathtub.Dimension>(AutoMovieArchetypeBathtub.BANDS), ...AutoMovieArchetypeBathtub.REFERENCE },
    stated,
  );
  const { length, width, rim, wellDepth, wellLength, wellWidth } = size;
  const x: PartMeasure = times(0.5, length);
  const well: PartMeasure = times(0.5, wellLength);
  const middle: PartMeasure = times(0.5, width);
  const floor: PartMeasure = minus(rim, wellDepth);
  const side: PartMeasure = times(0.5, minus(width, wellWidth));
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          floor: blockSolid("castIron", [times(-1, x), 0, 0], [x, floor, width], heft(50)),
          ...holedSlab(
            "castIron",
            "wall",
            [times(-1, x), floor, 0],
            [x, rim, width],
            { x: [times(-1, well), well], z: [side, minus(width, side)] },
            heft(22),
          ),
        },
        sites: {
          edge: edgeContact(length, [0, rim, width], facing("+y")),
          top: padContact([length, side], [0, rim, minus(width, times(0.5, side))], facing("+y")),
          bottom: padContact([wellLength, wellWidth], [0, floor, middle], facing("+y")),
          // The bather's back is at the end wall and the legs lie along the well.
          seat: seatContact([wellWidth, well], [0, floor, middle], facing("+y", "-z")),
          backrest: padContact(
            [wellWidth, wellDepth],
            [times(-1, well), plus(floor, times(0.5, wellDepth)), middle],
            facing("+x", "+z"),
          ),
        },
      },
    },
    totalKg: mass ?? middling(AutoMovieArchetypeBathtub.BANDS.mass!),
    drawings,
  });
}
