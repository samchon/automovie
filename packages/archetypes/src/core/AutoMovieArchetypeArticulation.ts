import { AutoMovieCoreAffordanceArticulation } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareArticulationArchetype } from "../internal/articulated-placement/prepareArticulationArchetype";
import { travelsArticulationArchetype } from "../internal/articulated-placement/travelsArticulationArchetype";
import type { AutoMovieArchetype } from "./AutoMovieArchetype";
import type { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";

/**
 * Resolves articulation travels and poses the model parts they carry.
 *
 * The model declares attached parts, carriers and linked travel. Each kind
 * moves about or along the specified axis of its own rest frame, as
 * `AutoMovieAffordanceKind` states: a `hinge`, `knob`, `crank` and `wheel` turn
 * about `+Y`, a `slider` runs along `+X`, a `button`, a `pedal` and a `trigger`
 * go in along `-Y`. A carried affordance takes its carrier's motion after its
 * own, up the chain of `rides`, so a door's lever turns on the leaf and swings
 * with it. An articulation's own frame moves with its own travel, so a drawer's
 * grip is where the hand holds it at every travel.
 *
 * A follower's travel is set by its leader's (`follows`), resolved before any
 * motion. A state names independent leaders, or explicitly reversible followers
 * whose requested travels uniquely determine their leaders. Spatial parentage
 * (`rides`) is resolved afterwards as a separate dependency graph.
 *
 * A `pedal` carried by a `crank` goes round with it and keeps its orientation,
 * since a pedal turns freely on its spindle and the foot holds it level.
 */
export namespace AutoMovieArchetypeArticulation {
  /**
   * The kinds whose travel moves parts and carried affordances.
   *
   * @returns A fresh list of the kinds.
   */
  export function kinds(): IAutoMovieAffordance["kind"][] {
    return AutoMovieCoreAffordanceArticulation.kinds();
  }

  /**
   * A model's moving data: its parts and its affordances, both in the model's
   * space.
   */
  export interface IPosed {
    /** The parts, each at its transform. */
    parts: IAutoMovieModelPart[];

    /** The affordances, each at its frame. */
    affordances: IAutoMovieAffordance[];
  }

  /**
   * A model's parts and affordances at an articulation state, with the travel
   * every articulation took.
   */
  export interface IResult extends IPosed {
    /**
     * Every articulation's travel by id: the state's for a leader, 0 for one
     * not set, the rule's for a follower.
     */
    travels: ReadonlyMap<string, number>;
  }

  /** Full and selected reads backed by the same prepared rest model. */
  export interface IPreparedPose {
    /** Pose the articulation at a travel state, with every contact frame. */
    (
      state: ReadonlyMap<string, number>,
    ): AutoMovieArchetype.IAdmission<IResult>;

    /** Admit a travel state and defer its contact frames to selected reads. */
    project: Project;
  }

  /** Copies supplied absolute travel entries into a new map for admission. */
  export function travels<Id extends string>(
    state: Partial<Record<Id, number>>,
  ): Map<string, number> {
    return travelsArticulationArchetype<Id>(state);
  }
  /**
   * One admitted travel state, whose contact frames can be evaluated
   * independently.
   */
  export interface IProjection {
    /** Admitted travel of every articulation, including followers. */
    travels: ReadonlyMap<string, number>;
    /** Reads a caller-owned model-space motion for the indexed rest contact. */
    motion: (contact: IAutoMovieAffordance) => AutoMovieArchetypeFrame.IMotion;
    /** Model-space frame at the admitted travels, absent for an unknown id. */
    frame: (id: string) => IAutoMovieTransform | undefined;
  }

  /** Admits a travel state before exposing its selected contact reads. */
  export type Project = (
    state: ReadonlyMap<string, number>,
  ) => AutoMovieArchetype.IAdmission<IProjection>;

  /**
   * Prepares a rest model to evaluate independent travel states and contacts.
   *
   * Keep the indexed rest records fixed during reuse. Each submitted state
   * resolves its coupled travels and sets an absent independent drive to rest.
   * Within that state, contact reads share the internal motion plan and return
   * caller-owned motion or frame records.
   *
   * @param archetype Name used in structured refusals.
   * @param rest The admitted rest parts and affordances.
   * @returns A projector for this rest model that validates each travel state.
   * A projector call reports an unknown articulation, a travel outside its
   *   range and conflicting inputs for one coupled degree of freedom.
   */
  export function prepare(
    archetype: string,
    rest: IPosed,
  ): Project {
    return prepareArticulationArchetype(archetype, rest);
  }
}
