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
 * @param asked The state of each thing that is asked, by its path. Unnamed joints of a thing
 *   are at their home, and a car that is not named stays where it rests.
 */
export function mechanismMoves(
  { joints, laws, slides, ways }: IEnvironmentState.IMechanism, asked: readonly IMove[], tell: (
    fault: EnvironmentFault,
  ) => void,
): readonly IMove[] {
  const things: Map<string, IEnvironmentState.IJoint[]> = new Map();
  for (const joint of joints) {
    const key: string = JSON.stringify(joint.thing);
    const rows = things.get(key);
    if (rows) rows.push(joint);
    else things.set(key, [joint]);
  }
  const follows = new Map(laws.map((law) => [law.id, law]));
  const cars: ReadonlySet<string> = new Set(slides.map(({ id }) => id));
  /** What moves, so far. */
  const moved: Set<string> = new Set();
  const input: Record<string, readonly number[]> = {};
  const moves: Map<string, IMove> = new Map();
  /** The things whose joints a state names, in which no other joint keeps its rest. */
  const named: Set<string> = new Set();
  for (const { path, state } of asked) {
    const key: string = JSON.stringify(path);
    const rows = things.get(key);
    if (!rows) {
      moves.set(key, { path, state });
      continue;
    }
    named.add(key);
    for (const [joint, row] of Object.entries(state)) {
      let id: string | undefined = rows.find((one) => one.joint === joint)?.id;
      if (id === undefined) {
        tell(
          new EnvironmentFault(
            [],
            `Unknown joint ${joint} of ${path.join("/")}`,
            { kind: "alternatives", values: rows.map((one) => one.joint) },
          ),
        );
        continue;
      }
      input[id] = row;
      // A follower that may be named moves what it follows.
      for (; id !== undefined; id = reversed(id)) moved.add(id);
    }
  }
  for (const { id, thing, rest } of joints)
    if (
      !follows.has(id) &&
      !moved.has(id) &&
      (cars.has(id) ||
      !named.has(JSON.stringify(thing)))
    )
      input[id] = rest;
  const read: IAutoMovieModelReader.IState = modelState({ joints, laws })(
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
    const law = follows.get(id);
    if (law && lawLeaders(law).some((leader) => moved.has(leader)))
      moved.add(id);
  }
  const carriers: ReadonlySet<string> = new Set(
    ways.map(({ path }) => JSON.stringify(path)),
  );
  for (const [key, rows] of things)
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
    const key: string = JSON.stringify(slide.car);
    const on: IAutoMovieRigidTransform = carrierCourse(slide)!.car(
      read[slide.id]![0]!,
    );
    moves.set(key, {
      path: slide.car,
      state: moves.get(key)?.state ?? slide.state,
      frame: prepareCompose(prepareCompose(slide.frame)(on))(slide.offset),
    });
  }
  return [...moves.values()];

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

  /** Its frame, where it is not the declared one. */
  readonly frame?: IAutoMovieRigidTransform;
}
