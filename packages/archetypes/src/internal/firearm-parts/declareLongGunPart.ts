import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { LONG_GUN_BANDS } from "../firearm-geometry/LONG_GUN_BANDS";
import { LONG_GUN_BUILD } from "../firearm-geometry/LONG_GUN_BUILD";
import { LONG_GUN_CALIBRES } from "../firearm-geometry/LONG_GUN_CALIBRES";
import { LONG_GUN_DRESS } from "../firearm-geometry/LONG_GUN_DRESS";
import { LONG_GUN_FORMS } from "../firearm-geometry/LONG_GUN_FORMS";
import { LONG_GUN_MODELS } from "../firearm-geometry/LONG_GUN_MODELS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import { LONG_GUN_LOCK_SIZES } from "../stage-mechanisms/LONG_GUN_LOCK_SIZES";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { GUN_SIGHT_DRESS } from "./GUN_SIGHT_DRESS";
import { longGunPart } from "./longGunPart";

type Dimension = AutoMovieArchetypeLongGun.Dimension;
type Kind = AutoMovieArchetypeLongGun.Kind;
type Figures = Readonly<Partial<Record<Dimension, number>>>;

/** A long gun along `+Z` from its butt plate, its barrel's line through the origin. */
export function declareLongGunPart(
  params: AutoMovieArchetypeLongGun.IPartParams,
  reference: typeof AutoMovieArchetypeLongGun.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: Kind = params.kind ?? "carbine";
  const build: AutoMovieArchetypeLongGun.IPartBuild = { ...LONG_GUN_BUILD, ...params.build };
  const lock: ILongGunLockSizes = {
    flint: { ...LONG_GUN_LOCK_SIZES.flint, ...params.lock?.flint },
    rod: { ...LONG_GUN_LOCK_SIZES.rod, ...params.lock?.rod },
    stud: { ...LONG_GUN_LOCK_SIZES.stud, ...params.lock?.stud },
    bolt: { ...LONG_GUN_LOCK_SIZES.bolt, ...params.lock?.bolt },
    lever: { ...LONG_GUN_LOCK_SIZES.lever, ...params.lock?.lever },
    breech: { ...LONG_GUN_LOCK_SIZES.breech, ...params.lock?.breech },
  };
  const { model: first, ...estimates }: { readonly model?: string } & Figures = reference[kind];
  const models: Readonly<
    Partial<Record<Kind, Readonly<Partial<Record<string, Figures>>>>>
  > = LONG_GUN_MODELS;
  const read = models[kind];
  const model: string | undefined = params.model ?? first;
  const figures = {
    ...Object.fromEntries(
      Object.entries(LONG_GUN_BANDS[kind]).map(([name, figure]) => [name, publishedSize(figure)]),
    ),
    ...estimates,
    ...read?.[first ?? ""],
    ...read?.[model ?? ""],
    // The first gun's mass, read or estimated, belongs to that gun alone.
    ...(model !== first ? { mass: read?.[model ?? ""]?.mass } : {}),
    // A musket is aimed over the stud of its bayonet.
    ...(kind === "musket" ? { sightHeight: MEASURE.plus(build.barrelRadius, lock.stud.height) } : {}),
  } as Readonly<Record<Dimension, IObjectPart.Measure>>;
  const { size, kg } = ownSizes(figures, params, [params.build, params.lock]);
  const object: IObjectPart = longGunPart(
    LONG_GUN_FORMS[kind],
    size,
    build,
    build.calibre ??
      (kind === "musket" ? MEASURE.plus(size.ball, build.windage) : LONG_GUN_CALIBRES[kind]),
    lock,
  );
  return declareObjectPart({
    ...object,
    kg,
    pieces: dressPieces(object.pieces, [...GUN_SIGHT_DRESS, ...LONG_GUN_DRESS]),
  });
}
