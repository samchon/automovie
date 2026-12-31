import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMoldedCrate } from "../../../../templates/props/AutoMovieArchetypeMoldedCrate";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IScenicContainerInputs } from "../container-geometry/IScenicContainerInputs";
import { MOLDED_CRATE_BUILD } from "../container-geometry/MOLDED_CRATE_BUILD";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

type Measure = IObjectPart.Measure;

/** An open crate with ribbed walls, which hands lift under its side rails. */
export function declareMoldedCratePart(
  params: AutoMovieArchetypeMoldedCrate.IPartParams,
  published: Readonly<Record<IScenicContainerInputs.Dimension, number>>,
): IAutoMoviePartAssembly {
  const { floor, wall, hold } = MOLDED_CRATE_BUILD;
  const matter: IObjectPart.Matter = "plastic";
  const { size, kg } = ownSizes(published, params);
  const { width, height, depth } = size;
  const box = {
    width,
    height,
    depth,
    wall: scaled<string>(wall, AutoMovieArchetypeMeasure.least<string>([width, depth])),
    floor: scaled<string>(floor, height),
  };
  const x: Measure = scaled<string>(0.5, difference<string>(width, box.wall));
  const y: Measure = difference<string>(height, hold.sill);
  const z: Measure = difference<string>(scaled<string>(0.5, depth), hold.fromEnd);
  const grip = (left: 1 | -1, front: 1 | -1): IObjectPart.ISite => ({
    at: [scaled<string>(left, x), y, scaled<string>(front, z)],
    turn: BAR_LAYS["z-y"].site,
    // Without a breadth the hand has the rim as far as its end.
    surface: { type: "rectangle", width: hold.breadth ?? scaled<string>(2, hold.fromEnd), depth: box.wall },
    matter,
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(openBoxPieces(box, { matter, kgPerM3: RIBBED }), PROP_DETAILS.moldedCrate),
    sites: {
      ...boxSites(box, matter),
      ...(params.handHolds !== false
        ? {
            frontLeftGrip: grip(1, 1),
            frontRightGrip: grip(-1, 1),
            rearLeftGrip: grip(1, -1),
            rearRightGrip: grip(-1, -1),
          }
        : {}),
    },
  });
}

/**
 * Kilograms per cubic metre of a ribbed wall over its whole thickness, an estimate from the
 * published crate, whose walls and floor take up about 9.7 litres at 1.45 kg.
 */
const RIBBED = 150;
