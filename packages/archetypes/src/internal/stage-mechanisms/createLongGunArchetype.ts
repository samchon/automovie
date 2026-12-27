import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { dressModel } from "../detail-forms/dressModel";
import type { IFirearmMechanism } from "../firearm-geometry/IFirearmMechanism";
import { LONG_GUN_BANDS } from "../firearm-geometry/LONG_GUN_BANDS";
import { LONG_GUN_BUILD } from "../firearm-geometry/LONG_GUN_BUILD";
import { LONG_GUN_CALIBRES } from "../firearm-geometry/LONG_GUN_CALIBRES";
import { LONG_GUN_COLORS } from "../firearm-geometry/LONG_GUN_COLORS";
import { LONG_GUN_DRESS } from "../firearm-geometry/LONG_GUN_DRESS";
import { LONG_GUN_FORMS } from "../firearm-geometry/LONG_GUN_FORMS";
import { LONG_GUN_MODELS } from "../firearm-geometry/LONG_GUN_MODELS";
import { declareBoltAction } from "../firearm-geometry/declareBoltAction";
import { declareLeverAction } from "../firearm-geometry/declareLeverAction";
import { declareLongGun } from "../firearm-geometry/declareLongGun";
import { declareMusketAction } from "../firearm-geometry/declareMusketAction";
import { declareSlidingAction } from "../firearm-geometry/declareSlidingAction";
import { drawGunSights } from "../firearm-geometry/drawGunSights";
import type { ILongGunLockSizes } from "./ILongGunLockSizes";
import { LONG_GUN_KINDS } from "./LONG_GUN_KINDS";
import { LONG_GUN_LOCK_SIZES } from "./LONG_GUN_LOCK_SIZES";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";

/**
 * Declare a long gun from the parts it has.
 *
 * It is one of the kind's read guns whole, unless the author gives the sizes of a
 * specimen, and asks for each size its parts have that no read gun states. The
 * supporting hand takes a gun with a ramrod at the rearmost pipe and any other
 * at its fore-end's place under the barrel.
 *
 * @reference [The Manual Exercise, as Ordered by His Majesty, in 1764](https://battlefields.org/learn/primary-sources/manual-exercise-ordered-his-majesty-1764):
 *   the left hand at the swell, the stock's bulge where the ramrod enters it, taken
 *   here as the rearmost pipe.
 */
export function createLongGunArchetype(
  params: AutoMovieArchetypeLongGun.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const { kind } = params;
  const { detail, ...fixed } = params;
  const form: AutoMovieArchetypeLongGun.IForm = {
    ...LONG_GUN_FORMS[kind],
    ...params.form,
  };
  const calibres: Readonly<Partial<Record<string, number>>> = LONG_GUN_CALIBRES;
  const build: AutoMovieArchetypeLongGun.IBuild = {
    ...LONG_GUN_BUILD,
    calibre: calibres[kind],
    ...params.build,
  };
  const colors = { ...LONG_GUN_COLORS, ...params.colors };
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "longGun",
    units: LONG_GUN_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          LONG_GUN_KINDS.map((each) => {
            const eachForm: AutoMovieArchetypeLongGun.IForm = {
              ...LONG_GUN_FORMS[each],
              ...(each === kind ? params.form : {}),
            };
            const eachBuild: AutoMovieArchetypeLongGun.IBuild = {
              ...LONG_GUN_BUILD,
              calibre: calibres[each],
              ...(each === kind ? params.build : {}),
            };
            return [each, optionOf(each, params, sizesOf(eachForm, eachBuild))];
          }),
        ),
      },
    },
  };

  const barrel: Quantity = { dimension: "barrel" };
  const length: Quantity = { dimension: "length" };
  const lock: ILongGunLockSizes = {
    flint: { ...LONG_GUN_LOCK_SIZES.flint, ...params.lock?.flint },
    rod: { ...LONG_GUN_LOCK_SIZES.rod, ...params.lock?.rod },
    stud: { ...LONG_GUN_LOCK_SIZES.stud, ...params.lock?.stud },
    bolt: { ...LONG_GUN_LOCK_SIZES.bolt, ...params.lock?.bolt },
    lever: { ...LONG_GUN_LOCK_SIZES.lever, ...params.lock?.lever },
    breech: { ...LONG_GUN_LOCK_SIZES.breech, ...params.lock?.breech },
  };
  const step: Quantity = {
    operator: "/",
    left: { operator: "-", left: barrel, right: lock.rod.pipe },
    right: lock.rod.pipes,
  };
  const hold: Quantity =
    form.action === "flintlock"
      ? {
          operator: "+",
          left: { operator: "-", left: length, right: barrel },
          right: step,
        }
      : {
          operator: "-",
          left: length,
          right: { operator: "*", left: barrel, right: build.foreEndAt },
        };
  return dressModel(declareLongGun(
    form,
    build,
    colors,
    lock,
    hold,
    mechanismOf(form.action, step, lock, build, colors),
    params.location,
    params.id ?? kind,
    draw,
  ), detail, LONG_GUN_DRESS, () =>
    // A musket is aimed over the stud of its bayonet.
    form.action === "flintlock" ? [] : drawGunSights(build));
}

