import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import { rigidCaptureProp } from "./rigidCaptureProp";
import { toolCaseContact } from "./toolCaseContact";

type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding" | "role">;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/internal/socialActCase.ts",
  line: 1,
  column: 1,
};

/**
 * One case of an act: each track stands, then plays its part under its action
 * id, and the first track's events come in the order listed.
 */
export function socialActCase(props: socialActCase.IProps): IMotionFeatureCase {
  const { name, performers, tracks, order } = props;
  const [subject, action] = tracks[0]!;
  return {
    name,
    location: LOCATION,
    performers,
    ...(props.props === undefined ? {} : { props: props.props }),
    get composition() {
      return AutoMovieMotionHumanChain.together(tracks.map(([who, id, play, before]) => {
        const stood = AutoMovieMotionHumanChain.subject(who, LOCATION)
          .play({ id: "stand", ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) });
        return {
          chain: before === undefined ? stood : stood.play({ id: "before", ...before }),
          playing: { id, ...play() },
        };
      }));
    },
    promises: [{
      type: "order",
      instants: order.map((event) => ({ type: "event" as const, subject, action, event })),
    }],
  };
}

/** Companions of {@link socialActCase}: its inputs and its staged partners and props. */
export namespace socialActCase {
  export type Track = readonly [
    subject: string,
    action: string,
    play: () => Play,
    before?: Play,
  ];

  export interface IProps {
    name: string;
    performers: readonly IMotionFeatureCase.IPerformer[];
    tracks: readonly Track[];
    /** Instants of the first track in the order they come. */
    order: readonly string[];
    props?: IAutoMovieMotionPerformance.IProp[];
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

  /**
   * A rigid prop held still at its place, each named site a contact facing up
   * and running along +X.
   */
  export function prop(
    id: string,
    position: IAutoMovieVector3,
    sites: Readonly<Record<string, IAutoMovieVector3>>,
  ): IAutoMovieMotionPerformance.IProp {
    const out: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const contacts: IAutoMovieAffordance[] = Object.entries(sites).map(([site, at]) =>
      toolCaseContact(site, "surface", at, out, along));
    return rigidCaptureProp(
      {
        id,
        location: LOCATION,
        fixed: true,
        frame: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        points: {},
      },
      `social-${id}`,
      { mass: 0, centerOfMass: null, restitution: 0 },
      [],
      contacts,
    );
  }
}
