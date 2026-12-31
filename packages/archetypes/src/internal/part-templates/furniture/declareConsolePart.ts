import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeConsole } from "../../../models/furniture/AutoMovieArchetypeConsole";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { prefixed } from "../mechanism/prefixed";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

/** Declare a work surface on two end panels before a hollow steel equipment bay. */
export function declareConsolePart(params: AutoMovieArchetypeConsole.IPartParams = {}): IAutoMoviePartAssembly {
  const { size: name, mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = AutoMovieArchetypeConsole.REFERENCE;
  const size = sized<Exclude<AutoMovieArchetypeConsole.Dimension, "mass">>(
    { ...reference, ...AutoMovieArchetypeConsole.SIZES[name ?? "60in"] },
    stated,
  );
  const { width, height, depth, reach, slab, panel } = size;
  const x: PartMeasure = times(0.5, width);
  const bay: PartMeasure = minus(depth, reach);
  const under: PartMeasure = minus(height, slab);
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          surface: blockSolid("birch", [times(-1, x), under, bay], [x, height, depth], heft(10)),
          panelLeft: blockSolid("birch", [minus(x, panel), 0, bay], [x, under, depth], heft(7)),
          panelRight: blockSolid(
            "birch",
            [times(-1, x), 0, bay],
            [plus(times(-1, x), panel), under, depth],
            heft(7),
          ),
          ...prefixed(
            "bay",
            caseSolids(
              "steel",
              [times(-1, x), 0, 0],
              [x, height, bay],
              size.sheet,
              ["left", "right", "back", "front", "bottom", "roof"],
              heft(9),
            ),
          ),
        },
        sites: {
          top: padContact([width, reach], [0, height, minus(depth, times(0.5, reach))], facing("+y")),
          edge: edgeContact(width, [0, height, depth], facing("+y")),
        },
      },
    },
    totalKg: mass ?? usual,
    drawings,
  });
}
