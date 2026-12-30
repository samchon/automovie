import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { VIOLIN_SIZES } from "../instrument-construction/VIOLIN_SIZES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { VIOLIN_BUILD } from "../stringed-instruments/VIOLIN_BUILD";
import { bowedPieces } from "./bowedPieces";
import { layInstrument } from "./layInstrument";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/**
 * A violin lying on its back, its belly up: the hollow body from its tail at `-X` to the neck's
 * root at the origin, the neck to the nut, and the pegbox and scroll beyond. It has no chinrest.
 *
 * The strings run their length from the nut, so the bridge stands where they end and the body
 * stop is their length less the neck.
 */
export function declareViolinPart(
  params: AutoMovieArchetypeViolin.IPartParams,
  reference: typeof AutoMovieArchetypeViolin.REFERENCE,
): IAutoMoviePartAssembly {
  const { size: sold = "4/4", handed, build: own } = params;
  // The reference mass is that of a full-size violin.
  const { size, kg } = ownSizes({ ...reference, ...publishedSizes(sold) }, params, [
    own,
    sold === "4/4" ? undefined : sold,
  ]);
  const build: AutoMovieArchetypeViolin.IBuild = { ...VIOLIN_BUILD, ...own };
  const { bodyLength, scale, bridgeHeight, bridgeSpacing } = size;
  const neckWidth: Measure = size.fingerboard;
  const boardThickness: Measure = times(build.neck.board, neckWidth);
  /** The ribs with the two plates on them, each its share of the whole. */
  const depth: Measure = times(MEASURE.over(1, less(1, times(2, build.plate))), size.rib);
  const middle: Measure = times(0.5, depth);
  /** The scroll's own turn is as wide as the neck. */
  const pegboxLength: Measure = less(size.scroll, neckWidth);
  const bowed = bowedPieces({
    lay: layInstrument("onBack", [times(-1, bodyLength), middle, 0]),
    form: build,
    plate: build.plate,
    // With this density the reference violin has its reference mass.
    ribKgPerM3: 306,
    soundHole: build.soundHole,
    bridge: build.bridge,
    tailpiece: build.tailpiece,
    high: handed === "left" ? -1 : 1,
    size: {
      outline: build.outline,
      bodyLength,
      lowerBout: size.lowerBout,
      waist: size.waist,
      upperBout: size.upperBout,
      depth,
      stop: less(scale, size.neck),
      neckLength: size.neck,
      neckWidth,
      neckDepth: less(size.neckThickness, boardThickness),
      boardThickness,
      boardLength: times(build.neck.length, scale),
      flare: build.neck.flare,
      bridgeHeight,
      projection: times(build.neck.projection, bridgeHeight),
      spacing: times(over(1, 3), bridgeSpacing),
      nutSpacing: times(over(1, 3), size.nutSpacing),
      string: build.string,
      pegboxLength,
      pegboxLean: build.pegboxLean,
      pegs: build.pegs.along.map((beyond) => times(beyond, pegboxLength)),
    },
  });
  const [radius, out, tuck] = build.endButton;
  return declareObjectPart({
    kg,
    panels: bowed.panels,
    groups: bowed.groups,
    pieces: {
      ...bowed.pieces,
      endButton: rodBetween(
        times(radius, bridgeSpacing),
        [times(less(-1, out), bodyLength), middle, 0],
        [times(less(tuck, 1), bodyLength), middle, 0],
        { matter: "wood", kgPerM3: MATERIAL_DENSITIES.ebony },
      ),
    },
    moves: bowed.moves,
    sites: {
      ...bowed.sites,
      neck: bodyGrip(
        [
          times(0.5, size.neck),
          plus(middle, bowed.neckZ(times(0.5, size.neck)), times(0.5, boardThickness)),
          0,
        ],
        "x+y",
        size.neck,
        times(0.5, size.neckThickness),
        { matter: "wood" },
      ),
    },
  });
}

/** The published measures of a size of violin, metres. */
function publishedSizes(
  sold: AutoMovieArchetypeViolin.Size,
): Readonly<Record<Exclude<AutoMovieArchetypeViolin.Dimension, "mass">, number>> {
  const read = (key: AutoMovieArchetypeViolin.Dimension): number => VIOLIN_SIZES[sold][key]!.value;
  return {
    bodyLength: read("bodyLength"),
    bridgeHeight: read("bridgeHeight"),
    bridgeSpacing: read("bridgeSpacing"),
    fingerboard: read("fingerboard"),
    lowerBout: read("lowerBout"),
    neck: read("neck"),
    neckThickness: read("neckThickness"),
    nutSpacing: read("nutSpacing"),
    rib: read("rib"),
    scale: read("scale"),
    upperBout: read("upperBout"),
    waist: read("waist"),
  };
}
