import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { ellipseLength } from "./ellipseLength";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** Soft leather, kg/m³. With this density the reference strap has its reference mass. */
const LEATHER = { matter: "leather", kgPerM3: 710 } as const;

/** A flat band arched over the shoulder in the XY plane, its two ends level at the origin's height. */
export function declareGuitarStrapPart(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"guitarStrap">,
  reference: (typeof AutoMovieArchetypeInstrumentAccessory.REFERENCE)["guitarStrap"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { drop, width, thickness } = size;
  const middle: Measure = times(0.5, thickness);
  const across: Measure = plus(times(0.5, size.span), middle);
  const up: Measure = plus(drop, middle);
  /** An end hangs down, for the button of the guitar on that side. */
  const end = (side: 1 | -1): IObjectPart.ISite => ({
    at: [times(side, across), 0, 0],
    turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
    surface: { type: "rectangle", width, depth: thickness },
    matter: "leather",
  });
  return declareObjectPart({
    kg,
    pieces: {
      band: {
        ...LEATHER,
        shape: {
          type: "path",
          section: { width, thickness, across: { x: 0, y: 0, z: 1 } },
          points: [{ center: { x: 0, y: 0 }, radii: { x: across, y: up }, from: 0, to: 180 }],
        },
        volume: times(0.5, times(times(width, thickness), ellipseLength(across, up))),
      },
    },
    rig: { symmetries: sidesAlike([["tailEnd", "heelEnd"]]) },
    sites: {
      // The underside of the highest place lies on the shoulder.
      shoulder: {
        at: [0, drop, 0],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "rectangle", width, depth: width },
        matter: "leather",
      },
      tailEnd: end(-1),
      heelEnd: end(1),
    },
  });
}
