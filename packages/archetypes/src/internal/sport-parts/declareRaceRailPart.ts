import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { repeatedRow } from "../part-templates/repeatedRow";
import { roundRod } from "../part-templates/roundRod";
import { standingRow } from "../part-templates/standingRow";
import { RACE_RAIL_LIMITS } from "../track-apparatus/RACE_RAIL_LIMITS";
import { RACE_RAIL_UNITS } from "../track-apparatus/RACE_RAIL_UNITS";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

type Dimension = AutoMovieArchetypeRaceRail.Dimension;

/**
 * A rail on posts round an oval of two straights and two half circles.
 *
 * Its home straight runs toward `+Z` at `-X`. Each of the four stretches has posts at its
 * ends and evenly between them, and a turn bends at its posts.
 */
export function declareRaceRailPart(
  input: AutoMovieArchetypeRaceRail.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors, massKg, ...stated } = input;
  const reference = AutoMovieArchetypeRaceRail.REFERENCE;
  return declareDrawnPart<Dimension>({
    family: "raceRail",
    units: RACE_RAIL_UNITS,
    limits: RACE_RAIL_LIMITS,
    constraints: [{
      terms: { lap: 1, radius: { operator: "*", left: -2, right: Math.PI } },
      minimum: 0,
      reason: "The two turns fit in the lap.",
    }],
  }, {
    ...reference, ...stated, mass: massKg ?? reference.mass,
  }, (size) => layOval(size, colors?.rail ?? TRACK_COLORS.raceRail.rail));
}

/** Two equal halves of the oval, each a straight and the turn that follows it. */
function layOval(
  size: Readonly<Record<Dimension, Measure>>,
  color: string,
): IAutoMoviePartAssembly {
  const { lap, radius, height, post, spacing, mass } = size;
  const matter = { material: "aluminium", color, weight: { type: "allocated" } } as const;
  const drawing = dressOf(TRACK_DRESSES.raceRail, "post");
  const halfLap: Measure = MEASURE.times(0.5, lap);
  const turn: Measure = MEASURE.times(Math.PI, radius);
  const straight: Measure = MEASURE.less(halfLap, turn);

  // A post and the rail from its head to the next post's.
  const length: Measure = { dimension: STRETCH };
  const start: Measure = MEASURE.times(-0.5, length);
  const stretch = declareStandingBodies({
    base: "stretch",
    bodies: {
      stretch: {
        solids: {
          post: { ...matter, shape: roundRod(height, post), at: [0, 0, start], drawing },
          rail: {
            ...matter,
            shape: roundRod(length, post),
            at: [0, height, start],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
        },
      },
    },
    totalKg: mass,
  });

  // The fewest posts that stand no farther apart than the spacing.
  const posts: Measure = MEASURE.times(-1, {
    function: "floor",
    of: MEASURE.over(MEASURE.times(-1, turn), spacing),
  });
  const bend = declareStandingBodies({
    base: "bend",
    bodies: {
      bend: {
        solids: {
          rail: {
            ...matter,
            shape: { type: "torus", radius, tube: post, segments: posts, arc: { from: 0, to: 180 } },
            at: [radius, height, 0],
          },
        },
      },
    },
    mounts: {
      posts: {
        body: "bend",
        part: standingRow("bend", "post", {
          shape: { type: "path", pieces: [{ radius, turn: 180 }] },
          count: posts,
          spacing: { operator: "/", left: turn, right: posts },
        }, { ...matter, shape: roundRod(height, post) }, drawing),
      },
    },
    totalKg: MEASURE.times(posts, mass),
  });

  const half = declareStandingBodies({
    base: "half",
    bodies: { half: {} },
    mounts: {
      straight: {
        body: "half",
        at: [MEASURE.times(-1, radius), 0, MEASURE.times(-0.5, straight)],
        // What the turn takes of half a lap is left out, which may leave no straight at all.
        part: repeatedRow("half/stretch", stretch, {
          shape: { type: "line", along: "z", align: "min", length: halfLap },
          least: 0,
          spacing: { most: spacing },
          fill: { length: STRETCH, exclude: [[straight, halfLap]] },
        }, []),
      },
      bend: {
        body: "half",
        at: [MEASURE.times(-1, radius), 0, MEASURE.times(0.5, straight)],
        part: bend,
      },
    },
  });
  return declareStandingBodies({
    base: "rail",
    bodies: {
      rail: {
        sites: {
          start: {
            at: [MEASURE.times(-1, radius), 0, MEASURE.times(-0.5, straight)],
            surface: { type: "point" },
          },
        },
      },
    },
    mounts: {
      halves: {
        body: "rail",
        part: repeatedRow("rail/half", half, { shape: { type: "circle" }, count: 2 }, []),
      },
    },
  });
}

/** Name of the length that a post's own stretch of the straight has. */
const STRETCH = "stretch";
