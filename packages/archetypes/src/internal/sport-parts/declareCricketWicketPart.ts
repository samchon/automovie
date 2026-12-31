import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { CRICKET_WICKET_REFERENCE } from "../sport-implements/CRICKET_WICKET_REFERENCE";
import { CRICKET_WICKET_SIZES } from "../sport-implements/CRICKET_WICKET_SIZES";
import { CRICKET_WICKET_UNITS } from "../sport-implements/CRICKET_WICKET_UNITS";
import { WICKET_GROOVE } from "../sport-implements/WICKET_GROOVE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A cricket wicket across `X` about the origin: three domed grooved stumps and two optional
 * turned bails resting across the grooves.
 */
export function declareCricketWicketPart(
  input: AutoMovieArchetypeCricketWicket.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = CRICKET_WICKET_SIZES.height,
    width = CRICKET_WICKET_SIZES.width,
    diameter = CRICKET_WICKET_REFERENCE.diameter,
    buried = 0,
    groove = CRICKET_WICKET_REFERENCE.groove,
    grooveWidth = MEASURE.times(0.34, diameter),
    crown = MEASURE.times(0.8, diameter),
    barrelLength = CRICKET_WICKET_SIZES.barrelLength,
    barrelDiameter = CRICKET_WICKET_REFERENCE.barrelDiameter,
    longSpigot = CRICKET_WICKET_SIZES.longSpigot,
    shortSpigot = CRICKET_WICKET_SIZES.shortSpigot,
    spigotDiameter = CRICKET_WICKET_REFERENCE.spigotDiameter,
    massKg = 1.5,
    bails = true,
  } = input;
  return declareDrawnPart<AutoMovieArchetypeCricketWicket.Dimension>({
    family: "cricketWicket",
    units: CRICKET_WICKET_UNITS,
    laws: WICKET_GROOVE,
  }, {
    height, width, diameter, buried, groove, grooveWidth, crown, mass: massKg,
    ...(bails ? { barrelLength, barrelDiameter, longSpigot, shortSpigot, spigotDiameter } : {}),
  }, (size) => buildWicket(size, bails, input.colors));
}

function buildWicket(
  {
    height, width, diameter, buried, groove, grooveFoot, grooveTop, crown,
    barrelLength, barrelDiameter, longSpigot, shortSpigot, spigotDiameter, mass,
  }: Readonly<Record<AutoMovieArchetypeCricketWicket.Dimension, Measure>>,
  bails: boolean,
  paint: AutoMovieArchetypeCricketWicket.IPartParams["colors"],
): IAutoMoviePartAssembly {
  const colors = { ...SPORT_COLORS.cricketWicket, ...paint };
  const dress = (piece: string) => dressOf(SPORT_DRESSES.cricketWicket, piece);

  const radius: Measure = MEASURE.times(0.5, diameter);
  const grooveY: Measure = MEASURE.less(height, groove);
  const stumpFootY: Measure = MEASURE.times(-1, buried);
  const stumpHeight: Measure = MEASURE.less(grooveY, stumpFootY);
  const stumpMidY: Measure = MEASURE.plus(stumpFootY, MEASURE.times(0.5, stumpHeight));
  const outerX: Measure = MEASURE.times(0.5, MEASURE.less(width, diameter));
  const crownRadius: Measure = MEASURE.times(0.5, crown);

  const solids: Record<string, IStandingBodies.Solid> = {};
  const sites: Record<string, IStandingBodies.ISite> = {};

  const stumps = [
    { name: "leftStump", x: MEASURE.times(-1, outerX) },
    { name: "middleStump", x: 0 as Measure },
    { name: "rightStump", x: outerX },
  ] as const;

  for (const { name, x } of stumps) {
    solids[name] = {
      material: "wood",
      color: colors.wood,
      weight: { type: "allocated" },
      shape: roundRod(stumpHeight, radius),
      at: [x, stumpFootY, 0],
      drawing: dress(name),
    };
    for (const [side, from] of [["Front", 0], ["Back", 180]] as const) {
      solids[`${name}${side}`] = {
        material: "wood",
        color: colors.wood,
        weight: { type: "allocated" },
        shape: {
          type: "loft",
          outer: [
            {
              y: 0,
              radius,
              arc: { from: MEASURE.plus(from, grooveFoot), to: MEASURE.less(MEASURE.plus(from, 180), grooveFoot) },
            },
            {
              y: groove,
              radius: crownRadius,
              arc: { from: MEASURE.plus(from, grooveTop), to: MEASURE.less(MEASURE.plus(from, 180), grooveTop) },
            },
          ],
        },
        at: [x, grooveY, 0],
      };
    }
    sites[name] = {
      at: [x, stumpMidY, 0],
      surface: { type: "point" },
    };
  }

  if (bails) {
    const spigotR: Measure = MEASURE.times(0.5, spigotDiameter);
    const barrelR: Measure = MEASURE.times(0.5, barrelDiameter);
    const halfBarrel: Measure = MEASURE.times(0.5, barrelLength);
    const bailY: Measure = MEASURE.plus(grooveY, spigotR);
    const halfSpan: Measure = MEASURE.times(0.5, outerX);

    for (const [name, sign] of [["leftBail", -1], ["rightBail", 1]] as const) {
      const cx: Measure = MEASURE.times(sign, halfSpan);
      solids[name] = {
        material: "wood",
        color: colors.wood,
        weight: { type: "allocated" },
        ...strutBetween(
          [MEASURE.less(cx, halfBarrel), bailY, 0],
          [MEASURE.plus(cx, halfBarrel), bailY, 0],
          barrelR,
        ),
        drawing: dress(name),
      };
      solids[`${name}Spigot`] = {
        material: "wood",
        color: colors.wood,
        weight: { type: "allocated" },
        ...strutBetween(
          [MEASURE.plus(cx, MEASURE.times(-sign, MEASURE.plus(halfBarrel, shortSpigot))), bailY, 0],
          [MEASURE.plus(cx, MEASURE.times(sign, MEASURE.plus(halfBarrel, longSpigot))), bailY, 0],
          spigotR,
        ),
      };
      sites[name] = {
        at: [cx, bailY, 0],
        surface: { type: "point" },
      };
    }
  }

  return declareStandingBodies({
    base: "wicket",
    bodies: {
      wicket: { solids, sites },
    },
    totalKg: mass,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftStump", "rightStump"],
          ...(bails ? ([["leftBail", "rightBail"]] as const) : []),
        ]),
      ],
    },
  });
}
