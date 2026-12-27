import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingValue,
} from "@automovie/interface";
import {
  AutoMovieMotionPosture,
  AutoMovieMotionReach,
} from "@automovie/motions";

import { frame } from "./frame";
import { START } from "./stage";

/**
 * A person shows one posture after another, each named by what differs from
 * standing at ease.
 *
 * What another row names and this one does not is zero in this one. Row number
 * `n`, counted from 0, is the moment `<id>/key<n>`.
 */
export function shows(props: IShows): IAutoMovieStagingGroup {
  const { rows, person, ...act } = props;
  const names: readonly string[] = Array.from(
    new Set(rows.flatMap(({ wears }): string[] => Object.keys(wears))),
  );
  const [first, ...others] = rows.map(
    ({ after, wears }): AutoMovieMotionPosture.IPlay.IKey => {
      const [value, ...values] = names.map((name): IAutoMovieStagingValue => {
        const [of, axis] = name.split(".") as [string, string?];
        return {
          of,
          ...(axis === undefined ? {} : { axis }),
          value: wears[name] ?? 0,
        };
      });
      return { when: after, values: [value!, ...values] };
    },
  );
  return AutoMovieMotionPosture.play({
    ...act,
    body: person,
    pace: { type: "keyed" },
    keys: [first!, ...others],
  });
}

/**
 * Weights of the face from 0 to 1 by their channel, such as `jawOpen`, and
 * degrees of joints, such as `head.flexion`. The rig of a person names both.
 */
export type IWears = Readonly<Record<string, number>>;

/** Who shows what. */
export interface IShows {
  readonly id: string;
  readonly person: string;
  readonly from: IAutoMovieInstantReference;

  /** The postures in order. At least one names something. */
  readonly rows: readonly [IRow, ...IRow[]];
}

/** One posture. */
export interface IRow {
  /** Seconds after the row before, or a moment of an act. */
  readonly after: number | IAutoMovieInstantReference;
  readonly wears: IWears;
}

/** The same weight of the left and the right side of the face. */
export function both(wears: IWears): IWears {
  return Object.fromEntries(
    Object.entries(wears).flatMap(([name, weight]) => [
      [`${name}Left`, weight],
      [`${name}Right`, weight],
    ]),
  );
}

/** A posture that comes, stays and goes. */
export function passing(
  wears: IWears,
  [rise, hold, leave]: readonly [number, number, number],
): IShows["rows"] {
  return [
    { after: 0, wears: {} },
    { after: rise, wears },
    { after: hold, wears },
    { after: leave, wears: {} },
  ];
}

/** Both eyes turn to a place and stay on it. The head has acts of its own. */
export function looks(
  props: Omit<
    AutoMovieMotionReach.ILook,
    "frame" | "axis" | "within" | "by" | "until"
  > & { readonly person: string },
): readonly IAutoMovieStagingGroup[] {
  const { id, person, ...look } = props;
  return ["leftEye", "rightEye"].map((eye) =>
    AutoMovieMotionReach.look({
      ...look,
      id: `${id}${eye}`,
      frame: frame(person, eye),
      axis: { x: 0, y: 0, z: 1 },
      within: 1,
      by: ["twist", "flexion"].map((axis) => ({ body: person, of: eye, axis })),
    }),
  );
}

/**
 * What goes on beneath every act: the chest breathes, and the eyes blink.
 *
 * Chosen for a person at rest: a breath takes four seconds and moves the chest by one
 * degree. The seconds of a blink are chosen too: the lids shut faster than they open.
 *
 * @param blinks Seconds of the staging at which the lids begin to shut, unevenly, and not
 *   while the lids do something else. People blink about 17 times a minute at rest, 26 times
 *   as they talk and 4.5 times as they read (the means of Bentivoglio et al. 1997,
 *   doi:10.1002/mds.870120629).
 */
export function lives(
  person: string,
  blinks: readonly number[],
): readonly IAutoMovieStagingGroup[] {
  return [
    AutoMovieMotionPosture.layOver({
      id: `${person}Breathes`,
      from: START,
      on: [
        {
          type: "coordinate",
          coordinate: { body: person, of: "chest", axis: "flexion" },
          factor: -1,
        },
      ],
      law: { type: "wave", period: 4, sines: [{ amplitude: 1, phase: 0 }] },
      ramp: 1,
      lasts: null,
    }),
    ...blinks.map((second, index) =>
      shows({
        id: `${person}Blinks${index}`,
        person,
        from: { ...START, offset: second },
        rows: passing(both({ eyeBlink: 1 }), [0.08, 0.05, 0.15]),
      }),
    ),
  ];
}
