import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { MEASURE } from "../authored-measures/MEASURE";
import { INSTRUMENT_ACCESSORY_BUILD } from "../instrument-accessory/INSTRUMENT_ACCESSORY_BUILD";
import { INSTRUMENT_ACCESSORY_DRESS } from "../instrument-accessory/INSTRUMENT_ACCESSORY_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { ellipseLength } from "./ellipseLength";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * The cord with the pad and the seams that are not declared, kg/m³. With this density the reference
 * strap has its reference mass.
 */
const CORD = { matter: "fabric", kgPerM3: 1569} as const;

/**
 * A neck loop through an adjuster, with a lead from there down to an open hook, hanging in the XY
 * plane from the nape at the origin.
 */
export function declareSaxophoneStrapPart(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"saxophoneStrap">,
  reference: (typeof AutoMovieArchetypeInstrumentAccessory.REFERENCE)["saxophoneStrap"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { hookMouth, hookWire, adjuster }: AutoMovieArchetypeInstrumentAccessory.ISaxophoneStrapBuild =
    { ...INSTRUMENT_ACCESSORY_BUILD.saxophoneStrap, ...params.build };
  const { cordDiameter, lead, hookRadius } = size;
  const cord: Measure = times(0.5, cordDiameter);
  const across: Measure = times(0.5, size.neckWidth);
  const down: Measure = times(0.5, size.neckDrop);
  const section: Measure = times(Math.PI, times(cord, cord));
  const below = (distance: Measure): Measure => times(-1, distance);
  /** The middle lines of the loop's lowest place and of the hook's top. */
  const low: Measure = plus(cord, times(2, down));
  const end: Measure = plus(low, lead);
  const wire: Measure = times(hookWire, cord);
  const thick = (share: number): Measure => times(share, cordDiameter);
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        loop: {
          ...CORD,
          at: [0, below(plus(cord, down)), 0],
          shape: {
            type: "path",
            points: [{ center: { x: 0, y: 0 }, radii: { x: across, y: down }, from: 0, to: 360 }],
            radius: cord,
            closed: true,
            round: true,
          },
          volume: times(section, ellipseLength(across, down)),
        },
        lead: rodPiece(cord, lead, { ...CORD, at: [0, below(plus(low, times(0.5, lead))), 0] }),
        adjuster: boxPiece([thick(adjuster.width), thick(adjuster.height), thick(adjuster.depth)], {
          matter: "plastic",
          at: [0, below(low), 0],
        }),
        hook: {
          matter: "steel",
          at: [0, below(plus(end, hookRadius)), 0],
          // The wire starts at the top, and the mouth lies between its end and there.
          turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
          shape: {
            type: "torus",
            radius: hookRadius,
            tube: wire,
            arc: { from: 0, to: 360 - hookMouth },
            round: true,
          },
          volume: times(
            2 * Math.PI * Math.PI * (1 - hookMouth / 360),
            times(hookRadius, times(wire, wire)),
          ),
        },
      },
      INSTRUMENT_ACCESSORY_DRESS,
    ),
    sites: {
      // The inside of the loop lies on the nape.
      neck: {
        at: [0, below(cordDiameter), 0],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "point" },
        matter: "fabric",
      },
      // The ring of an instrument hangs in the hook.
      hook: {
        at: [0, below(plus(end, hookRadius)), 0],
        surface: { type: "round", radius: hookRadius },
        matter: "steel",
      },
      adjuster: bodyGrip(
        [0, below(low), 0],
        "y+z",
        thick(adjuster.height),
        thick(adjuster.depth / 2),
        { matter: "plastic" },
      ),
    },
  });
}
