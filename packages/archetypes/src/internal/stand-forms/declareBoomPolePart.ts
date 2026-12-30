import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, most } = MEASURE;

/**
 * The two tubes: thin aluminium, the inner one drawn as a full rod. With this density the
 * reference pole has its reference mass, kg/m³.
 */
const TUBES = { matter: "aluminium", kgPerM3: 942 } as const;

/** A boom pole lying level along `+X`, its microphone drawing out through a locking collar. */
export function declareBoomPolePart(
  params: AutoMovieArchetypeProductionGear.IPartParams,
  reference: typeof AutoMovieArchetypeProductionGear.REFERENCE.boomPole,
  { sleeve, collar, capsule }: AutoMovieArchetypeProductionGear.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { diameter, outerLength, innerLength, micDiameter, micLength } = size;
  const front: Measure = times(0.5, outerLength);
  const innerEnd: Measure = plus(front, micDiameter);
  const tube: Measure = times(0.5, diameter);
  const inner: Measure = times(0.5, size.innerDiameter);
  const mic: Measure = times(0.5, micDiameter);
  const sleeveLength: Measure = times(sleeve.length, outerLength);
  const sleeveRadius: Measure = times(times(0.5, sleeve.diameter), diameter);
  // It lies on the thicker of its microphone and its sleeves.
  const lying = (x: Measure) => ({
    at: [x, most(sleeveRadius, mic), 0] as IObjectPart.Point,
    turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
  });
  const places = {
    lower: less(times(0.5, sleeveLength), front),
    upper: less(times(sleeve.upper, outerLength), times(0.5, sleeveLength)),
  };
  const grip = (x: Measure): IObjectPart.IPiece =>
    rodPiece(sleeveRadius, sleeveLength, { matter: "foam", bore: tube, ...lying(x) });
  const hold = (x: Measure): IObjectPart.ISite =>
    bodyGrip(lying(x).at, "x+y", sleeveLength, sleeveRadius, { matter: "foam" });
  const station = ({ at, width }: AutoMovieArchetypeProductionGear.ICapsuleRow) => ({
    y: times(at, micLength),
    radius: times(width, mic),
  });
  const [foot, next, ...more] = capsule.map(station);
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        outerTube: rodPiece(tube, outerLength, { ...TUBES, bore: inner, ...lying(0) }),
        lowerSleeve: grip(places.lower),
        upperSleeve: grip(places.upper),
        lockCollar: rodPiece(times(times(0.5, collar), diameter), diameter, {
          matter: "aluminium",
          bore: tube,
          ...lying(less(front, tube)),
        }),
        innerTube: rodPiece(inner, innerLength, {
          ...TUBES,
          ...lying(less(innerEnd, times(0.5, innerLength))),
          on: "extension",
        }),
        capsule: turnedPiece([foot!, next!, ...more], {
          matter: "foam",
          ...lying(innerEnd),
          on: "extension",
        }),
      },
      PROP_DETAILS.productionGear,
    ),
    moves: {
      extension: { type: "slide", range: [0, size.extension], ...lying(innerEnd) },
    },
    sites: {
      lowerGrip: hold(places.lower),
      upperGrip: hold(places.upper),
      micCapsule: {
        at: lying(plus(innerEnd, micLength)).at,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "foam",
        on: "extension",
      },
    },
  });
}
