import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { swordFigures } from "../blade-parts/swordFigures";
import { CARRIER_DRESS } from "../costume-fittings/CARRIER_DRESS";
import { CARTRIDGE_BOX_BUILD } from "../costume-fittings/CARTRIDGE_BOX_BUILD";
import { HOLSTER_MODELS } from "../costume-fittings/HOLSTER_MODELS";
import { HOLSTER_STRAP } from "../costume-fittings/HOLSTER_STRAP";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { HOLSTER_BANDS } from "../wearable-geometry/HOLSTER_BANDS";
import { HOLSTER_BLADE_FIT } from "../wearable-geometry/HOLSTER_BLADE_FIT";
import { HOLSTER_SWORDS } from "./HOLSTER_SWORDS";
import { bladeCarrierPart } from "./bladeCarrierPart";
import { cartridgeBoxPart } from "./cartridgeBoxPart";
import { holsterPart } from "./holsterPart";
import { quiverPart } from "./quiverPart";

/** What a weapon or its ammunition is carried in on the body, the wearer on its `-X` side. */
export function declareCarrierPart(
  params: AutoMovieArchetypeHolster.IPartParams,
  reference: typeof AutoMovieArchetypeHolster.REFERENCE,
): IAutoMoviePartAssembly {
  const object: IObjectPart = carrierOf(params, reference);
  return declareObjectPart({ ...object, pieces: dressPieces(object.pieces, CARRIER_DRESS) });
}

function carrierOf(
  params: AutoMovieArchetypeHolster.IPartParams,
  reference: typeof AutoMovieArchetypeHolster.REFERENCE,
): IObjectPart {
  switch (params.kind) {
    case undefined:
    case "holster": {
      const { ride = 0 } = HOLSTER_MODELS.holster![params.model ?? "midRide"];
      const { size, kg } = ownSizes({ ...reference.holster, ride }, params, [params.strap]);
      return weighed(
        kg,
        holsterPart(
          size,
          params.strap === undefined ? undefined : { ...HOLSTER_STRAP, ...params.strap },
        ),
      );
    }
    case "scabbard": {
      const { size, kg } = ownSizes(
        {
          ...reference.scabbard,
          ...fitted(params.blade ?? "knight"),
          // The reference mass is that of the arming sword's scabbard.
          ...(params.blade !== undefined && params.blade !== "knight" ? { mass: undefined } : {}),
        } as SheathFigures,
        params,
      );
      return weighed(kg, bladeCarrierPart(size, "wood"));
    }
    case "sheath": {
      const { size, kg } = ownSizes(
        {
          ...reference.sheath,
          ...(params.blade !== undefined ? { ...fitted(params.blade), mass: undefined } : {}),
        } as SheathFigures,
        params,
      );
      return weighed(kg, bladeCarrierPart(size, "leather"));
    }
    case "quiver": {
      const { slots, ...figures } = reference.quiver;
      const { size, kg } = ownSizes(figures, params);
      return weighed(kg, quiverPart(size, params.slots ?? slots));
    }
    case "pouch": {
      const { slots, ...figures } = reference.pouch;
      const { length, thickness, depth, width } = HOLSTER_BANDS.pouch as Required<
        (typeof HOLSTER_BANDS)["pouch"]
      >;
      const { size, kg } = ownSizes(
        {
          ...figures,
          length: publishedSize(length),
          thickness: publishedSize(thickness),
          depth: publishedSize(depth),
          width: publishedSize(width),
        },
        params,
        [params.build],
      );
      return weighed(
        kg,
        cartridgeBoxPart(size, { ...CARTRIDGE_BOX_BUILD, ...params.build }, params.slots ?? slots),
      );
    }
  }
}

type SheathFigures = Readonly<
  Record<"length" | "width" | "thickness" | "wall" | "throat" | "throatLip" | "mass", IObjectPart.Measure>
>;

/** The length and the width of a carrier made to the blade of a sword part. */
function fitted(
  blade: AutoMovieArchetypeHolster.Blade,
): Readonly<Record<"length" | "width", IObjectPart.Measure>> {
  const { kind, model } = HOLSTER_SWORDS[blade];
  const { bladeLength, bladeWidth } = swordFigures(kind, model, AutoMovieArchetypeSword.REFERENCE);
  return {
    length: MEASURE.plus(bladeLength, HOLSTER_BLADE_FIT.length),
    width: MEASURE.plus(bladeWidth, HOLSTER_BLADE_FIT.width),
  };
}

function weighed(kg: IObjectPart.Measure | undefined, object: IObjectPart): IObjectPart {
  return kg === undefined ? object : { ...object, kg };
}
