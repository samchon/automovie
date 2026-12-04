import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineAffordanceValidation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "./AutoMovieArchetypeRefusal";
import { prepareArchetypeArticulationState } from "../internal/articulated-placement/prepareArchetypeArticulationState";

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
  /** The kinds whose travel moves parts and carried affordances. */
  export const KINDS: readonly IAutoMovieAffordance["kind"][] =
    AutoMovieEngineAffordanceArticulation.KINDS;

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

  /**
   * Creates a caller-owned rigid motion for the supplied travel.
   *
   * @param affordance The articulation at rest.
   * @param travel The travel, degrees for the turning kinds and metres for the
   *   others.
   * @returns The model-space motion from rest, with identity for a stationary
   *   contact kind.
   */
  export function motion(
    affordance: IAutoMovieAffordance,
    travel: number,
  ): AutoMovieArchetypeFrame.IMotion {
    return (
      prepareMotion(affordance)?.(travel) ??
      copyMotion(AutoMovieArchetypeFrame.STILL)
    );
  }

  /**
   * Applies one admitted articulation state to the model.
   *
   * @param archetype The name refusals carry.
   * @param rest The model's parts and affordances at rest.
   * @param state One travel per coupled degree of freedom, named by its leader
   *   or an explicitly reversible follower; an independent articulation not
   *   listed stays at rest.
   * @returns Posed parts and affordances with every articulation's travel.
   *   Unmoved parts keep their existing records.
   * @throws {AutoMovieArchetypeRefusal} For an unknown articulation, an
   *   out-of-range travel, an unmarked follower input, a non-invertible reverse
   *   input, duplicate inputs for one coupled degree of freedom, an unresolved
   *   or cyclic follows chain, or a followed travel outside its range. Model
   *   admission owns the separate acyclic rides graph.
   */
  export function pose(
    archetype: string,
    rest: IPosed,
    state: ReadonlyMap<string, number>,
  ): IResult {
    return preparePose(archetype, rest)(state);
  }

  /** Prepare a rest model's complete posed representation. */
  export function preparePose(
    archetype: string,
    rest: IPosed,
  ): IPreparedPose {
    const model = prepareModel(archetype, rest);
    let upright: IAutoMovieTransform | undefined;
    const partsAtRest = rest.parts.map((part) => {
      const owner: number | undefined = model.partOwners.get(part.id)?.place;
      return {
        part,
        owner,
        frame:
          owner === undefined
            ? undefined
            : (part.transform ??
              (upright ??= AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }))),
      };
    });
    const pose = (state: ReadonlyMap<string, number>): IResult => {
      const selected: IPosedState = model.project(state);
      const affordances: IAutoMovieAffordance[] = rest.affordances.map(
        (a, place) => ({
          ...a,
          frame: AutoMovieArchetypeFrame.move(selected.motion(place), a.frame),
        }),
      );
      const parts: IAutoMovieModelPart[] = partsAtRest.map(
        ({ part, owner, frame }) =>
          owner === undefined || frame === undefined
            ? part
            : {
                ...part,
                transform: AutoMovieArchetypeFrame.move(
                  selected.motion(owner),
                  frame,
                ),
              },
      );
      return { parts, affordances, travels: selected.travels };
    };
    return Object.assign(pose, { project: prepareProjection(rest, model) });
  }

  /** Full and selected reads backed by the same prepared rest model. */
  export interface IPreparedPose {
    (state: ReadonlyMap<string, number>): IResult;
    project: (state: ReadonlyMap<string, number>) => IProjection;
  }

  /** Copies supplied absolute travel entries into a new map for admission. */
  export function travels<Id extends string>(
    state: Partial<Record<Id, number>>,
  ): Map<string, number> {
    const inputs: Map<string, number> = new Map();
    for (const [id, value] of Object.entries<number | undefined>(state))
      if (value !== undefined) inputs.set(id, value);
    return inputs;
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
   * @throws {AutoMovieArchetypeRefusal} From a projector call for the invalid
   *   states described by `pose`.
   */
  export function prepare(
    archetype: string,
    rest: IPosed,
  ): (state: ReadonlyMap<string, number>) => IProjection {
    return prepareProjection(rest, prepareModel(archetype, rest));
  }

  /** The result of `range`. */
  export interface IRangeResult {
    /** Least travel in the kind's unit, or null for an end without a limit. */
    minimum: number | null;

    /** Greatest travel in the kind's unit, or null for an end without a limit. */
    maximum: number | null;
  }

  function prepareProjection(
    rest: IPosed,
    { byId, project }: ReturnType<typeof prepareModel>,
  ): (state: ReadonlyMap<string, number>) => IProjection {
    return (state): IProjection => {
      const selected: IPosedState = project(state);
      return {
        travels: selected.travels,
        motion: (contact) => copyMotion(selected.motion(byId.get(contact.id)!)),
        frame: (id: string): IAutoMovieTransform | undefined => {
          const place: number | undefined = byId.get(id);
          return place === undefined
            ? undefined
            : AutoMovieArchetypeFrame.move(
                selected.motion(place),
                rest.affordances[place]!.frame,
              );
        },
      };
    };
  }

  function prepareModel(archetype: string, rest: IPosed) {
    const byId: Map<string, number> = new Map();
    const restById: Map<string, IAutoMovieAffordance> = new Map();
    const drives: number[] = [];
    const partOwners: Map<string, { place: number; drive: number | undefined }> =
      new Map();
    for (const [place, contact] of rest.affordances.entries()) {
      byId.set(contact.id, place);
      restById.set(contact.id, contact);
      const driven: boolean = KINDS.includes(contact.kind);
      if (driven) drives.push(place);
      for (const part of contact.parts ?? [])
        partOwners.set(part, {
          place,
          drive: driven ? place : partOwners.get(part)?.drive,
        });
    }
    const articulations: string[] = drives.map(
      (place) => rest.affordances[place]!.id,
    );
    const admit = prepareArchetypeArticulationState(
      archetype,
      restById,
      articulations,
    );
    const contacts = rest.affordances.map((a) => {
      const own = prepareMotion(a);
      const owner: number | undefined =
        a.materialPart === undefined || own !== undefined
          ? undefined
          : partOwners.get(a.materialPart)?.drive;
      const carrier: number | undefined =
        owner ?? (a.rides === undefined ? undefined : byId.get(a.rides));
      const spindle: boolean =
        owner === undefined &&
        a.kind === "pedal" &&
        carrier !== undefined &&
        rest.affordances[carrier]!.kind === "crank";
      const leader: number | undefined =
        a.follows === undefined ? undefined : byId.get(a.follows.id);
      const follows =
        own === undefined || a.follows === undefined
          ? undefined
          : {
              id: a.follows.id,
              drive:
                leader === undefined ||
                !KINDS.includes(rest.affordances[leader]!.kind)
                  ? undefined
                  : {
                      place: leader,
                      read: AutoMovieEngineAffordanceValidation.prepareAffordanceFollowedTravel(
                        a.follows,
                      ),
                    },
              range: AutoMovieEngineAffordanceValidation.affordanceTravelRange(a),
            };
      return { a, own, carrier, spindle, follows };
    });
    const project = (state: ReadonlyMap<string, number>): IPosedState => {
      // Input refusals precede the follower traversal, which keeps drive order.
      const inputs: ReadonlyMap<string, number> = admit(state);
      const travels: Map<string, number> = new Map();
      const travelAt: number[] = [];
      const visiting: Set<string> = new Set();
      function travelOf(place: number): number {
        const { a, follows } = contacts[place]!;
        const known: number | undefined = travels.get(a.id);
        if (known !== undefined) return (travelAt[place] = known);
        if (follows === undefined) {
          const set: number = inputs.get(a.id) ?? 0;
          travels.set(a.id, set);
          return (travelAt[place] = set);
        }
        if (follows.drive === undefined || visiting.has(a.id))
          throw new AutoMovieArchetypeRefusal({
            kind: "articulation",
            archetype,
            axis: a.id,
            value: follows.id,
            feasible: {
              kind: "alternatives",
              values: articulations.filter(
                (id: string): boolean => id !== a.id && !visiting.has(id),
              ),
            },
            reason:
              follows.drive === undefined
                ? `"${a.id}" follows "${follows.id}", which is no articulation of this model`
                : `the chain of leaders from "${a.id}" returns to it`,
            fix: "make the follower follow an articulation that does not follow it",
          });
        visiting.add(a.id);
        const lead: number = travelOf(follows.drive.place);
        visiting.delete(a.id);
        const followed: number = follows.drive.read(lead);
        const { minimum, maximum } = follows.range;
        if (
          !(
            (minimum === null || followed >= minimum) &&
            (maximum === null || followed <= maximum)
          )
        )
          throw new AutoMovieArchetypeRefusal({
            kind: "articulation",
            archetype,
            axis: a.id,
            value: followed,
            feasible: {
              kind: "range",
              minimum,
              maximum,
              unit: TURNING.has(a.kind) ? "degrees" : "m",
            },
            reason: `"${a.id}" follows "${follows.id}" at ${lead} to ${followed}, outside its range`,
            fix: "keep the follower's rule inside its range over its leader's",
          });
        travels.set(a.id, followed);
        return (travelAt[place] = followed);
      }
      for (const drive of drives) travelOf(drive);

      const own: AutoMovieArchetypeFrame.IMotion[] = [];
      const total: AutoMovieArchetypeFrame.IMotion[] = [];
      function ownMotion(place: number): AutoMovieArchetypeFrame.IMotion {
        const contact = contacts[place]!;
        return (own[place] ??=
          contact.own?.(travelAt[place] ?? 0) ??
          AutoMovieArchetypeFrame.STILL);
      }
      function motionAt(place: number): AutoMovieArchetypeFrame.IMotion {
        return (total[place] ??=
          AutoMovieArchetypeFrame.chain(carried(place), ownMotion(place)));
      }
      function carried(place: number): AutoMovieArchetypeFrame.IMotion {
        const { a, carrier, spindle } = contacts[place]!;
        if (carrier === undefined) return AutoMovieArchetypeFrame.STILL;
        if (!spindle) return motionAt(carrier);
        // The crank carries the spindle around its axis without turning the plate.
        const turned: IAutoMovieVector3 = AutoMovieArchetypeFrame.move(
          ownMotion(carrier),
          a.frame,
        ).translation;
        return AutoMovieArchetypeFrame.chain(carried(carrier), {
          rotation: AutoMovieArchetypeFrame.STILL.rotation,
          translation: AutoMovieEngineVector3.subtract(
            turned,
            a.frame.translation,
          ),
        });
      }
      return { travels, motion: motionAt };
    };
    return { byId, partOwners, project };
  }
}

