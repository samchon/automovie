import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { socialActCase } from "../internal/socialActCase";
import { actingDuring, actingEvent } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/workCase.ts", line: 20, column: 7,
};

/** The height of {@link BENCH}, in metres. */
export const TOP = 0.92;

/** Directions of a person who faces +Z. */
export const X = { x: 1, y: 0, z: 0 } as const;
export const UP = { x: 0, y: 1, z: 0 } as const;
export const AHEAD = { x: 0, y: 0, z: 1 } as const;

/** A workbench ahead of the performer. */
export const BENCH: IAutoMovieMotionPerformance.IProp = socialActCase.fixture(
  "bench",
  AutoMovieArchetypeTable.create({ kind: "workbench", id: "bench", location: LOCATION, height: TOP, mass: 52 }, 1),
  socialActCase.at(0, 0, 0.72),
);

/** A person who has stood for a moment. */
export const STANDING = AutoMovieMotionHumanChain.subject("a").play({
  id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
});

/**
 * One act with its props, on the average body.
 *
 * The person stands before it. `before` is played in between under the ids `before1` and
 * on, and `partner` is someone else in the scene who stands or plays along.
 */
export function workCase(props: workCase.IProps): IMotionFeatureCase {
  const { name, play, promises, before = [], cast = [] } = props;
  const chain = before.reduce(
    (track, previous, i) => track.play({ id: `before${i + 1}`, location: LOCATION, ...previous }), STANDING,
  ).play({ id: "act", location: LOCATION, ...play });
  return {
    name, location: LOCATION, promises, ...(props.props === undefined ? {} : { props: props.props }),
    performers: [{ subject: "a", body: "m-average" }, ...cast.map(({ performer }) => performer)],
    composition: cast.length === 0 ? chain : [
      chain,
      ...cast.map(({ performer, play: along }) => AutoMovieMotionHumanChain.subject(performer.subject).play({
        id: "act", location: LOCATION, ...along,
      })),
    ],
  };
}

/** Companion types of {@link workCase}. */
export namespace workCase {
  export interface IProps {
    readonly name: string;
    readonly props?: NonNullable<IMotionFeatureCase["props"]>;
    readonly play: IAutoMovieMotionHumanPlay;
    readonly promises: readonly IMotionFeaturePromise[];

    /** What the performer does first. */
    readonly before?: readonly IAutoMovieMotionHumanPlay[];

    /** Others in the scene, on a clock of their own from the first second. */
    readonly cast?: readonly {
      readonly performer: IMotionFeatureCase.IPerformer;
      readonly play: IAutoMovieMotionHumanPlay;
    }[];
  }
}

export function siteAt(prop: string, site: string): IMotionFeaturePoint {
  return { type: "site", prop, site };
}

export function region(name: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region: name };
}

export function gripOf(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "socket", socket: side === "left" ? "gripLeft" : "gripRight" };
}

export function point(x: number, y: number, z: number): IMotionFeaturePoint {
  return { type: "world", point: { x, y, z } };
}

/** A place in the world whose +Y and +Z look these ways. */
export function facing(
  x: number, y: number, z: number, out: IAutoMovieVector3, front: IAutoMovieVector3,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: socialActCase.world(0, 0, 0), x: { metres: x }, y: { metres: y }, z: { metres: z },
    facing: { y: out, z: front },
  };
}

/** A site of a prop goes at least these metres between two instants, along a direction where one is given. */
export function goesTo(
  prop: string, site: string, from: string, to: string, along: IAutoMovieVector3 | undefined, minimum: number,
): IMotionFeaturePromise {
  return {
    type: "travel", point: siteAt(prop, site), from: actingEvent(from), to: actingEvent(to), minimum,
    ...(along === undefined ? {} : { along }),
  };
}

/** A site of a prop is where it was. */
export function still(prop: string, site: string, from: string, to: string): IMotionFeaturePromise {
  return {
    type: "travel", point: siteAt(prop, site), from: actingEvent(from), to: actingEvent(to),
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** The hand grips a site of a prop all the while. */
export function gripsOn(
  side: AutoMovieHumanSide, prop: string, site: string, from: string, to: string,
): IMotionFeaturePromise {
  return { type: "meet", a: gripOf(side), b: siteAt(prop, site), during: actingDuring(from, to) };
}

/** The hand is on the prop, or off it. */
export function touches(
  side: AutoMovieHumanSide, prop: string, open: boolean, during: IMotionFeatureCase.Span,
): IMotionFeaturePromise {
  return { type: "contact", part: side === "left" ? "leftHand" : "rightHand", with: prop, open, during };
}

/** The performer owns the prop. */
export function owns(prop: string, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "custody", subject: "a", prop, during };
}
