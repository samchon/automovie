import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeShrub } from "../../nature/AutoMovieArchetypeShrub";
import { SHRUB_BANDS } from "./SHRUB_BANDS";
import { SHRUB_UNITS } from "./SHRUB_UNITS";
import { addStemHinge } from "./addStemHinge";

/** Build the rounded shrub on its main stems. */
export function createShrub(
  params: AutoMovieArchetypeShrub.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShrub.Affordance,
  AutoMovieArchetypeShrub.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeShrub.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeShrub.Dimension>(
      "shrub",
      SHRUB_UNITS,
      seed,
      params,
    );
  const d: Readonly<Record<AutoMovieArchetypeShrub.Dimension, number>> =
    draw.dimensions(SHRUB_BANDS);
  const { height, width } = d;

  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeShrub.Affordance,
    AutoMovieArchetypeShrub.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "shrub",
    draw,
  });

  // The crown is one ellipsoid from its base to the drawn height, as wide as
  // the drawn width, cut into one convex sector per main stem; each stem
  // rises from the ground near the middle to its sector's heart.
  const base: number = CROWN_BASE * height;
  const middle: number = (base + height) / 2;
  const across: number = width / 2;
  const up: number = (height - base) / 2;
  const sector: number = (2 * Math.PI) / STEMS;
  for (let k: number = 0; k < STEMS; k++) {
    const from: number = k * sector;
    const points: IAutoMovieVector3[] = [
      AutoMovieEngineVector3.create(0, middle - up, 0),
      AutoMovieEngineVector3.create(0, middle + up, 0),
    ];
    for (let i: number = 1; i < LATITUDES; i++) {
      const polar: number = (Math.PI * i) / LATITUDES;
      points.push(AutoMovieEngineVector3.create(0, middle - up * Math.cos(polar), 0));
      for (let j: number = 0; j <= LONGITUDES; j++) {
        const turn: number = from + (sector * j) / LONGITUDES;
        points.push(
          AutoMovieEngineVector3.create(
            across * Math.sin(polar) * Math.sin(turn),
            middle - up * Math.cos(polar),
            across * Math.sin(polar) * Math.cos(turn),
          ),
        );
      }
    }
    builder.convex(`crown-${k}`, points, undefined, { color: FOLIAGE });

    const bearing: number = from + sector / 2;
    const foot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      STEM_SPREAD * across * Math.sin(bearing),
      0,
      STEM_SPREAD * across * Math.cos(bearing),
    );
    const heart: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      HEART * across * Math.sin(bearing),
      middle,
      HEART * across * Math.cos(bearing),
    );
    builder.rod(`stem-${k}`, STEM_RADIUS * width, foot, heart, { color: BARK });
    addStemHinge(builder, `stem${k}`, foot, heart, [`stem-${k}`, `crown-${k}`]);
  }

  return builder.build(d.mass);
}

/** The main stems, each carrying one sector of the crown. */
const STEMS: number = 3;

/** The crown's ellipsoid, sampled in latitudes from pole to pole. */
const LATITUDES: number = 6;

/** Each sector's longitudes, edge to edge. */
const LONGITUDES: number = 6;

/**
 * Shares, provisional, read off a boxwood's dense, rounded outline: the
 * crown's base as a share of the height, a stem's foot and its sector's heart
 * as shares of the half-width out from the middle, and a stem's radius as a
 * share of the width.
 */
const CROWN_BASE: number = 0.08;

/** See `CROWN_BASE`. */
const STEM_SPREAD: number = 0.06;

/** See `CROWN_BASE`. */
const HEART: number = 0.4;

/** See `CROWN_BASE`. */
const STEM_RADIUS: number = 0.01;

/** Colours: boxwood's dark green foliage and grey-brown bark. */
const FOLIAGE: string = "#2f5a2a";

/** See `FOLIAGE`. */
const BARK: string = "#6b5a3e";
