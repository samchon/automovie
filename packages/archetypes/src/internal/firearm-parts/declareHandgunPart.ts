import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { MEASURE } from "../authored-measures/MEASURE";
import { HANDGUN_DRESSES } from "../firearm-geometry/HANDGUN_DRESSES";
import { HANDGUN_MODELS } from "../firearm-geometry/HANDGUN_MODELS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { HANDGUN_ACTIONS_SIZES } from "../stage-mechanisms/HANDGUN_ACTIONS_SIZES";
import { HANDGUN_AMMUNITION } from "../stage-mechanisms/HANDGUN_AMMUNITION";
import { HANDGUN_SIGHTS } from "../stage-mechanisms/HANDGUN_SIGHTS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { flintlockPistolPart } from "./flintlockPistolPart";
import { pistolPart } from "./pistolPart";
import { revolverPart } from "./revolverPart";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Figures = Readonly<Partial<Record<Dimension, number>>>;

/** A handgun on the base of its grip, its muzzle toward `+Z` and its backstrap at `z = 0`. */
export function declareHandgunPart(
  params: AutoMovieArchetypeHandgun.IPartParams,
  reference: typeof AutoMovieArchetypeHandgun.REFERENCE,
): IAutoMoviePartAssembly {
  const frame: AutoMovieArchetypeHandgun.Frame = params.frame ?? "fullSize";
  const build: AutoMovieArchetypeHandgun.IBuild = { ...HANDGUN_ACTIONS_SIZES, ...params.build };
  const load: IObjectPart.Measure | undefined = params.loaded === true
    ? (params.load ?? HANDGUN_AMMUNITION[frame])
    : undefined;
  const { model: first, ...estimates } = reference[frame];
  const model: AutoMovieArchetypeHandgun.Model = params.model ?? first;
  const models: Readonly<Partial<Record<string, Figures>>> = HANDGUN_MODELS[frame];
  const figures = {
    ...estimates,
    ...models[first],
    ...models[model],
    ...HANDGUN_SIGHTS[model]?.[params.sights ?? "polymer"],
    // The first model's mass, read or estimated, belongs to that pistol alone.
    ...(model !== first ? { mass: models[model]?.mass } : {}),
  } as Readonly<Record<Dimension, number>>;
  const { size, kg } = ownSizes(figures, params, [params.build]);
  const { barrel, ball } = size;
  const own = { ...size, triggerTravel: params.triggerTravel ?? figures.triggerTravel };
  const object: IObjectPart = ((): IObjectPart => {
    switch (frame) {
      case "fullSize":
      case "compact":
        return pistolPart(own, build, load);
      case "revolver":
        return revolverPart(
          {
            ...own,
            // It is aimed over its cylinder and its barrel.
            sightRadius:
              params.sightRadius ??
              (model === first && params.barrel === undefined
                ? size.sightRadius
                : MEASURE.plus(barrel, build.cylinder)),
          },
          build,
          load,
        );
      case "flintlock":
        return flintlockPistolPart(
          { ...own, ball, sightRadius: params.sightRadius ?? barrel },
          build,
          load,
        );
    }
  })();
  const assembly = declareObjectPart({
    ...object,
    kg: kg === undefined || load === undefined ? kg : MEASURE.plus(kg, load),
    pieces: dressPieces(object.pieces, HANDGUN_DRESSES[frame]),
  });
  const base = assembly.uses[assembly.base]!;
  const options = (table: object) => Object.fromEntries(Object.keys(table).map((name) => [name, {}]));
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: {
        ...base,
        draw: {
          family: "handgun",
          units: { load: "kg" },
          ...(params.loaded === true && {
            fixed: { load: params.load },
            laws: { load: HANDGUN_AMMUNITION[frame] },
            limits: {
              load: {
                unit: "kg", minimum: 0, maximum: null,
                source: "A load cannot subtract weight from the empty frame.",
              },
            } as const,
          }),
          choices: {
            model: { value: model, options: options(models) },
            ...(params.sights !== undefined && {
              sights: { value: params.sights, options: options(HANDGUN_SIGHTS[model] ?? {}) },
            }),
          },
        },
      },
    },
  };
}
