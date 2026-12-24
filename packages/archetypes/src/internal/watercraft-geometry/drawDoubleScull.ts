import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { DOUBLE_SCULL_BANDS } from "./DOUBLE_SCULL_BANDS";
import { DOUBLE_SCULL_REFERENCE } from "./DOUBLE_SCULL_REFERENCE";
import { DOUBLE_SCULL_UNITS } from "./DOUBLE_SCULL_UNITS";

type Dimension = AutoMovieArchetypeDoubleScull.Dimension;

/**
 * The double scull's sizes: the read shell's and scull's or their author's, and
 * the authored rest.
 *
 * The whole weighs its hull and four sculls. An author who states the whole
 * leaves the hull as what the sculls do not weigh.
 */
export function drawDoubleScull(
  params: AutoMovieArchetypeDoubleScull.IParams,
  { cockpit, section }: AutoMovieArchetypeDoubleScull.IBuild,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const { bands, limits } = statedOrPublished<Dimension>(
    DOUBLE_SCULL_BANDS,
    DOUBLE_SCULL_UNITS,
    params,
  );
  const sculls = scaled<Dimension>(4, quantity<Dimension>("oarMass"));
  const whole: boolean = params.mass !== undefined;
  return withReference<Dimension>(
    {
      family: "doubleScull",
      units: DOUBLE_SCULL_UNITS,
      seed,
      fixed: params,
      bands,
      limits: {
        ...limits,
        ...(whole
          ? { mass: authoredLimit<Dimension>("kg", "The rigged shell has a mass.") }
          : {}),
      },
      laws: whole
        ? { hullMass: difference<Dimension>(quantity<Dimension>("mass"), sculls) }
        : { mass: sum<Dimension>(quantity<Dimension>("hullMass"), sculls) },
      constraints: [
        {
          terms: { hullMass: 1 },
          minimum: 0,
          reason: "The shell weighs something beside its sculls.",
        },
        {
          terms: { length: cockpit, bowAhead: -1, slideTravel: -1, seatDepth: -0.5 },
          minimum: 0,
          reason: "The bow seat slides inside the cockpit.",
        },
        {
          terms: { length: cockpit, strokeAstern: -1, heelAstern: -1, plateDepth: -1 },
          minimum: 0,
          reason: "The stroke's footplates stand inside the cockpit.",
        },
        {
          terms: {
            bowAhead: 1, strokeAstern: 1, heelAstern: -1, plateDepth: -1, slideTravel: -1, seatDepth: -0.5,
          },
          minimum: 0,
          reason: "The stroke's seat stops short of the bow's footplates.",
        },
        {
          terms: { heelAstern: 1, seatDepth: -0.5 },
          minimum: 0,
          reason: "The heels stand ahead of the seat at the catch.",
        },
        {
          terms: { plateSpacing: 1, plateWidth: -1 },
          minimum: 0,
          reason: "The two footplates stand side by side.",
        },
        {
          terms: { span: 0.5, beam: -section.rim / 2 },
          minimum: 0,
          reason: "The locks stand outboard of the hull.",
        },
        {
          terms: { seatHeight: 1, workHeight: 1, rim: -1, loom: -0.5 },
          minimum: 0,
          reason: "The sculls pass over the gunwales.",
        },
        {
          terms: { handleStep: 1, workStep: -1 },
          minimum: 0,
          reason: "The left handle rests over the right by its lock's step or more.",
        },
        {
          // A handle crosses the other's shaft too.
          terms: { handleStep: 1, gripDiameter: -0.5, loom: -0.5 },
          minimum: 0,
          reason: "The crossing handles pass clear of each other.",
        },
        {
          terms: { oarLength: 1, oarInboard: -1, bladeLength: -1 },
          minimum: 0,
          reason: "The blade stands outboard of the lock.",
        },
        {
          terms: { oarInboard: 1, gripLength: -1 },
          minimum: 0,
          reason: "The handle ends inboard of the lock.",
        },
      ],
    },
    { ...DOUBLE_SCULL_REFERENCE, hullMass: whole ? undefined : DOUBLE_SCULL_REFERENCE.hullMass },
  );
}
