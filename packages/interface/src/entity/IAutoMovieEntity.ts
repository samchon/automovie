import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieEffector } from "./IAutoMovieEffector";
import type { IAutoMovieLinkBody } from "./IAutoMovieLinkBody";
import type { IAutoMovieSite } from "./IAutoMovieSite";

/**
 * Anything that has a pose at a film second: a person, an animal, a vehicle, a
 * fixture or a prop, described by its root, its link bodies, its contact sites
 * and the effectors it touches the world with. The compiler makes one from the
 * products of a model and reads the staged rig from it. The links are the root
 * and one for each joint of the model, under the joint's id.
 *
 * Class-specific behaviour is data on these fields and the laws that read them;
 * no consumer branches on what kind of thing an entity is. A rigid prop has the
 * root link alone. Lengths are metres, authored angles degrees and masses
 * kilograms, in the entity's root frame with `+Y` up and `+Z` forward. Its
 * ids are unique, and its bodies, sites and effectors ride existing links.
 *
 * @template Link The entity's closed link vocabulary.
 * @template Site The entity's closed site vocabulary.
 */
export interface IAutoMovieEntity<
  Link extends string = string,
  Site extends string = string,
> {
  /** Stable id cited by frame targets, claims and plans. */
  id: string;

  /** The link that no joint moves. */
  root: IAutoMovieEntity.IRoot<Link>;

  /** Link-owned geometry, including driven parts with no independent mass. */
  bodies: IAutoMovieLinkBody<Link>[];

  /** Contact frames carried by links. */
  sites: IAutoMovieSite<Link, Site>[];

  /** The links that touch the world. */
  effectors: IAutoMovieEffector<Link>[];
}

/** Companion types of {@link IAutoMovieEntity}. */
export namespace IAutoMovieEntity {
  /** The root link of an entity. */
  export interface IRoot<Link extends string = string> {
    /** Id among the links. */
    id: Link;

    /** Its frame at rest, in the frame of the model. */
    frame: IAutoMovieRigidTransform;
  }
}
