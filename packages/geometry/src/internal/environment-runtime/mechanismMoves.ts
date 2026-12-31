import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieModelReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { lawLeaders } from "../articulated-rig/lawLeaders";
import { modelState } from "../model-runtime/modelState";
import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { carrierCourse } from "./carrierCourse";

/**
 * Move the things of a place whose joints are asked, and all that its couplings tie to them.
 * Whatever follows none of those stays as declared.
 *
 * Prepare the joint names and laws once per retained place. Each question
 * supplies its own coordinates and findings. An unnamed car stays at rest.
 */
export function mechanismMoves(
  { joints, laws, slides, ways }: IEnvironmentState.IMechanism,
): (asked: readonly IMove[], tell: (fault: EnvironmentFault) => void) => readonly IMove[] {
  const things = new Map<string, {
    readonly rows: IEnvironmentState.IJoint[];
    readonly names: Map<string, string>;
  }>();
  const keys = new Map<string, string>();
  for (const joint of joints) {
    const key: string = JSON.stringify(joint.thing);
    keys.set(joint.id, key);
    let thing = things.get(key);
    if (!thing) things.set(key, thing = { rows: [], names: new Map() });
    thing.rows.push(joint);
    if (!thing.names.has(joint.joint)) thing.names.set(joint.joint, joint.id);
  }
  const follows = new Map(laws.map((law) => [law.id, law]));
  const cars: ReadonlySet<string> = new Set(slides.map(({ id }) => id));
  const carriers = new Set(ways.map(({ path }) => JSON.stringify(path)));
  const readState = modelState({ joints, laws });
  const leaders = new Map(laws.map((law) => [law.id, lawLeaders(law)]));
  const paths = new Map(slides.map((slide) => [slide, JSON.stringify(slide.car)]));
  const courses = new Map<IEnvironmentState.ISlide, NonNullable<ReturnType<typeof carrierCourse>>>();
  return (asked, tell) => {
    /** What moves, so far. */
    const moved: Set<string> = new Set();
    const input: Record<string, readonly number[]> = {};
    const moves: Map<string, IMove> = new Map();
    /** The things whose joints a state names, in which no other joint keeps its rest. */
    const named: Set<string> = new Set();
    for (const { path, state } of asked) {
      const key: string = JSON.stringify(path);
      const thing = things.get(key);
      if (!thing) {
        moves.set(key, { path, state });
        continue;
      }
      named.add(key);
      for (const [joint, row] of Object.entries(state)) {
        let id: string | undefined = thing.names.get(joint);
        if (id === undefined) {
          tell(
            new EnvironmentFault(
              [],
              `Unknown joint ${joint} of ${path.join("/")}`,
              { kind: "alternatives", values: thing.rows.map((one) => one.joint) },
            ),
          );
          continue;
        }
        input[id] = row;
        // A follower that may be named moves what it follows.
        for (; id !== undefined; id = reversed(id)) moved.add(id);
      }
    }
    for (const { id, rest } of joints)
      if (
        !follows.has(id) &&
        !moved.has(id) &&
        (cars.has(id) ||
        !named.has(keys.get(id)!))
      )
        input[id] = rest;
    const read: IAutoMovieModelReader.IState = readState(
      input,
      (_, reason, value) =>
        tell(
          new EnvironmentFault(
            [],
            reason,
            undefined,
            undefined,
            typeof value === "number" ? value : undefined,
          ),
        ),
    );
    // Each stands behind all that it follows.
    for (const id of Object.keys(read)) {
      if (leaders.get(id)?.some((leader) => moved.has(leader)))
        moved.add(id);
    }
    for (const [key, { rows }] of things)
      if (
        !carriers.has(key) &&
        (named.has(key) ||
        rows.some(({ id }) => moved.has(id)))
      )
        moves.set(key, { path: rows[0]!.thing, state: Object.fromEntries(rows.flatMap((
          { id, joint, driven, rest },
        ) =>
          (driven ? [] : [[joint, named.has(key) || moved.has(id) ? read[id]! : rest]]))) });
    for (const slide of slides) {
      if (!moved.has(slide.id)) continue;
      const key = paths.get(slide)!;
      let course = courses.get(slide);
      if (!course) {
        course = carrierCourse(slide)!;
        courses.set(slide, course);
      }
      const at = read[slide.id]![0]!;
      const on = course.car(at);
      moves.set(key, {
        path: slide.car,
        slide: at,
        state: moves.get(key)?.state ?? slide.state,
        frame: prepareCompose(prepareCompose(slide.frame)(on))(slide.offset),
      });
    }
    return [...moves.values()];
  };

  /** The leader of a joint that a state may name in its place. */
  function reversed(id: string): string | undefined {
    const law = follows.get(id);
    return law?.reversible ? law.terms[0]!.id : undefined;
  }
}

/** Where a thing stands and how. */
interface IMove {
  readonly path: IAutoMovieEnvironmentAnchor["path"];
  readonly state: IAutoMovieModelReader.IState;
  /** Metres on the carrier way, before composition with its world frame. */
  readonly slide?: number;

  /** Its frame, where it is not the declared one. */
  readonly frame?: IAutoMovieRigidTransform;
}
