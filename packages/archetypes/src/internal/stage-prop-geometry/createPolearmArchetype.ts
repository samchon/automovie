import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { POLEARM_BANDS } from "./POLEARM_BANDS";
import { POLEARM_GRIP } from "./POLEARM_GRIP";
import { POLEARM_LANCE_LENGTH } from "./POLEARM_LANCE_LENGTH";
import { POLEARM_LAWS } from "./POLEARM_LAWS";
import { POLEARM_MODELS } from "./POLEARM_MODELS";
import { POLEARM_REFERENCE } from "./POLEARM_REFERENCE";
import { POLEARM_UNITS } from "./POLEARM_UNITS";
import { declarePolearm } from "./declarePolearm";

type Dimension = AutoMovieArchetypePolearm.Dimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** Where one hand holds a lance unless its author says so. */
const GRIP_LAW = {
  gripHeight: scaled(0.5, quantity<Dimension>("length")),
} as const;

const HEAD_MASS: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: "mass",
  open: "both",
  required: true,
  unit: "kg",
  source: "The head is lighter than the whole.",
};

/** What the parts of a head need of one another. */
const HEADED: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { bladeWidest: 1, socketLength: -1 },
    minimum: 0,
    reason: "The blade is widest above its socket.",
  },
  {
    terms: { headLength: 1, bladeWidest: -1 },
    minimum: 0,
    reason: "The blade is widest below its point.",
  },
  {
    terms: { headWidth: 1, neckWidth: -1 },
    minimum: 0,
    reason: "The blade widens from its socket.",
  },
  {
    terms: { headWidth: 1, pointWidth: -1 },
    minimum: 0,
    reason: "The blade narrows to its point.",
  },
  {
    terms: { neckWidth: 1, headThickness: -1 },
    minimum: 0,
    reason: "The socket is as wide as the blade's root is thick.",
  },
];

/** Declare a staff, a spear or a lance, catalogued or its author's own. */
export function createPolearmArchetype(
  params: AutoMovieArchetypePolearm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePolearm.Affordance, Dimension> {
  const { kind } = params;
  const heads = POLEARM_MODELS.spear!;
  const staff: boolean = kind === "staff";
  const lance: boolean = kind === "lance";
  const laws = {
    ...(staff ? {} : POLEARM_LAWS),
    ...(lance ? GRIP_LAW : {}),
  };
  const named = (keys: readonly string[], reason: string): Limits =>
    authoredLimits<Dimension>(
      POLEARM_UNITS,
      Object.fromEntries(keys.map((key) => [key, reason])),
    );
  /** What only a head or only a lance has, named where the kind has none. */
  const headless: Limits = staff
    ? named(
        [...Object.keys(POLEARM_LAWS), ...Object.keys(POLEARM_REFERENCE)],
        "A head has it.",
      )
    : {};
  const ungripped: Limits = lance
    ? {}
    : named(["gripHeight", "gripLength"], "A lance's hand has its place.");
  return declarePolearm(
    withReference<Dimension>(
      {
        family: "polearm",
        units: POLEARM_UNITS,
        seed,
        fixed: params,
        laws: openLaws<Dimension>(params, laws),
        limits: {
          ...statedLimits<Dimension>(
            params,
            POLEARM_UNITS,
            Object.fromEntries(
              Object.keys(laws).map((key) => [key, `The polearm has a ${key}.`]),
            ),
          ),
          ...(staff
            ? {}
            : {
                socketShare: {
                  required: true,
                  minimum: 0,
                  maximum: 1,
                  open: "both",
                  unit: "",
                  source: "Socket and blade share the head's mass.",
                },
              }),
        },
        constraints: [
          ...(staff ? [] : HEADED),
          ...(lance
            ? [
                {
                  terms: { gripHeight: 1, gripLength: -0.5 },
                  minimum: 0,
                  reason: "The whole hand is on the shaft.",
                },
                {
                  terms: { length: 1, gripHeight: -1, gripLength: -0.5 },
                  minimum: 0,
                  reason: "The whole hand is on the shaft.",
                },
              ]
            : []),
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              staff: {
                limits: {
                  length: authoredLimit("m", "Author-supplied staff length"),
                  diameter: authoredLimit("m", "Author-supplied staff diameter"),
                  mass: authoredLimit("kg", "Author-supplied staff mass"),
                },
              },
              spear: {
                limits: {
                  ...headless,
                  length: authoredLimit("m", "Author-supplied spear shaft length"),
                  diameter: authoredLimit(
                    "m",
                    "Author-supplied spear shaft diameter",
                  ),
                },
                choices: {
                  model: {
                    value: kind === "spear" ? params.model : undefined,
                    // A spear drawn from the seed has a catalogued head.
                    options:
                      kind === "spear" && params.model === "specimen"
                        ? {
                            specimen: {
                              limits: {
                                headLength: authoredLimit(
                                  "m",
                                  "The author's head has a length.",
                                ),
                                headWidth: authoredLimit(
                                  "m",
                                  "The author's head has a width.",
                                ),
                                headMass: HEAD_MASS,
                                mass: authoredLimit(
                                  "kg",
                                  "The author's spear has a mass.",
                                ),
                              },
                            },
                          }
                        : {
                            met1989: {
                              figures: heads.met1989,
                              bands: POLEARM_BANDS.spear,
                            },
                            walesIron: {
                              figures: heads.walesIron,
                              bands: POLEARM_BANDS.spear,
                            },
                          },
                  },
                },
              },
              lance: {
                limits: {
                  ...ungripped,
                  headWidth: authoredLimit(
                    "m",
                    "Author-supplied lance head width",
                  ),
                  headMass: HEAD_MASS,
                  diameter: authoredLimit(
                    "m",
                    "Author-supplied lance shaft diameter",
                  ),
                },
                choices: {
                  model: {
                    value:
                      (lance ? params.model : undefined) ?? "pattern1894",
                    options: {
                      pattern1894: {
                        bands: POLEARM_BANDS.lance,
                        limits: {
                          headLength: {
                            minimum: 0,
                            maximum: POLEARM_LANCE_LENGTH,
                            open: "both",
                            required: true,
                            unit: "m",
                            source: "Author-supplied lance head length",
                          },
                        },
                        laws: {
                          length: {
                            operator: "-",
                            left: POLEARM_LANCE_LENGTH,
                            right: { dimension: "headLength" },
                          },
                        },
                      },
                      specimen: {
                        limits: {
                          length: authoredLimit(
                            "m",
                            "The author's lance has a shaft.",
                          ),
                          headLength: authoredLimit(
                            "m",
                            "The author's lance has a head.",
                          ),
                          mass: authoredLimit(
                            "kg",
                            "The author's lance has a mass.",
                          ),
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      {
        ...(staff ? {} : POLEARM_REFERENCE),
        ...(lance ? POLEARM_GRIP : {}),
      },
    ),
    params,
  );
}
