import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Stance tasks with no prop: shifting the weight sideways moves the hips by the
 * distance asked with both feet planted and returns them when asked, and a head
 * tilts to its shoulder by the degrees asked, stays and returns in the seconds asked.
 */
export function everydayFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(
      [
        ["left", 0.1],
        ["right", -0.1],
      ] as const
    ).flatMap(([side, by]): IMotionFeatureCase[] =>
      [false, true].map(
        (returns): IMotionFeatureCase => ({
          name: `everyday-shift-weight-${side}${returns ? "-and-return" : ""}`,
          location: here(),
          performers: [PERFORMER],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            id: "shift",
            location: here(),
            ...AutoMovieMotionHumanEveryday.shiftStandingWeight(returns
              ? { by, duration: 0.8, hold: 0.5, returnDuration: 0.8 }
              : { by, duration: 0.8, hold: 0.5 }),
          }),
          promises: [
            {
              type: "order",
              instants: returns
                ? [at("shifted"), at("release"), at("returned")]
                : [{ type: "film", bound: "start" }, at("shifted")],
            },
            {
              // The hips move across the floor by the distance asked.
              type: "travel",
              point: { type: "joint", bone: "hips" },
              from: { type: "film", bound: "start" },
              to: at("shifted"),
              measure: "floor",
              minimum: Math.abs(by) - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
              maximum: Math.abs(by) + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            },
            {
              // The weight goes with them, not the hips alone.
              type: "travel",
              point: { type: "mass" },
              from: { type: "film", bound: "start" },
              to: at("shifted"),
              along: { x: Math.sign(by), y: 0, z: 0 },
              minimum: 0.6 * Math.abs(by),
            },
            ...(["leftFoot", "rightFoot"] as const).map(
              (part): IMotionFeaturePromise => ({
                type: "contact",
                part,
                kind: "plant",
                open: true,
                during: { type: "at", instants: [at("shifted")] },
              }),
            ),
            { type: "end", base: "standing" },
          ],
        }),
      ),
    ),
    ...(
      [
        // One duration goes in thirds.
        ["left", { degrees: -15, duration: 1.2 }, { rise: 0.4, hold: 0.4, fall: 0.4 }],
        ["right", { degrees: 15, duration: 1.2 }, { rise: 0.4, hold: 0.4, fall: 0.4 }],
        ["long-look", { degrees: 15, pace: LONG_LOOK }, LONG_LOOK],
      ] as const
    ).map(
      ([name, props, parts]): IMotionFeatureCase => ({
        name: `everyday-head-tilt-${name}`,
        location: here(),
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "tilt",
          location: here(),
          ...AutoMovieMotionHumanEveryday.headTilt(props),
        }),
        promises: [
          {
            type: "order",
            instants: [
              at("ready", "tilt"),
              at("strokeStart", "tilt"),
              at("stroke", "tilt"),
              at("relax", "tilt"),
            ],
          },
          lasts("strokeStart", "stroke", parts.rise),
          lasts("stroke", "relax", parts.hold),
          lasts("relax", "end", parts.fall),
          leansOver(props.degrees, 0.75, 1, "stroke", "relax"),
          leansOver(props.degrees, -0.1, 0.1, "end"),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** Authored seconds of a tilt that stays longer than it takes to go there. */
const LONG_LOOK = { rise: 0.3, hold: 1, fall: 0.6 } as const;

/** A part of the tilt takes its own seconds. */
function lasts(from: string, to: string, seconds: number): IMotionFeaturePromise {
  return {
    type: "last", from: at(from, "tilt"), to: at(to, "tilt"),
    minimum: seconds - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
    maximum: seconds + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  };
}

/**
 * The line from the chin to the crown leans to the side of the tilt by a share of its degrees.
 *
 * That line also slopes back in a quiet stance, so it leans to the side by somewhat less than
 * the roll.
 */
function leansOver(degrees: number, least: number, most: number, ...events: readonly string[]): IMotionFeaturePromise {
  const sine = Math.sin((Math.abs(degrees) * Math.PI) / 180);
  return {
    type: "past", as: "share", point: { type: "region", region: "crown" }, of: { type: "region", region: "chin" },
    along: { x: degrees > 0 ? -1 : 1, y: 0, z: 0 }, during: { type: "at", instants: events.map((event) => at(event, "tilt")) },
    minimum: least * sine, maximum: most * sine,
  };
}

/** An event of the performer's action. */
function at(event: string, action: string = "shift"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
