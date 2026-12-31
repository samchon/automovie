import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeKitchenSink } from "../../../models/architecture/interior/AutoMovieArchetypeKitchenSink";
import { BASIN_MIXER } from "../../plumbing-fixtures/BASIN_MIXER";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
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

type Dimension = Exclude<AutoMovieArchetypeKitchenSink.Dimension, "mass">;

/** Declare a worktop on its cabinet about the origin, with a bowl in it and a mixer behind. */
export function declareKitchenSinkPart(
  params: AutoMovieArchetypeKitchenSink.IPartParams = {},
): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeKitchenSink.REFERENCE.mass, stream, drawings, ...stated } = params;
  const size = sized<Dimension>(
    {
      ...middled<AutoMovieArchetypeKitchenSink.Dimension>(AutoMovieArchetypeKitchenSink.BANDS),
      ...AutoMovieArchetypeKitchenSink.REFERENCE,
      ...BASIN_MIXER,
    },
    stated,
  );
  const { width, depth, rim, bowlWidth, bowlDepth, floorThickness: sheet } = size;
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, depth);
  const low: PartMeasure = minus(rim, size.worktop);
  const under: PartMeasure = minus(rim, size.basinDepth);
  // The bowl with its sheet, which fills the opening of the worktop.
  const outer = {
    x: plus(times(0.5, bowlWidth), sheet),
    z: plus(times(0.5, bowlDepth), sheet),
  } as const;
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...holedSlab(
            "beech",
            "worktop",
            [times(-1, x), low, times(-1, z)],
            [x, rim, z],
            {
              x: [times(-1, outer.x), outer.x],
              z: [times(-1, outer.z), outer.z],
            },
            heft(3),
          ),
          ...holedSlab(
            "stainlessSteel",
            "bowl",
            [times(-1, outer.x), under, times(-1, outer.z)],
            [outer.x, rim, outer.z],
            {
              x: [times(-0.5, bowlWidth), times(0.5, bowlWidth)],
              z: [times(-0.5, bowlDepth), times(0.5, bowlDepth)],
            },
            heft(1),
          ),
          floor: blockSolid(
            "stainlessSteel",
            [times(-1, outer.x), minus(under, sheet), times(-1, outer.z)],
            [outer.x, under, outer.z],
            heft(2),
          ),
          // Open under the worktop for the bowl.
          ...caseSolids(
            "birch",
            [times(-1, x), 0, times(-1, z)],
            [x, low, minus(z, size.knee)],
            size.panel,
            ["left", "right", "back", "front"],
            heft(6),
          ),
        },
        sites: {
          edge: edgeContact(width, [0, rim, z], facing("+y")),
          bowl: padContact([bowlWidth, bowlDepth], [0, rim, 0], facing("+y")),
        },
      },
    },
    fixtures: {
      // In the middle of the deck behind the bowl.
      mixer: basinMixer(
        size,
        [0, rim, minus(times(0.25, minus(depth, bowlDepth)), z)],
        stream,
      ),
    },
    totalKg: mass,
    drawings,
  });
}
