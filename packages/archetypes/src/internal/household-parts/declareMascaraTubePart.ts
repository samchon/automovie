import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MAKEUP_ITEM_COLORS } from "../makeup-item/MAKEUP_ITEM_COLORS";
import { MAKEUP_ITEM_DRESSES } from "../makeup-item/MAKEUP_ITEM_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { heldContents } from "../object-parts/heldContents";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** An open mascara tube on its foot, without the wand that closes it. */
export function declareMascaraTubePart(
  params: AutoMovieArchetypeMakeupItem.IMascaraTubePartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["mascaraTube"],
): IAutoMoviePartAssembly {
  const { mascara } = params;
  const { size, kg } = ownSizes(reference, params, [params.neckLength]);
  const colors = { ...MAKEUP_ITEM_COLORS, ...params.colors };
  const { tubeLength, wallThickness: wall } = size;
  const radius: Measure = scaled<string>(0.5, size.tubeDiameter);
  const cap: Measure = scaled<string>(0.5, size.capDiameter);
  const edge: Measure = scaled<string>(0.5, wall);
  const cut: Measure = difference<string>(radius, edge);
  const inner: Measure = difference<string>(radius, wall);
  const neck: Measure = difference<string>(cap, wall);
  const mouth: Measure = difference<string>(neck, wall);
  const rise: Measure = params.neckLength ?? scaled<string>(0.4, size.capLength);
  const room: Measure = difference<string>(tubeLength, scaled<string>(2, wall));
  const middle: Measure = scaled<string>(0.5, tubeLength);
  const shoulder: Measure = difference<string>(tubeLength, wall);
  const plastic = { matter: "plastic", color: colors.tube } as const;
  const paste =
    mascara !== undefined
      ? heldContents(
          {
            ...rodPiece(inner, room, { matter: "food" }),
            at: [0, middle, 0],
          },
          // A paste keeps the form in which it lies.
          {
            share: mascara.level,
            repose: 90,
            ...(mascara.density !== undefined ? { density: mascara.density } : {}),
          },
          { color: colors.mascara },
        )
      : undefined;
  return declareObjectPart({
    kg,
    pieces: dressPieces({
      tubeBottom: turnedPiece(
        [
          { y: 0, radius: cut },
          { y: edge, radius },
          { y: wall, radius },
        ],
        plastic,
      ),
      tube: rodPiece(radius, room, { ...plastic, bore: inner, at: [0, middle, 0] }),
      shoulder: turnedPiece(
        [
          { y: 0, radius, bore: mouth },
          { y: edge, radius, bore: mouth },
          { y: wall, radius: cut, bore: mouth },
        ],
        { ...plastic, at: [0, shoulder, 0] },
      ),
      neck: rodPiece(neck, rise, {
        ...plastic,
        bore: mouth,
        at: [0, sum<string>(tubeLength, scaled<string>(0.5, rise)), 0],
      }),
      ...paste?.pieces,
    }, MAKEUP_ITEM_DRESSES.mascaraTube),
    sites: {
      tubeBody: bodyGrip([0, middle, 0], "y+z", tubeLength, radius, { matter: "plastic" }),
      wandSeat: {
        at: [0, tubeLength, 0],
        surface: {
          type: "round",
          radius: scaled<string>(0.5, sum<string>(cut, neck)),
          thickness: difference<string>(cut, neck),
        },
        matter: "plastic",
      },
    },
    ...(paste !== undefined
      ? { rig: { channels: paste.channels }, outputs: paste.outputs }
      : {}),
  });
}
