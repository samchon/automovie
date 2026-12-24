import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import {
  AutoMovieMotionContact,
  AutoMovieMotionPassage,
  AutoMovieMotionPosture,
} from "@automovie/motions";
import type { IAutoMovieMotionPlacing } from "@automovie/motions";

import { beside, facing, frame, moment, stood } from "./frame";
import { START, UNSTATED } from "./stage";
import type { ISpot } from "./stage";

/**
 * A person walks through stated places and stands again.
 *
 * Every place is one landing, and the feet take turns. Behind the last place the
 * other foot closes up. Foot number `n`, counted from 1, leaves the floor at the
 * moment `<id>/off<n>` and lands at `<id>/land<n>`. The person then stands to the
 * end of the staging, or until `until`.
 */
export function walks(props: IWalk): readonly IAutoMovieStagingGroup[] {
  const { id, person, location, from, places, seconds, first, arms } = props;
  const steps: number = places.length;
  const place = (index: number): ISpot =>
    places[Math.min(Math.max(index, 0), steps - 1)]!;
  const side = (index: number): AutoMovieHumanSide =>
    (index % 2 !== 0) === (first === "left") ? "left" : "right";
  // The hips are between both feet at a landing, and half way to there before it.
  const middle = (index: number): ISpot =>
    between(place(index - 1), place(index));
  const hips = (
    { x, z, facing: turned }: ISpot,
    y: number,
  ): Pick<ICourseBeat, "root" | "named"> => ({
    root: {
      frame: frame(person),
      in: FLOOR,
      place: { x, z },
      facing: turned,
      spread: { distance: 0.04, angle: 8 },
    },
    named: [
      {
        frame: frame(person),
        in: stood(frame(person), START),
        place: { y },
        spread: { distance: 0.03, angle: 8 },
      },
    ],
  });
  const lowered = (index: number): number => {
    const [last, next] = [place(index - 1), place(index)];
    return -0.015 - 0.11 * ((next.x - last.x) ** 2 + (next.z - last.z) ** 2);
  };
  const passing = (index: number): IAutoMovieMotionPlacing => ({
    frame: facing(frame(person, `${side(index)}Sole`)),
    in: footprint(between(place(index - 2), place(index)), side(index)),
    place: { x: 0, y: 0.05, z: 0 },
    spread: { distance: 0.03, angle: 20 },
  });

  const contacts = [-1, 0, ...counted(steps)].flatMap(
    (index): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
      const lands: string = index < 1 ? "begin" : `land${index}`;
      const kept: IAutoMovieInstantReference =
        index < 1 ? from : moment(`${id}/${lands}`);
      const sole = {
        // The first two footprints are where the feet already stand.
        a: index < 1 ? FLOOR : footprint(place(index), side(index)),
        b: frame(person, `${side(index)}Sole`),
        hold: index < 1 ? keptFrom(from) : FLAT,
        from: lands,
        sets: null,
      };
      if (index > steps - 2) return [{ ...sole, to: null }];
      if (index < 0) return [{ ...sole, to: "off1" }];
      // The heel comes up while the other foot swings by.
      return [
        { ...sole, to: `mid${index + 1}` },
        {
          a: FLOOR,
          b: frame(person, `${side(index)}ToePads`),
          hold: {
            ...keptFrom(kept),
            turnX: { type: "bounded", least: -10, most: 45 },
          },
          from: `mid${index + 1}`,
          to: `off${index + 2}`,
          sets: null,
        },
      ];
    },
  );

  const swing: number = ((1 - SHARED) * seconds) / 2;
  const walk: IAutoMovieStagingGroup = AutoMovieMotionPassage.course({
    id,
    location,
    from,
    ...(props.until === undefined ? {} : { until: props.until }),
    contacts,
    balanced: [
      { bodies: [person], from: "begin", to: "off1" },
      { bodies: [person], from: "stands", to: null },
    ],
    beats: [
      beat("off1", LOAD, {}),
      ...counted(steps).flatMap((index): readonly ICourseBeat[] => {
        const half = hips(
          between(middle(index - 1), middle(index)),
          lowered(index) + 0.025,
        );
        return [
          ...(index === 1 ? [] : [beat(`off${index}`, SHARED * seconds, {})]),
          beat(`mid${index}`, swing, {
            ...half,
            named: [...half.named, passing(index)],
            sets: index === 1 ? "off1" : null,
          }),
          beat(`land${index}`, swing, hips(middle(index), lowered(index))),
        ];
      }),
      beat("stands", 0.3, hips(place(steps), 0)),
    ],
  });
  return arms === null
    ? [walk]
    : [walk, swinging(props, { degrees: arms, count: Math.floor(steps / 2) })];
}

