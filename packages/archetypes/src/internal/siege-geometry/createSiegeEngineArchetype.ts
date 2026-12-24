import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { SIEGE_ENGINE_UNITS } from "../stage-mechanisms/SIEGE_ENGINE_UNITS";
import { SIEGE_ENGINE_FITS } from "./SIEGE_ENGINE_FITS";
import { SIEGE_ENGINE_HOOK } from "./SIEGE_ENGINE_HOOK";
import { SIEGE_ENGINE_LAWS } from "./SIEGE_ENGINE_LAWS";
import { SIEGE_ENGINE_REFERENCE } from "./SIEGE_ENGINE_REFERENCE";
import { declareSiegeEngine } from "./declareSiegeEngine";

/** Declare a trebuchet or a mangonel. */
export function createSiegeEngineArchetype(
  params: AutoMovieArchetypeSiegeEngine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSiegeEngine.Affordance,
  Dimension
> {
  const { kind } = params;
  const hung: boolean = kind === "trebuchet";
  const slung: boolean = params.sling === "hung";
  const laws = SIEGE_ENGINE_LAWS[kind];
  return declareSiegeEngine(
    {
      kind,
      slung,
      // A traction engine's arm may start level, with no travel below it.
      hasReverse: hung || (params.cocked !== undefined && params.cocked > 0),
      location: params.location,
      id: params.id,
    },
    withReference<Dimension>(
      {
        family: "siegeEngine",
        units: SIEGE_ENGINE_UNITS,
        seed,
        fixed: params,
        laws: {
          ...openLaws<Dimension>(params, laws),
          reach: sum(quantity<Dimension>("cocked"), 180),
          upright: difference(90, quantity<Dimension>("cocked")),
          tipDrop: {
            type: "projection",
            length: "armLength",
            angle: "upright",
          },
        },
        limits: {
          ...authoredLimits<Dimension>(SIEGE_ENGINE_UNITS, {
            release: "State the arm's travel at which the stone leaves.",
            armMass: "Weigh the throwing arm.",
            frameWidth: "Measure the frame across its posts.",
            winchRadius: "Measure the windlass's crank.",
            winchRatio: "Count the windlass's turns for one of the arm.",
            mass: "Weigh the whole engine.",
            ...(hung
              ? {}
              : {
                  counterweight:
                    "State the weight that would pull as hard as the crew.",
                }),
          }),
          ...statedLimits<Dimension>(
            params,
            SIEGE_ENGINE_UNITS,
            Object.fromEntries(
              Object.keys(laws).map((key) => [key, `The engine has a ${key}.`]),
            ),
          ),
          cocked: {
            minimum: 0,
            maximum: 90,
            open: hung ? "both" : "maximum",
            required: true,
            unit: "degrees",
            source: "The long arm is drawn down from level, short of upright.",
          },
        },
        constraints: [
          ...SIEGE_ENGINE_FITS[kind],
          ...(slung
            ? [
                {
                  terms: { slingLength: 1, hookLength: -1, pouchWidth: -0.5 },
                  minimum: 0,
                  reason: "The pouch hangs clear of the hook.",
                },
              ]
            : []),
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              trebuchet: hung
                ? {}
                : {
                    limits: authoredLimits<Dimension>(SIEGE_ENGINE_UNITS, {
                      boxSide: "A trebuchet hangs a box from its short arm.",
                    }),
                  },
              mangonel: {},
            },
          },
          sling: {
            value: params.sling ?? "folded",
            options: {
              folded: {},
              hung: {
                limits: {
                  ...authoredLimits<Dimension>(SIEGE_ENGINE_UNITS, {
                    slingLength: "Measure the sling from the tip to the pouch.",
                    hookLength: "The sling hangs on a hook.",
                  }),
                  hookAngle: {
                    minimum: 0,
                    maximum: 90,
                    required: true,
                    unit: "degrees",
                    source: "The hook runs on from the arm or bends forward.",
                  },
                },
              },
            },
          },
        },
      },
      {
        ...SIEGE_ENGINE_REFERENCE[kind],
        ...(slung ? SIEGE_ENGINE_HOOK : {}),
      },
    ),
  );
}

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
