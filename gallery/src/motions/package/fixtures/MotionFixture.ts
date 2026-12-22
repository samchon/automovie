import { AutoMovieArchetypeSeat, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";

const { act, person }: typeof SceneBuild = SceneBuild;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/MotionFixture.ts", line: 1, column: 1,
};

/**
 * One action of the inventory with everything a compiler needs to play it: who plays it,
 * what they did before, and the props they use.
 *
 * It says what is played and promises nothing. The feature cases of the motions package
 * hold the promises.
 */
export interface MotionFixture {
  /** The name of the action the fixture is there for. */
  readonly name: string;

  /** The people, the one who plays the action first. */
  readonly performers: SceneBuild.Performer[];

  /** The things in the scene. */
  readonly props: IAutoMovieMotionPerformance.IProp[];
}

/** The ways to stage a {@link MotionFixture}. */
export namespace MotionFixture {
  /** An action with what it needs on the stage. */
  export interface IWork {
    /** The action the fixture is there for. */
    readonly play: SceneBuild.Action;

    /** The things in the scene, none when absent. */
    readonly props?: readonly IAutoMovieMotionPerformance.IProp[];

    /** What the performer does first, standing for a moment when absent. */
    readonly before?: readonly SceneBuild.Action[];

    /** Others in the scene, each on a clock of their own from the first second. */
    readonly cast?: readonly SceneBuild.Performer[];
  }

  /** Seconds the performer stands under an overlaid act: longer than the longest of them. */
  const STAND: number = 12;

  /** An act laid over a stand with planted feet. */
  export function acting(play: SceneBuild.Action): MotionFixture {
    return { name: play.name, performers: [person("a", "m1", 0, 0, 0, [act("stand", { hold: STAND }, { over: [play] })])], props: [] };
  }

  /** An act on the performer's own base, after what the stage names. */
  export function work(props: IWork): MotionFixture {
    const { play, before = [act("stand", { hold: 0.3 })], cast = [] } = props;
    return {
      name: play.name,
      performers: [person("a", "m1", 0, 0, 0, [...before, play]), ...cast],
      props: [...(props.props ?? [])],
    };
  }

  /** An act of someone who sat down on a dining chair before it. */
  export function seated(play: SceneBuild.Action): MotionFixture {
    return work({ play, before: [sit("chair")], props: [chair()] });
  }

  /** Sit down on a seat that stands behind the performer. */
  export function sit(carrier: string): SceneBuild.Action {
    return act("everydaySit", { descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier, point: "seat" } });
  }

  /** A dining chair behind the performer. */
  export function chair(): IAutoMovieMotionPerformance.IProp {
    return fixture("chair", AutoMovieArchetypeSeat.create({ location: LOCATION, id: "chair", kind: "dining", mass: 5 }, 1), at(0, 0, 0));
  }

  /** A place in the world turned about an axis, `+Y` when absent, in degrees. */
  export function at(
    x: number, y: number, z: number, degrees: number = 0, axis: IAutoMovieVector3 = UP,
  ): IAutoMovieRigidTransform {
    return { position: { x, y, z }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(degrees) };
  }

  /** {@link at} as a target. */
  export function world(...place: Parameters<typeof at>): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: at(...place) };
  }

  /** A named place on a prop or on another performer. */
  export function siteOf(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site };
  }

  /** A place in the world whose +Y and +Z look these ways. */
  export function facing(
    x: number, y: number, z: number, out: IAutoMovieVector3, front: IAutoMovieVector3,
  ): IAutoMovieMotionFrameTargetProportional {
    return {
      type: "proportional", of: world(0, 0, 0), x: { metres: x }, y: { metres: y }, z: { metres: z },
      facing: { y: out, z: front },
    };
  }

  /** A place on the performer's own head whose +Y leaves the skin and whose +Z runs along it. */
  export function onFace(
    region: AutoMovieHumanoidRegion, out: IAutoMovieVector3, along: IAutoMovieVector3,
  ): IAutoMovieMotionFrameTargetProportional {
    const from = { type: "site", site: region } as const;
    return {
      type: "proportional", of: { type: "link", link: "head" }, axes: "heading",
      x: { from }, y: { from }, z: { from }, facing: { y: out, z: along },
    };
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

  /** A model the first performer wears from the first second, its `wear` site against a place of the skin on this bone. */
  export function worn(
    id: string, subject: IAutoMovieModelDeclaration, bone: AutoMovieHumanoidBone, region: AutoMovieHumanoidRegion,
    turn: IAutoMovieRigidTransform = at(0, 0, 0),
  ): IAutoMovieMotionPerformance.IProp {
    return {
      ...loose(id, subject, at(0, 0, 0)),
      mate: { type: "contact", wearer: "a", bone, region, site: "wear", offset: turn },
    };
  }

  /** Directions of a person who faces +Z. */
  export const X = { x: 1, y: 0, z: 0 } as const;
  export const UP = { x: 0, y: 1, z: 0 } as const;
  export const AHEAD = { x: 0, y: 0, z: 1 } as const;

  /** The height of {@link bench}, in metres. */
  export const TOP = 0.92;

  /** A workbench ahead of the performer. */
  export function bench(): IAutoMovieMotionPerformance.IProp {
    return fixture(
      "bench",
      AutoMovieArchetypeTable.create({ location: LOCATION, id: "bench", kind: "workbench", height: TOP, mass: 52 }, 1),
      at(0, 0, 0.72),
    );
  }
}
