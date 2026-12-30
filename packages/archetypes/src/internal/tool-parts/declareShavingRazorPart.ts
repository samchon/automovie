import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

/** Estimated tilt of a cartridge, degrees, the rise of its blades, metres, and their number. */
const CARTRIDGE = { pivot: 40, bladeRise: 0.0003, blades: 3 } as const;

/** Density of a round handle that weighs what `edwinJagger` leaves for it, kg/m³. */
const HANDLE: number = 4300;

/** A razor along `+Z` from its butt, the cartridge face up and tilting back about its lower edge. */
export function declareShavingRazorPart(
  params: AutoMovieArchetypeShavingRazor.IPartParams,
  {
    models,
    reference,
    build,
  }: {
    readonly models: typeof AutoMovieArchetypeShavingRazor.MODELS;
    readonly reference: typeof AutoMovieArchetypeShavingRazor.REFERENCE;
    readonly build: typeof AutoMovieArchetypeShavingRazor.BUILD;
  },
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { ...models[params.model ?? "gilletteMach3"], ...reference } as Readonly<
      Record<"length" | "mass" | "width" | "headWidth" | "headHeight" | "headLength", number>
    >,
    params,
    [params.handle],
  );
  const { length, headWidth, headHeight, headLength } = size;
  const { bladeLength, bladeDepth, bladeField } = { ...build, ...params.build };
  const rise: Measure = params.bladeRise ?? CARTRIDGE.bladeRise;
  const stated: number = params.blades ?? CARTRIDGE.blades;
  const blades = { dimension: "{blade.count}" };
  const index = { dimension: "{blade}" };
  const radius: Measure = scaled<string>(0.5, size.width);
  const root: Measure = difference<string>(length, headLength);
  const middle: Measure = sum<string>(root, scaled<string>(0.5, headLength));
  const held: IObjectPart.Point = [0, radius, scaled<string>(0.5, root)];
  const handle = fitHandle(
    params.handle,
    { at: [0, radius, root], turn: OBJECT_TURNS.Y_TO_NEG_Z },
    {
      pieces: {
        handle: rodPiece(radius, root, {
          matter: "steel",
          kgPerM3: HANDLE,
          at: held,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      sites: { grip: bodyGrip(held, "z+y", root, radius, { matter: "steel" }) },
    },
  );
  return declareObjectPart({
    groups: [{
      index: "blade",
      count: { name: "blades", value: stated, least: 1, reason: "The cartridge cuts with at least one blade." },
      each: {
        pieces: {
          "blade{blade}": boxPiece(
            [scaled<string>(bladeLength, headWidth), rise, scaled<string>(bladeDepth, headLength)],
            {
              matter: "steel",
              on: "pivot",
              at: [
                0,
                sum<string>(headHeight, scaled<string>(0.5, rise)),
                sum<string>(
                  middle,
                  scaled<string>(
                    difference<string>(quotient<string>(sum<string>(index, 0.5), blades), 0.5),
                    scaled<string>(bladeField, headLength),
                  ),
                ),
              ],
            },
          ),
        },
      },
    }],
    kg,
    pieces: {
      head: boxPiece([headWidth, headHeight, headLength], {
        matter: "plastic",
        on: "pivot",
        at: [0, scaled<string>(0.5, headHeight), middle],
        bevel: scaled<string>(0.08, headLength),
      }),
      ...handle.pieces,
    },
    components: handle.components,
    moves: {
      pivot: {
        type: "hinge",
        range: [0, params.pivot ?? CARTRIDGE.pivot],
        at: [0, 0, root],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
    },
    sites: {
      face: {
        on: "pivot",
        at: [0, sum<string>(headHeight, rise), middle],
        surface: { type: "rectangle", width: headWidth, depth: headLength },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}
