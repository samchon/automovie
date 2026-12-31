import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRailPlatform } from "../../../models/vehicles/rail/AutoMovieArchetypeRailPlatform";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

/** Declare a stretch of platform on the `+X` side of the vehicle whose place it shares. */
export function declareRailPlatformPart(
  params: AutoMovieArchetypeRailPlatform.IPartParams = {},
): IAutoMoviePartAssembly {
  const { drawings, ...stated } = params;
  const size = sized<keyof AutoMovieArchetypeRailPlatform.IBuild>(AutoMovieArchetypeRailPlatform.BUILD, stated);
  const { height, length, depth, strip, density } = size;
  const edge: PartMeasure = plus(times(0.5, size.vehicleWidth), size.gap);
  const end: PartMeasure = times(0.5, length);
  const weight = { type: "density", kgPerM3: density } as const;
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          strip: blockSolid(
            "concrete",
            [edge, 0, times(-1, end)],
            [plus(edge, strip), height, end],
            { weight, color: AutoMovieArchetypeRailPlatform.COLORS.strip },
          ),
          deck: blockSolid(
            "concrete",
            [plus(edge, strip), 0, times(-1, end)],
            [plus(edge, depth), height, end],
            { weight, color: AutoMovieArchetypeRailPlatform.COLORS.deck },
          ),
        },
        sites: {
          platform: padContact(
            [depth, length],
            [plus(edge, times(0.5, depth)), height, 0],
            facing("+y"),
          ),
          platformEdge: edgeContact(length, [edge, height, 0], facing("+y", "+z")),
        },
      },
    },
    drawings,
  });
}
