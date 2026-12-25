import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { SIEGE_ENGINE_UNITS } from "../stage-mechanisms/SIEGE_ENGINE_UNITS";
import { SIEGE_ENGINE_FITS } from "./SIEGE_ENGINE_FITS";
import { SIEGE_ENGINE_HOOK } from "./SIEGE_ENGINE_HOOK";
import { SIEGE_ENGINE_LAWS } from "./SIEGE_ENGINE_LAWS";
import { SIEGE_ENGINE_REFERENCE } from "./SIEGE_ENGINE_REFERENCE";
import { declareSiegeEngine } from "./declareSiegeEngine";

/** What pulls the short arm of each kind where its author says nothing. */
const PULLS = { trebuchet: "box", mangonel: "crew" } as const;

/** Declare a siege engine whose arm a hanging box or a crew pulls down. */
export function createSiegeEngineArchetype(
  params: AutoMovieArchetypeSiegeEngine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSiegeEngine.Affordance,
  Dimension
> {
  const { kind } = params;
  const pull: AutoMovieArchetypeSiegeEngine.Pull = params.pull ?? PULLS[kind];
  const boxed: boolean = pull === "box";
  const slung: boolean = params.sling === "hung";
  const laws = {
    ...(boxed ? { boxSide: SIEGE_ENGINE_LAWS.trebuchet.boxSide } : {}),
    ...SIEGE_ENGINE_LAWS[kind],
  };
  return declareSiegeEngine(
    {
      kind,
      boxed,
      slung,
      // An arm that a crew hauls may start level, with no travel below it.
      hasReverse: boxed || (params.cocked !== undefined && params.cocked > 0),
      location: params.location,
      id: params.id,
      colors: params.colors,
    },
    withReference<Dimension>(
      {
        family: "siegeEngine",
        units: SIEGE_ENGINE_UNITS,
        seed,
        fixed: params,
        laws: {
          ...laws,
          reach: sum(quantity<Dimension>("cocked"), 180),
          upright: difference(90, quantity<Dimension>("cocked")),
          tipDrop: projected("armLength", "upright"),
        },
        limits: {
          ...authoredLimits<Dimension>(SIEGE_ENGINE_UNITS, {
            release: "State the arm's travel at which the stone leaves.",
            armMass: "Weigh the throwing arm.",
            frameWidth: "Measure the frame across its posts.",
            winchRadius: "Measure the windlass's crank.",
            winchRatio: "Count the windlass's turns for one of the arm.",
            mass: "Weigh the whole engine.",
            ...(boxed
              ? {}
              : {
                  counterweight:
                    "State the weight that would pull as hard as the crew.",
                }),
          }),
          ...authoredLimits<Dimension>(
            SIEGE_ENGINE_UNITS,
            Object.fromEntries(
              Object.keys(laws).map((key) => [key, `The engine has a ${key}.`]),
            ),
          ),
          cocked: {
            minimum: 0,
            maximum: 90,
            open: boxed ? "both" : "maximum",
            required: true,
            unit: "degrees",
            source: "The long arm is drawn down from level, short of upright.",
          },
        },
        constraints: [
          ...SIEGE_ENGINE_FITS[pull],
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
          kind: { value: kind, options: { trebuchet: {}, mangonel: {} } },
          pull: {
            value: pull,
            options: {
              box: boxed
                ? {}
                : {
                    limits: authoredLimits<Dimension>(SIEGE_ENGINE_UNITS, {
                      boxSide: "A box hangs from the short arm.",
                    }),
                  },
              crew: {},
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
