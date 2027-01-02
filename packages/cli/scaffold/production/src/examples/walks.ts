import type {
  AutoMovieBodySide,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingPhasePose,
} from "@automovie/interface";
import {
  AUTO_MOVIE_MOTION_UNSTATED,
  AutoMovieMotionContact,
  AutoMovieMotionFrame,
  AutoMovieMotionPosture,
  AutoMovieMotionWalk,
} from "@automovie/motions";

import { FLOOR, START } from "./stage";

const WALK_LIFT: number = 0.055;

const LEG_CHAINS: readonly IAutoMovieStagingPhasePose.IChain[] = [
  {
    upper: "leftUpperLeg",
    bend: "leftLowerLeg",
    end: "leftFoot",
    pole: { x: 0, y: 0, z: 1 },
    sites: ["leftSole"],
  },
  {
    upper: "rightUpperLeg",
    bend: "rightLowerLeg",
    end: "rightFoot",
    pole: { x: 0, y: 0, z: 1 },
    sites: ["rightSole"],
  },
];

/**
 * A person walks through stated places and stands again.
 *
 * Every place is one landing, and the feet take turns. Behind the last place the
 * other foot closes up. Foot number `n`, counted from 1, leaves the floor at the
 * moment `<id>/off<n>`, passes at `<id>/mid<n>`, and lands at `<id>/land<n>`.
 * The person then settles at `<id>/settled` and ends at `<id>/end`, or stops
 * early at `until`.
 */
export function walks(props: IWalk): IAutoMovieStagingGroup {
  const { id, person, from, until, places, seconds, first } = props;
  const count: number = places.length + 1;
  const duration: number = count * seconds;
  const isStraight: boolean = places.every(
    ({ x, y, turn }: AutoMovieMotionWalk.IPlace): boolean =>
      (x === undefined || x === 0) &&
      (y === undefined || y === 0) &&
      (turn === undefined || turn === 0),
  );
  const lastZ: number | undefined = places.at(-1)?.z;
  if (isStraight && lastZ !== undefined && lastZ > 0) {
    return AutoMovieMotionWalk.flat({
      id,
      body: person,
      from,
      ...(until === undefined ? {} : { until }),
      distance: lastZ,
      steps: count,
      duration,
      first,
      support: FLOOR,
      lift: WALK_LIFT,
    });
  }

  const steps: readonly AutoMovieMotionWalk.IPlace[] = [
    ...places,
    places.at(-1)!,
  ];
  const [firstBeat, ...restBeats] = steps.map(
    (
      next: AutoMovieMotionWalk.IPlace,
      index: number,
    ): IAutoMovieStagingPhasePose.IBeat => {
      const prev: AutoMovieMotionWalk.IPlace =
        index === 0 ? { x: 0, y: 0, z: 0, turn: 0 } : steps[index - 1]!;
      const swing: AutoMovieBodySide =
        (index % 2 === 0) === (first === "left") ? "left" : "right";
      const stance: AutoMovieBodySide = swing === "left" ? "right" : "left";
      const swingChain: string = `${swing}UpperLeg`;
      const swingSite: string = `${swing}Sole`;
      const stanceChain: string = `${stance}UpperLeg`;
      const stanceSite: string = `${stance}Sole`;
      const px: number = prev.x ?? 0;
      const py: number = prev.y ?? 0;
      const pz: number = prev.z ?? 0;
      const pt: number = prev.turn ?? 0;
      const nx: number = next.x ?? 0;
      const ny: number = next.y ?? 0;
      const nz: number = next.z ?? 0;
      const nt: number = next.turn ?? 0;
      const swayX: number = stance === "left" ? 0.025 : -0.025;
      return {
        weight: 1,
        keys: [
          {
            name: "off",
            phase: 0.2,
            root: {
              offset: {
                x: px + 0.15 * (nx - px) + swayX,
                y: py + 0.15 * (ny - py) - 0.015,
                z: pz + 0.15 * (nz - pz),
              },
              yaw: pt + 0.15 * (nt - pt),
            },
            targets: [
              { chain: stanceChain, site: stanceSite, mode: "plant" },
              { chain: swingChain, site: swingSite, mode: "plant" },
            ],
          },
          {
            name: "mid",
            phase: 0.6,
            root: {
              offset: {
                x: px + 0.55 * (nx - px) + swayX,
                y: py + 0.55 * (ny - py) + 0.01,
                z: pz + 0.55 * (nz - pz),
              },
              yaw: pt + 0.55 * (nt - pt),
            },
            targets: [
              { chain: stanceChain, site: stanceSite, mode: "plant" },
              {
                chain: swingChain,
                site: swingSite,
                mode: "swing",
                progress: 0.5,
                lift: WALK_LIFT,
              },
            ],
          },
          {
            name: "land",
            phase: 1,
            root: {
              offset: { x: nx, y: ny - 0.015, z: nz },
              yaw: nt,
            },
            targets: [
              { chain: stanceChain, site: stanceSite, mode: "plant" },
              {
                chain: swingChain,
                site: swingSite,
                mode: "plant",
                offset: { x: nx, y: ny, z: nz },
                yaw: nt,
              },
            ],
          },
        ],
      };
    },
  );
  const last: AutoMovieMotionWalk.IPlace = steps.at(-1)!;
  return AutoMovieMotionPosture.phase({
    id,
    from,
    ...(until === undefined ? {} : { until }),
    body: person,
    support: FLOOR,
    duration,
    chains: LEG_CHAINS,
    repeat: {
      count: steps.length,
      cycle: [firstBeat!, ...restBeats],
    },
    settle: {
      weight: 0.4,
      keys: [
        {
          name: "settled",
          phase: 1,
          root: {
            offset: { x: last.x ?? 0, y: last.y ?? 0, z: last.z ?? 0 },
            yaw: last.turn ?? 0,
          },
          targets: [
            { chain: "leftUpperLeg", site: "leftSole", mode: "plant" },
            { chain: "rightUpperLeg", site: "rightSole", mode: "plant" },
          ],
        },
      ],
    },
  });
}

/** Who walks where. */
export interface IWalk {
  readonly id: string;
  readonly person: string;

  /** When the walk begins. */
  readonly from: IAutoMovieInstantReference;

  /** When the person stood upright on the first place. Absent, at `from`. */
  readonly stood?: IAutoMovieInstantReference;

  /** When a further act takes over both feet. Absent, none does. */
  readonly until?: IAutoMovieInstantReference;

  /**
   * A place for each landing, as the person sees it from where they stood: metres
   * to the left and ahead, and degrees to the left.
   */
  readonly places: readonly [
    AutoMovieMotionWalk.IPlace,
    ...AutoMovieMotionWalk.IPlace[],
  ];

  /** Seconds from one landing to the next. */
  readonly seconds: number;

  /** The foot that goes first. */
  readonly first: AutoMovieBodySide;

  /** Arms by which the hands swing ahead and back, and to the side of the hips. `null`, another act says what they do. */
  readonly arms: { readonly swings: number; readonly out?: number } | null;
}

/** A person stands with both soles held on their floor places. */
export function stands(
  person: string,
  until: IAutoMovieInstantReference | null,
): IAutoMovieStagingGroup {
  const bears = (site: string) => ({
    a: FLOOR,
    b: AutoMovieMotionFrame.on(person, site),
    hold: AutoMovieMotionFrame.kept(START),
  });
  return AutoMovieMotionContact.bear({
    id: `${person}Stands`,
    from: START,
    ends: [bears("leftSole"), bears("rightSole")],
    lasts: until,
    pose: AUTO_MOVIE_MOTION_UNSTATED,
  });
}