/** The sizes that a gun of these parts has, and why each is above zero. */
function sizesOf(
  { action }: AutoMovieArchetypeLongGun.IForm,
  { calibre }: AutoMovieArchetypeLongGun.IBuild,
): Partial<Record<Dimension, string>> {
  return {
    length: "The gun has a length.",
    barrel: "The gun has a barrel.",
    lengthOfPull: "The butt stands behind the trigger.",
    sightHeight: "The sights stand above the barrel's line.",
    mass: "The gun has a mass.",
    ...(action === "sliding-stock" || action === "pump"
      ? { travel: "The stock or the fore-end slides." }
      : {}),
    ...(calibre === undefined
      ? { ball: "The bore is as wide as its ball asks." }
      : {}),
  };
}

/** One kind's read guns or a specimen of the author's, with the sizes neither states. */
function optionOf(
  kind: AutoMovieArchetypeLongGun.Kind,
  params: AutoMovieArchetypeLongGun.IParams,
  sizes: Partial<Record<Dimension, string>>,
): IAutoMovieModelOption<Dimension> {
  const all: typeof AutoMovieArchetypeLongGun.MODELS = LONG_GUN_MODELS;
  const models: Readonly<Record<string, Figures>> = all[kind] ?? {};
  const has = (key: string): boolean => key in sizes;
  const bands = Object.fromEntries(
    Object.entries(LONG_GUN_BANDS[kind]).filter(([key]) => has(key)),
  );
  const fixes = [
    ...new Set(Object.values(models).flatMap((figures) => Object.keys(figures))),
  ].filter(has) as Dimension[];
  /** The limits of the sizes that a record does not state. */
  const open = (
    keys: readonly string[],
    stated: object,
  ): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> =>
    authoredLimits<Dimension>(
      LONG_GUN_UNITS,
      Object.fromEntries(
        Object.entries(sizes).filter(
          ([key]) => keys.includes(key) && !(key in stated),
        ),
      ),
    );
  return {
    limits: open(
      Object.keys(sizes).filter((key) => !fixes.includes(key as Dimension)),
      bands,
    ),
    choices: {
      sizes: specimenChoice<Dimension>(
        params.sizes,
        bands,
        LONG_GUN_UNITS,
        undefined,
        fixes.length === 0
          ? undefined
          : {
              choices: {
                model: {
                  value: params.model,
                  options: Object.fromEntries(
                    Object.entries(models).map(([name, figures]) => [
                      name,
                      { figures, limits: open(fixes, figures) },
                    ]),
                  ),
                },
              },
              fixes,
            },
      ),
    },
  };
}

/** The moving parts by which the gun is loaded and let off. */
function mechanismOf(
  action: AutoMovieArchetypeLongGun.IForm["action"],
  step: Quantity,
  lock: ILongGunLockSizes,
  build: AutoMovieArchetypeLongGun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeLongGun.Colored, string>>,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  switch (action) {
    case "flintlock":
      return declareMusketAction(step, lock, build, colors);
    case "bolt":
      return declareBoltAction(lock.bolt, colors.steel);
    case "lever":
      return declareLeverAction(lock, build, colors);
    case "pump":
    case "sliding-stock":
      return declareSlidingAction(action, lock.breech, colors.fittings);
  }
}

type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Figures = Readonly<Partial<Record<Dimension, number>>>;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