/** Who walks where. */
export interface IWalk {
  readonly id: string;
  readonly person: string;
  readonly location: IAutoMovieCompilerLocation;

  /** When the weight begins to leave the first foot. */
  readonly from: IAutoMovieInstantReference;

  /** When a further act takes over both feet. Absent, none does. */
  readonly until?: IAutoMovieInstantReference;

  /** The place where the person stands, and then one for each landing. */
  readonly places: readonly [ISpot, ISpot, ...ISpot[]];

  /** Seconds from one landing to the next. */
  readonly seconds: number;

  /** The foot that goes first. */
  readonly first: AutoMovieHumanSide;

  /** Degrees by which the arms swing to each side. `null`, further acts lead them. */
  readonly arms: number | null;
}

/** Even places on a straight way ahead along `+Z`. */
export function ahead(
  { x, z, facing: turned }: ISpot,
  to: number,
  count: number,
): readonly [ISpot, ISpot, ...ISpot[]] {
  const [first, ...others] = counted(count).map(
    (index): ISpot => ({ x, z: z + ((to - z) * index) / count, facing: turned }),
  );
  return [{ x, z, facing: turned }, first!, ...others];
}

/** A person stands in balance on the places that both feet have. */
export function stands(
  person: string,
  location: IAutoMovieCompilerLocation,
  until: IAutoMovieInstantReference | null,
): IAutoMovieStagingGroup {
  const bears = (site: string) => ({
    a: FLOOR,
    b: frame(person, site),
    hold: keptFrom(START),
  });
  return AutoMovieMotionContact.bear({
    id: `${person}Stands`,
    location,
    from: START,
    ends: [bears("leftSole"), bears("rightSole")],
    lasts: until,
    balanced: [person],
    pose: UNSTATED,
  });
}

type ICourseBeat = AutoMovieMotionPassage.ICourse.IBeat;

const FLOOR: IAutoMovieFrameReference = frame("floor", "top");

/** Seconds in which the weight leaves the first foot. */
const LOAD: number = 0.35;

/** Share of a step for which both feet bear. */
const SHARED: number = 0.22;

/** A sole on its footprint, which may roll and turn a little. */
const FLAT: IAutoMovieDirections = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0 },
  turnX: { type: "bounded", least: -10, most: 10 },
  turnY: { type: "bounded", least: -15, most: 15 },
  turnZ: { type: "bounded", least: -10, most: 10 },
};

/** Where one foot stands when the body is at a place: a hand's breadth aside. */
function footprint(
  { x, z, facing: turned }: ISpot,
  side: AutoMovieHumanSide,
): IAutoMovieFrameReference {
  return beside(beside(FLOOR, { x, z, turn: turned }), {
    x: side === "left" ? 0.1 : -0.1,
    z: 0.04,
  });
}

/** Everything stays as it was at a moment. */
function keptFrom(at: IAutoMovieInstantReference): IAutoMovieDirections {
  const kept = { type: "kept", at } as const;
  return { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept };
}

/** Each arm goes ahead with the foot of the other side. */
function swinging(
  { id, person, location, seconds, first }: IWalk,
  { degrees, count }: { readonly degrees: number; readonly count: number },
): IAutoMovieStagingGroup {
  // A pass begins as the first foot leaves, which lands at this share of it.
  const lands: number = (1 - SHARED) / 2;
  const key = (share: number): AutoMovieMotionPosture.IGroove.IKey => {
    const swung: number = degrees * Math.cos(2 * Math.PI * (share - lands));
    const right: number = first === "left" ? swung : -swung;
    return {
      share,
      values: [
        { of: "leftUpperArm", axis: "x", value: -right },
        { of: "rightUpperArm", axis: "x", value: right },
      ],
    };
  };
  return AutoMovieMotionPosture.groove({
    id: `${id}Arms`,
    location,
    from: moment(`${id}/off1`),
    voices: [
      {
        phase: 0,
        body: person,
        pace: { type: "keyed" },
        ramp: 0.3,
        keys: [key(0), key(lands), key(lands + 0.5), key(1)],
      },
    ],
    period: { least: 2 * seconds, most: 2 * seconds },
    count: Math.max(1, count),
  });
}

/** A moment of the walk. What is not stated of it is open. */
function beat(
  name: string,
  arrives: number,
  more: Partial<ICourseBeat>,
): ICourseBeat {
  return {
    name,
    arrives,
    sets: null,
    turns: null,
    root: null,
    named: [],
    joints: [],
    free: [],
    ...more,
  };
}

function between(a: ISpot, b: ISpot): ISpot {
  return {
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    facing: (a.facing + b.facing) / 2,
  };
}

function counted(count: number): readonly number[] {
  return Array.from({ length: count }, (_, index): number => index + 1);
}
