import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { CREATE_SWORD_SHAPES_SHAPES } from "../stage-prop-geometry/CREATE_SWORD_SHAPES_SHAPES";
import { swordBlade } from "./swordBlade";
import { swordHilt } from "./swordHilt";

type Figures = Readonly<Record<"bladeLength" | "bladeWidth" | "hiltLength" | "mass", number>>;

/** The read model that a kind has without another choice. */
const FIRST: Readonly<Partial<Record<AutoMovieArchetypeSword.Kind, string>>> = {
  longsword: "crecy",
  armingSword: "knight",
  sabre: "officer",
};

/** A blade up `+Y` from its shoulder at the origin, its hilt below and its true edge toward `+Z`. */
export function declareSwordPart(
  params: AutoMovieArchetypeSword.IPartParams,
  reference: typeof AutoMovieArchetypeSword.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeSword.Kind = params.kind ?? "armingSword";
  const shape: AutoMovieArchetypeSword.IShape = {
    ...CREATE_SWORD_SHAPES_SHAPES[kind],
    ...params.build,
  };
  const models: Readonly<Partial<Record<string, Readonly<Record<string, Partial<Figures>>>>>> =
    SWORD_MODELS;
  const { bladeLength, bladeWidth, hiltLength, mass } = {
    ...reference[kind],
    ...models[kind]?.[params.model ?? FIRST[kind] ?? ""],
  } as Figures;
  const { size, kg } = ownSizes({ bladeLength, bladeWidth, hiltLength, mass }, params, [
    params.build,
    params.blade,
    params.hilt,
  ]);
  const hilt = fitHandle(
    params.hilt,
    { turn: OBJECT_TURNS.Y_TO_NEG_Y },
    swordHilt(kind, shape, size.hiltLength),
  );
  const blade: Required<Pick<IObjectPart, "pieces" | "sites">> = swordBlade(
    shape,
    { length: size.bladeLength, width: size.bladeWidth },
    params.bladeKg,
  );
  const own: boolean = params.blade === undefined;
  return declareObjectPart({
    kg,
    pieces: { ...hilt.pieces, ...(own ? blade.pieces : {}) },
    components: {
      ...hilt.components,
      ...(params.blade !== undefined
        ? {
            blade: {
              part: params.blade,
              sites: Object.fromEntries(Object.keys(blade.sites).map((name) => [name, name])),
            },
          }
        : {}),
    },
    sites: { ...hilt.sites, ...(own ? blade.sites : {}) },
  });
}
