import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pressedKeys } from "./pressedKeys";

type Measure = IObjectPart.Measure;

/**
 * Density of a remote's case with the battery and boards in it, kg/m³. With it the catalogue
 * remote weighs what its maker states.
 */
const HOUSING: number = 1580;

/** An upright remote whose round keys stand out of its front by their stroke. */
export function declareRemotePart(
  params: AutoMovieArchetypeRemote.IPartParams,
  models: typeof AutoMovieArchetypeRemote.MODELS,
  build: AutoMovieArchetypeRemote.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    models[params.model ?? "siri"] as Readonly<
      Record<AutoMovieArchetypeRemote.Dimension, number>
    >,
    params,
  );
  const { width, height, thickness } = size;
  const { button, keys, hold } = build;
  const face: Measure = scaled<string>(0.5, thickness);
  const stroke: Measure = scaled<string>(build.travel, thickness);
  const columns: number = builtCount(keys.columns, 0);
  const round = [
    { name: "button", x: 0, y: button.y, row: 0, diameter: button.diameter },
    ...Array.from({ length: columns * builtCount(keys.rows, 0) }, (_, index) => ({
      name: `key${index}`,
      x: ((index % columns) - (columns - 1) / 2) * keys.across,
      y: keys.y,
      row: Math.floor(index / columns),
      diameter: keys.diameter,
    })),
  ];
  return declareObjectPart({
    kg,
    counts: {
      columns: { count: keys.columns, least: 0, reason: "Keys stand in whole columns." },
      rows: { count: keys.rows, least: 0, reason: "Keys stand in whole rows." },
    },
    pieces: {
      case: boxPiece([width, height, thickness], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, scaled<string>(0.5, height), 0],
        slab: {
          along: "z",
          corner: scaled<string>(build.corner, width),
          round: scaled<string>(0.2, thickness),
        },
      }),
    },
    // The field stands upright from the bottom edge, so its rows go up along its `-Z`.
    components: pressedKeys(
      { at: [0, 0, face], turn: OBJECT_TURNS.Y_TO_POS_Z, width, depth: height },
      { height: stroke, stroke },
      round.map(({ name, x, y, row, diameter }) => ({
        name,
        control: name,
        site: name,
        x: scaled<string>(x, width),
        z: difference<string>(scaled<string>(row * keys.down, width), scaled<string>(y, height)),
        diameter: scaled<string>(build.cap * diameter, width),
      })),
    ),
    sites: {
      grip: bodyGrip(
        [0, scaled<string>(hold.y, height), 0],
        "y-z",
        scaled<string>(hold.length, height),
        face,
        { matter: "plastic" },
      ),
      pinch: bodyGrip([0, hold.pinch, 0], "x-z", width, face, { matter: "plastic" }),
    },
  });
}
