import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { pickSizes } from "../authored-measures/pickSizes";
import { quantity } from "../authored-measures/quantity";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { FIRE_HYDRANT_OUTLETS } from "../street-fixtures/FIRE_HYDRANT_OUTLETS";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_BANDS } from "../street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";
import { roundSite } from "./roundSite";

type Dimension = AutoMovieArchetypeFireHydrant.Dimension;
type Measure = IStandingBodies.Measure;

const DEFAULT_OUTLETS: readonly AutoMovieArchetypeFireHydrant.Outlet[] = ["pumper", "hoseLeft", "hoseRight"];

const UNITS = {
  diameter: STREET_FIXTURE_UNITS.diameter,
  height: STREET_FIXTURE_UNITS.height,
  hoseBore: STREET_FIXTURE_UNITS.hoseBore,
  hoseReach: STREET_FIXTURE_UNITS.hoseReach,
  mass: STREET_FIXTURE_UNITS.mass,
  nozzleHeight: STREET_FIXTURE_UNITS.nozzleHeight,
  nut: STREET_FIXTURE_UNITS.nut,
  nutHeight: STREET_FIXTURE_UNITS.nutHeight,
  nutTurn: STREET_FIXTURE_UNITS.nutTurn,
  pumperBore: STREET_FIXTURE_UNITS.pumperBore,
  pumperReach: STREET_FIXTURE_UNITS.pumperReach,
} as const;

/** Declare a ground-standing fire hydrant with its turning operating nut and outlets as a reusable part. */
export function declareFireHydrantPart(
  params: AutoMovieArchetypeFireHydrant.IPartParams = {},
): IAutoMoviePartAssembly {
  const { outlets = DEFAULT_OUTLETS, colors: chosen, nutTurn, ...stated } = params;
  const colors = { ...STREET_COLORS.hydrant, ...chosen };
  const measures = outlets.map((outlet) => FIRE_HYDRANT_OUTLETS[outlet]);
  const own: readonly Dimension[] = [
    "height",
    "diameter",
    "nut",
    "nutHeight",
    "mass",
    ...(nutTurn === undefined ? [] : (["nutTurn"] as const)),
    ...(outlets.length === 0 ? [] : (["nozzleHeight"] as const)),
    ...new Set(measures.flatMap(({ bore, reach }) => [bore as Dimension, reach as Dimension])),
  ];
  const rows: ReadonlyMap<string, IAutoMovieModelConstraint<Dimension>> = new Map(
    measures.map(({ reach, reason }) => [
      reason,
      {
        terms: { [reach]: 1, diameter: -0.5 },
        minimum: 0,
        open: "minimum",
        reason,
      },
    ]),
  );
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    mass: authoredLimit("kg", "The hydrant has a mass."),
    diameter: authoredLimit("m", "The hydrant barrel has a diameter."),
    nutHeight: authoredLimit("m", "The operating nut has a height."),
    ...(nutTurn === undefined
      ? {}
      : { nutTurn: authoredLimit("degrees", "The operating nut turns from shut to open.") }),
  };
  return declareDrawnPart<Dimension>(
    {
      family: "fireHydrant",
      units: UNITS,
      bands: pickSizes(STREET_FIXTURE_BANDS.hydrant, own),
      limits,
      laws:
        params.nutHeight === undefined
          ? { nutHeight: { operator: "*", left: 1, right: quantity<Dimension>("nut") } }
          : undefined,
      constraints: [
        ...rows.values(),
        {
          terms: { height: 1, nutHeight: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The barrel rises beneath its operating nut.",
        },
      ],
    },
    sized<Dimension>(AutoMovieArchetypeFireHydrant.REFERENCE, { ...stated, ...(nutTurn === undefined ? {} : { nutTurn }) }),
    (size) => {
      const barrelHeight: Measure = MEASURE.less(size.height, size.nutHeight);
      const solids: Record<string, IStandingBodies.Solid> = {
        barrel: {
          shape: roundRod(barrelHeight, MEASURE.times(0.5, size.diameter)),
          material: "composite",
          color: colors.body,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.fireHydrant, "barrel"),
        },
      };
      const sites: Record<string, IStandingBodies.ISite> = {};
      for (const outlet of outlets) {
        const info = FIRE_HYDRANT_OUTLETS[outlet];
        const bore: Measure = size[info.bore as Dimension];
        const reach: Measure = size[info.reach as Dimension];
        const dir =
          info.axis === "z"
            ? "+z"
            : info.sign === 1
              ? "+x"
              : "-x";
        const along = info.axis === "x" ? "+z" : "+x";
        const tip: IStandingBodies.Point =
          info.axis === "z"
            ? [0, size.nozzleHeight, MEASURE.times(info.sign, reach)]
            : [MEASURE.times(info.sign, reach), size.nozzleHeight, 0];
        solids[info.part] = {
          shape: roundRod(reach, MEASURE.times(0.5, bore)),
          at: [0, size.nozzleHeight, 0],
          turn: facing(dir, along),
          material: "composite",
          color: colors.body,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.fireHydrant, info.part),
        };
        sites[info.site] = roundSite(MEASURE.times(0.5, bore), tip, facing(dir, along));
      }
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: { solids, sites },
          nut: {
            solids: {
              nut: {
                shape: roundRod(size.nutHeight, MEASURE.times(0.5, size.nut)),
                at: [0, barrelHeight, 0],
                material: "composite",
                color: colors.nut,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.fireHydrant, "nut"),
              },
            },
            sites: {
              nut: roundSite(MEASURE.times(0.5, size.nut), [0, size.height, 0], facing("+y")),
            },
          },
        },
        joints: {
          nut: {
            type: "hinge",
            parent: "body",
            child: "nut",
            at: [0, size.height, 0],
            range: nutTurn === undefined ? "endless" : [0, size.nutTurn],
          },
        },
        totalKg: size.mass,
      });
    },
  );
}
