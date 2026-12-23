import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

const LOCATION = here();

/**
 * One case of an act: each track stands, then plays its part under its action
 * id, and the first track's events come in the order listed.
 */
export function socialActCase(props: socialActCase.IProps): IMotionFeatureCase {
  const { name, performers, tracks, order, seen = [], opening = [stand(0.3)], meanwhile = [] } = props;
  const [subject, action] = tracks[0]!;
  return {
    name,
    location: LOCATION,
    performers,
    ...(props.props === undefined ? {} : { props: props.props }),
    get composition() {
      return [
        ...AutoMovieMotionHumanChain.together(tracks.map(([who, id, play, before = []]) => ({
          chain: chained(who, [...opening, ...before]),
          playing: { id, ...play() },
        }))),
        ...meanwhile.map(([who, plays]) => chained(who, plays)),
      ];
    },
    promises: [{
      type: "order",
      instants: order.map((event) => ({ type: "event" as const, subject, action, event })),
    }, ...seen],
  };
}

function chained(
  who: string, plays: readonly IAutoMovieMotionHumanPlay[],
): AutoMovieMotionHumanChainCore {
  return plays.reduce(
    (chain, play, i) => chain.play({ id: `before${i + 1}`, ...play }),
    AutoMovieMotionHumanChain.subject(who, LOCATION),
  );
}

function stand(hold: number): IAutoMovieMotionHumanPlay {
  return AutoMovieMotionHumanEveryday.stand({ hold });
}

/** Companions of {@link socialActCase}: its inputs and its staged partners and props. */
export namespace socialActCase {
  export type Track = readonly [
    subject: string,
    action: string,
    play: () => IAutoMovieMotionHumanPlay,
    /** What this performer does between the opening and the act. */
    before?: readonly IAutoMovieMotionHumanPlay[],
  ];

  export interface IProps {
    name: string;
    performers: readonly IMotionFeatureCase.IPerformer[];
    tracks: readonly Track[];
    /** Instants of the first track in the order they come. */
    order: readonly string[];
    /**
     * What the bodies and the props show. The order alone holds for somebody who stands
     * still through the whole act.
     */
    seen?: readonly IMotionFeaturePromise[];
    props?: IAutoMovieMotionPerformance.IProp[];
    /**
     * What every track plays first; a short stand when absent. Empty for an act
     * whose hands are on their load from the first second.
     */
    opening?: readonly IAutoMovieMotionHumanPlay[];
    /** Performers on a clock of their own, from the first second of the film. */
    meanwhile?: readonly (readonly [subject: string, plays: readonly IAutoMovieMotionHumanPlay[]])[];
  }

  export const ONE: readonly IMotionFeatureCase.IPerformer[] = [
    { subject: "a", body: "m-average" },
  ];

  /** Two people facing one another an arm's length apart. */
  export const FACING: readonly IMotionFeatureCase.IPerformer[] = [
    { subject: "a", body: "m-average" },
    { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 },
  ];

  /** Two people side by side, the second to the first's right. */
  export const BESIDE: readonly IMotionFeatureCase.IPerformer[] = [
    { subject: "a", body: "m-average" },
    { subject: "b", body: "m-average", at: { x: -0.45, y: 0, z: 0 } },
  ];

  /** The first performer, and a second one on this mark with this heading in degrees. */
  export function withPartner(x: number, z: number, yaw: number): readonly IMotionFeatureCase.IPerformer[] {
    return [...ONE, { subject: "b", body: "m-average", at: { x, y: 0, z }, yaw }];
  }

  /** Someone who stands through the act of another. */
  export function bystander(subject: string = "b"): Track {
    return [subject, "act", () => stand(STAND)];
  }

  /** Seconds a bystander stands: longer than the longest of these acts. */
  const STAND: number = 8;

  /** A place on the floor plan turned about an axis, `+Y` when absent, in degrees. */
  export function at(
    x: number, y: number, z: number, degrees: number = 0, axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
  ): IAutoMovieRigidTransform {
    return {
      position: { x, y, z },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(degrees),
    };
  }

  /** {@link at} as a target. */
  export function world(...place: Parameters<typeof at>): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: at(...place) };
  }

  /** A named place on a prop or on another performer. */
  export function siteOf(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site };
  }

  /** A model that stays where it is set. */
  export function fixture(
    id: string, subject: IAutoMovieModelDeclaration, frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionPerformance.IProp {
    return { ...loose(id, subject, frame), fixed: true };
  }

  /** A model that rests where it is set until someone takes it. */
  export function loose(
    id: string, subject: IAutoMovieModelDeclaration, frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionPerformance.IProp {
    return AutoMovieMotionHumanObject.prop({ id, location: LOCATION, subject, frame });
  }

  /** A model the first performer holds by one of its sites from the first second. */
  export function inHand(
    id: string,
    subject: IAutoMovieModelDeclaration,
    side: AutoMovieHumanSide,
    site: string,
    travels?: Readonly<Record<string, number>>,
  ): IAutoMovieMotionPerformance.IProp {
    return {
      ...loose(id, subject, at(0, 0, 0)),
      held: { subject: "a", side, site },
      ...(travels === undefined ? {} : { travels }),
    };
  }
}
