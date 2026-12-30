import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MAKEUP_ITEM_COLORS } from "../makeup-item/MAKEUP_ITEM_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { ringAxis } from "../object-parts/ringAxis";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Density of short hairs round a wire, kilograms per cubic metre. An estimate. */
const HAIRS: number = 400;

/** The radius of each whorl of hairs, from the rod to the tip, in shares of the widest. */
const WHORLS: readonly number[] = [0.5, 0.68, 0.82, 0.93, 1, 0.98, 0.9, 0.78, 0.62, 0.46];

/** A mascara wand along `+Z` on the rim of its cap and its widest hairs. */
export function declareMascaraWandPart(
  params: AutoMovieArchetypeMakeupItem.IMascaraWandPartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["mascaraWand"],
  stock: AutoMovieArchetypeMakeupItem.IWandBuild,
): IAutoMoviePartAssembly {
  const { build } = params;
  const { tubeLength: _tube, ...own } = reference;
  const { size, kg } = ownSizes(own, params, [build, params.skirtDepth]);
  const { belly: widest, tip, end, root } = { ...stock, ...build };
  const colors = { ...MAKEUP_ITEM_COLORS, ...params.colors };
  const { capLength, stemLength, brushLength, wallThickness: wall } = size;
  const cap: Measure = scaled<string>(0.5, size.capDiameter);
  const stem: Measure = scaled<string>(0.5, size.stemDiameter);
  const head: Measure = scaled<string>(0.5, size.brushDiameter);
  const skirt: Measure = params.skirtDepth ?? scaled<string>(0.45, capLength);
  const solid: Measure = difference<string>(capLength, skirt);
  // The rod is held in the solid end of the cap.
  const held: Measure = sum<string>(skirt, scaled<string>(root, capLength));
  const belly: Measure = scaled<string>(widest, brushLength);
  const { place, grip, rod } = ringAxis(cap, head, sum<string>(stemLength, belly));
  const plastic = { matter: "plastic", turns: rod } as const;
  return declareObjectPart({
    kg,
    pieces: {
      capSkirt: rodPiece(cap, skirt, {
        ...plastic,
        color: colors.cap,
        bore: difference<string>(cap, wall),
        at: place(scaled<string>(-0.5, skirt)),
      }),
      cap: turnedPiece(
        [
          { y: 0, radius: scaled<string>(end.radius, cap) },
          { y: scaled<string>(end.length, capLength), radius: cap },
          { y: solid, radius: cap },
        ],
        { ...plastic, color: colors.cap, at: place(scaled<string>(-1, capLength)) },
      ),
      stem: rodPiece(stem, sum<string>(held, stemLength), {
        ...plastic,
        color: colors.rod,
        at: place(scaled<string>(0.5, difference<string>(stemLength, held))),
      }),
      brush: turnedPiece(
        [
          { y: 0, radius: stem },
          { y: belly, radius: head },
          { y: brushLength, radius: scaled<string>(tip, head) },
        ],
        {
          matter: "fabric",
          kgPerM3: HAIRS,
          color: colors.brush,
          at: place(stemLength),
          turns: rod,
          // The whorls belong to the brush as it is made without a build of the author's own.
          ...(build === undefined ? { drawing: whorls(head, brushLength) } : {}),
        },
      ),
    },
    sites: {
      capGrip: {
        at: place(difference<string>(scaled<string>(0.5, solid), capLength)),
        turns: grip,
        surface: { type: "span", length: solid, radius: cap },
        matter: "plastic",
      },
      // It comes down on the shoulder round the neck of the tube.
      seat: {
        at: place(0),
        turns: rod,
        surface: {
          type: "round",
          radius: difference<string>(cap, scaled<string>(0.5, wall)),
          thickness: wall,
        },
        matter: "plastic",
      },
      wandTip: {
        at: place(sum<string>(stemLength, brushLength)),
        turns: rod,
        surface: { type: "round", radius: scaled<string>(tip, head) },
        matter: "fabric",
      },
    },
  });
}

/** The hairs that a wire twists into whorls. */
function whorls(radius: Measure, length: Measure): IObjectPart.IPiece["drawing"] {
  const pitch = quotient<never>(1, WHORLS.length);
  return Sketch.revolve<string>(
    [
      [0, 0] as const,
      ...WHORLS.flatMap((share, index) =>
        ([[0.72, 0], [1, 0.3], [1, 0.6], [0.72, 0.9]] as const).map(
          ([out, along]) => [
            scaled<never>(out, share),
            scaled<never>(sum<never>(index, along), pitch),
          ] as const,
        ),
      ),
      [0.3, 1] as const,
      [0, 1] as const,
    ].map(([out, along]) => ({
      x: scaled<string>(out, radius),
      y: scaled<string>(along, length),
    })),
  );
}