interface IPosedState {
  travels: ReadonlyMap<string, number>;
  motion: (place: number) => AutoMovieArchetypeFrame.IMotion;
}

/* Prepare the rest-frame axis and origin only for an articulation that moves. */
function prepareMotion(
  affordance: IAutoMovieAffordance,
): ((travel: number) => AutoMovieArchetypeFrame.IMotion) | undefined {
  const { kind, frame } = affordance;
  if (TURNING.has(kind))
    return AutoMovieArchetypeFrame.prepareTurn(
      frame.translation,
      AutoMovieArchetypeFrame.axis(frame, "y"),
    );
  if (
    kind !== "slider" &&
    kind !== "button" &&
    kind !== "pedal" &&
    kind !== "trigger"
  )
    return undefined;
  const slider: boolean = kind === "slider";
  const axis: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
    frame,
    slider ? "x" : "y",
  );
  const sign: number = slider ? 1 : -1;
  return (travel) => ({
    rotation: { ...AutoMovieArchetypeFrame.STILL.rotation },
    translation: AutoMovieEngineVector3.scale(axis, sign * travel),
  });
}

/* Give callers a writable motion without lending the identity or a cached row. */
function copyMotion(
  value: AutoMovieArchetypeFrame.IMotion,
): AutoMovieArchetypeFrame.IMotion {
  return {
    rotation: { ...value.rotation },
    translation: { ...value.translation },
  };
}

/*
 * The kinds whose travel is an angle in degrees.
 */
const TURNING: ReadonlySet<IAutoMovieAffordance["kind"]> = new Set<
  IAutoMovieAffordance["kind"]
>(["hinge", "knob", "crank", "wheel"]);
