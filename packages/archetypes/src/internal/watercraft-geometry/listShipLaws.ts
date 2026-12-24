import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Law = IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type Laws = Partial<Record<Dimension, Law>>;

const own = (dimension: Dimension) => quantity<Dimension>(dimension);

/** Authored shares of the beam, or of the length for `helmAt`, by kind. */
const FORM: Readonly<
  Record<
    AutoMovieArchetypeScenicShip.Kind,
    Record<"sternWidth" | "quarterBeam" | "runWidth" | "keelWidth" | "helmAt", number>
  >
> = {
  oared: {
    sternWidth: 0.14,
    quarterBeam: 0.45,
    runWidth: 0.05,
    keelWidth: 0.07,
    helmAt: -0.322,
  },
  squareSail: {
    sternWidth: 0.58,
    quarterBeam: 0.6,
    runWidth: 0.2,
    keelWidth: 0.35,
    helmAt: -0.322,
  },
  wheelhouse: {
    sternWidth: 0.9,
    quarterBeam: 0.8,
    runWidth: 0.75,
    keelWidth: 0.15,
    helmAt: 0.16,
  },
};

/** The section area under water at a station, per metre of draft. */
const mean = (bottom: Dimension, water: Dimension): Law =>
  scaled<Dimension>(0.5, sum<Dimension>(own(bottom), own(water)));

/** What the underwater ends hold per metre of draft, but for the middle body. */
const ENDS: Law = {
  operator: "*",
  left: scaled<Dimension>(
    0.25,
    difference<Dimension>(own("length"), own("straight")),
  ),
  right: sum<Dimension>(
    sum<Dimension>(mean("stemWidth", "runWidth"), own("stemWidth")),
    scaled<Dimension>(2, mean("stemWidth", "quarterBeam")),
  ),
};

/** The volume under water per metre of draft that the mass asks for. */
const ASKED: Law = {
  operator: "/",
  left: own("mass"),
  right: { operator: "*", left: own("water"), right: own("draft") },
};

/**
 * The sizes that follow a ship's hull.
 *
 * The hull is ruled between five stations: the stern, both ends of `straight`,
 * the middle and the stem. Between two of them the volume per metre of draft is
 * the distance times the mean of their mean widths. The sum over the four
 * lengths times the draft and the water's density is what the hull carries.
 *
 * @param weighed Whether the author states the mass, which then gives the
 *   bottom's width, in place of the form that gives the mass.
 */
export function listShipLaws(
  kind: AutoMovieArchetypeScenicShip.Kind,
  weighed: boolean,
): Laws {
  const form = FORM[kind];
  const quarter = mean("stemWidth", "quarterBeam");
  const hull: Laws = {
    straight: scaled<Dimension>(2 / 3, own("length")),
    waterline: scaled<Dimension>(0.87, own("beam")),
    stemWidth: scaled<Dimension>(0.035, own("beam")),
    sternWidth: scaled<Dimension>(form.sternWidth, own("beam")),
    quarterBeam: scaled<Dimension>(form.quarterBeam, own("beam")),
    runWidth: scaled<Dimension>(form.runWidth, own("beam")),
    helmAt: scaled<Dimension>(form.helmAt, own("length")),
    rudderLength: scaled<Dimension>(0.035, own("length")),
    ...(weighed
      ? {
          keelWidth: difference<Dimension>(
            scaled<Dimension>(
              2,
              difference<Dimension>(
                {
                  operator: "/",
                  left: difference<Dimension>(ASKED, ENDS),
                  right: scaled<Dimension>(0.5, own("straight")),
                },
                quarter,
              ),
            ),
            own("waterline"),
          ),
        }
      : {
          keelWidth: scaled<Dimension>(form.keelWidth, own("beam")),
          mass: {
            operator: "*",
            left: { operator: "*", left: own("water"), right: own("draft") },
            right: sum<Dimension>(ENDS, {
              operator: "*",
              left: scaled<Dimension>(0.5, own("straight")),
              right: sum<Dimension>(quarter, mean("keelWidth", "waterline")),
            }),
          },
        }),
  };
  switch (kind) {
    case "oared":
      return {
        ...hull,
        benchFirst: scaled<Dimension>(0.11, own("length")),
        benchPitch: scaled<Dimension>(0.1, own("length")),
      };
    case "squareSail":
      return { ...hull, yardLength: scaled<Dimension>(0.95, own("beam")) };
    case "wheelhouse":
      return {
        ...hull,
        houseWidth: scaled<Dimension>(0.49, own("beam")),
        houseLength: scaled<Dimension>(0.23, own("length")),
      };
  }
}
