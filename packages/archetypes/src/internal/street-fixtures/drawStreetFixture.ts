import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";

/** Draw one kind of street fixture with the read model it selects from. */
export function drawStreetFixture(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const length = authoredLimit<Dimension>("m", "The fixture has this length.");
  const mass = authoredLimit<Dimension>("kg", "The fixture has a mass.");
  const value: AutoMovieArchetypeStreetFixture.Model | undefined = params.model;
  const { trafficCone, bollard, signPost } = STREET_FIXTURE_MODELS;
  const sizes = (kind: AutoMovieArchetypeStreetFixture.Kind) =>
    statedOrPublished<Dimension>(
      STREET_FIXTURE_BANDS[kind],
      STREET_FIXTURE_UNITS,
      params,
    );
  const post = sizes("bollard");
  const hydrant = sizes("hydrant");
  const lamp = sizes("lampPost");
  const sign = sizes("signPost");
  const rows: Readonly<Record<AutoMovieArchetypeStreetFixture.Kind, readonly Row[]>> = {
    trafficCone: [
      {
        terms: { tip: 0.5, wall: -1 },
        minimum: 0.0005,
        reason: "The cone stays open inside up to its tip.",
      },
      ...coneRows(params),
    ],
    bollard: [],
    hydrant: [
      {
        terms: { pumperReach: 1, diameter: -0.5 },
        minimum: 0.001,
        reason: "The pumper nozzle reaches out of the barrel.",
      },
      {
        terms: { hoseReach: 1, diameter: -0.5 },
        minimum: 0.001,
        reason: "The hose nozzles reach out of the barrel.",
      },
    ],
    lampPost: [
      {
        terms: { height: 1, baseHeight: -1 },
        minimum: 0.001,
        reason: "The shaft rises out of its base.",
      },
    ],
    signPost: [],
  };
  return {
    family: "streetFixture",
    units: STREET_FIXTURE_UNITS,
    seed,
    fixed:
      params.kind === "trafficCone"
        ? { ...params, wall: params.wall ?? CONE_WALL }
        : params,
    constraints: rows[params.kind],
    choices: {
      kind: {
        value: params.kind,
        options: {
          trafficCone: {
            limits: {
              baseHeight: { ...length, maximum: "height", open: "both" },
              wall: length,
            },
            choices: {
              source: specimenChoice<Dimension>(
                params.source,
                {},
                STREET_FIXTURE_UNITS,
                {
                  foot: { ...length, maximum: "base" },
                  tip: { ...length, maximum: "foot", open: "both" },
                },
                {
                  fixes: ["height", "base", "foot", "tip", "mass"],
                  choices: { model: { value, options: trafficCone } },
                },
              ),
            },
          },
          bollard: {
            bands: post.bands,
            limits: post.limits,
            choices: {
              source: specimenChoice<Dimension>(
                params.source,
                {},
                STREET_FIXTURE_UNITS,
                undefined,
                {
                  fixes: ["diameter", "mass"],
                  choices: { model: { value, options: bollard } },
                },
              ),
            },
          },
          hydrant: {
            bands: hydrant.bands,
            limits: {
              ...hydrant.limits,
              mass,
              diameter: length,
              nutHeight: optional("m", "The operating nut has a height."),
              nutTurn: optional(
                "degrees",
                "The operating nut turns so far from shut to open.",
              ),
            },
          },
          lampPost: { bands: lamp.bands, limits: { ...lamp.limits, mass } },
          signPost: {
            bands: sign.bands,
            limits: { ...sign.limits, mass, blankThickness: length },
            choices: {
              source: specimenChoice<Dimension>(
                params.source,
                {},
                STREET_FIXTURE_UNITS,
                undefined,
                {
                  fixes: ["head"],
                  choices: { model: { value, options: signPost } },
                },
              ),
            },
          },
        },
      },
    },
  };
}
type Dimension = AutoMovieArchetypeStreetFixture.Dimension;

type Row = IAutoMovieModelConstraint<Dimension>;

/** The authored wall of a cone whose author states none, metres. */
const CONE_WALL: number = 0.004;

/** An optional measure of the author's, which nothing replaces when absent. */
const optional = (
  unit: "m" | "degrees",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  unit,
  minimum: 0,
  maximum: null,
  open: "minimum",
  source,
});

/** The lowest edge of the author's collars lies on the cone, over its plate. */
function coneRows(
  params: AutoMovieArchetypeStreetFixture.IParams,
): readonly Row[] {
  const last = params.collars?.at(-1);
  return last === undefined
    ? []
    : [
        {
          terms: { height: 1, baseHeight: -1 },
          minimum: last.below + last.height,
          reason: "The collars lie on the cone.",
        },
      ];
}
