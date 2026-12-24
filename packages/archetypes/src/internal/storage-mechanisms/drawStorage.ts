import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { withReference } from "../authored-measures/withReference";
import { STORAGE_MODELS } from "./STORAGE_MODELS";
import { STORAGE_OPEN } from "./STORAGE_OPEN";
import { STORAGE_REFERENCE } from "./STORAGE_REFERENCE";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { storageFits } from "./storageFits";

type Dimension = AutoMovieArchetypeStorage.Dimension;
type Kind = AutoMovieArchetypeStorage.Kind;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

const SWING: IAutoMovieModelLimit<Dimension> = {
  ...angleLimit<Dimension>(0, 180, "A door opens until it lies along its wall."),
  open: "minimum",
};

/**
 * The dimensions and catalogue models of the storage family.
 *
 * @param count The kind's drawers or shelves, which share its height.
 */
export function drawStorage(
  kind: Kind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed: number | undefined,
  count: number = 1,
): IAutoMovieModelDraw<Dimension> {
  const drawn: boolean = kind === "chest" || kind === "filingCabinet";
  const option = (of: Kind): IAutoMovieModelOption<Dimension> => ({
    ...(of === kind
      ? {}
      : {
          limits: foreignLimits<Dimension>(
            STORAGE_UNITS,
            sizesOf(kind),
            sizesOf(of),
            `A ${of} has it.`,
          ),
        }),
    ...(of === "filingCabinet" || of === "bookcase"
      ? {}
      : {
          choices: {
            model: {
              value: params.model,
              options: {
                ...STORAGE_MODELS[of],
                specimen: { limits: limitsOf(STORAGE_OPEN[of].modelled, of) },
              },
            },
          },
        }),
  });
  return withReference<Dimension>(
    {
      family: "storage",
      units: STORAGE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      // A slide is as long as its travel where the case has room for it.
      laws: drawn
        ? openLaws<Dimension>(params, {
            slideLength: {
              operator: "min",
              left: quantity("travel"),
              right: difference<Dimension>(
                difference(quantity("depth"), quantity("leaf")),
                { operator: "+", left: quantity("panel"), right: quantity("rearGap") },
              ),
            },
          })
        : {},
      limits: {
        ...limitsOf(STORAGE_OPEN[kind].stated, kind),
        ...(kind === "locker" ? { swing: SWING } : {}),
        ...(drawn && params.slideLength !== undefined
          ? limitsOf(["slideLength"], kind)
          : {}),
      },
      constraints: storageFits(kind, count),
      choices: {
        kind: {
          value: kind,
          options: {
            wardrobe: option("wardrobe"),
            chest: option("chest"),
            filingCabinet: option("filingCabinet"),
            locker: option("locker"),
            bookcase: option("bookcase"),
          },
        },
      },
    },
    STORAGE_REFERENCE[kind],
  );
}

const limitsOf = (keys: readonly Dimension[], of: string): Limits =>
  Object.fromEntries(
    keys.map((key) => [
      key,
      key === "swing"
        ? SWING
        : authoredLimit(STORAGE_UNITS[key], `State the ${of}'s ${key}.`),
    ]),
  );

const sizesOf = (kind: Kind): Dimension[] => [
  ...(Object.keys(STORAGE_REFERENCE[kind]) as Dimension[]),
  ...STORAGE_OPEN[kind].stated,
  ...STORAGE_OPEN[kind].modelled,
  ...(kind === "chest" || kind === "filingCabinet"
    ? (["slideLength"] as const)
    : []),
];
