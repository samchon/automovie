import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRigLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLooseStopping,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { prepareDeparture } from "./prepareDeparture";

/**
 * Tell which dressings stand as bodies of their own while their wearer moves.
 *
 * Such a dressing keeps the shape of its asset, so the wearer moves out of it. It is told where the wearer moves a joint,
 * and where its root moves and the dressing is not held by it all the time. A dressing that is simulated, and one that is
 * drawn as the model of its wearer and so is no body, needs no word.
 *
 * @param bodies The bodies as they are declared.
 * @param names Names of the figures and wearers in this reading.
 * @returns Findings at their places in the resolved staging.
 */
export function tellWorn(
  bodies: readonly IAutoMovieStagingBody[],
  { motion, timed }: {
    readonly motion: IAutoMovieStagedMotion;
    readonly timed: AutoMovieKinematicsStepPlaying.IDrawn["timed"];
  },
  names: {
    readonly wearer: (dressing: IReference) => string | null;
    readonly figure: (body: IReference) => string;
  },
): readonly AutoMovieKinematicsStepPlaying.IFinding[] {
  // Without times every body only stands.
  if (timed === undefined) return [];
  const declared = new Map<string, IAutoMovieStagingBody>();
  for (const one of bodies)
    if (!declared.has(one.id)) declared.set(one.id, one);
  const numbers = new Map<string, number>();
  for (const [index, one] of motion.bodies.entries())
    if (!numbers.has(one.id)) numbers.set(one.id, index);
  const drawn = new Map<string, IDrawnBody>();
  for (const [number, { id }] of timed.staging.bodies.entries()) {
    const reference = referenceOf(declared.get(id));
    const body = numbers.get(id);
    if (reference && body !== undefined)
      drawn.set(id, { number, body, reference });
  }
  const figures = new Map<string, [string, IDrawnBody][]>();
  const remaining = drawn.entries();
  const leaves = prepareDeparture(motion);
  return [...drawn].flatMap((
    [id, { number, body, reference }],
  ): readonly AutoMovieKinematicsStepPlaying.IFinding[] => {
    const stiff: readonly IAutoMovieRigLoose[] = (timed.staging.bodies[number]!.rig.rig.loose ?? []).filter(
      (part, loose) => part.type !== "joints" && AutoMovieKinematicsLooseStopping.moverOf(timed, { body: number, link: null, loose }) === "lag",
    );
    if (stiff.length === 0) return [];
    const target = names.wearer(reference);
    if (target === null) return [];
    const wearer = firstOther(target, body);
    if (wearer === undefined || !leaves(wearer[1].body, body)) return [];
    const parts: string = stiff.map((part) => `"${part.id}"`).join(", ");
    return [AutoMovieKinematicsFindingPlacing.write({
      kind: "uncalculated",
      severity: "warning",
      segments: ["bodies", number, "simulates"],
      value: id,
      expected: "A dressing that goes along with its wearer",
      reason: `"${id}" stands as a body of its own and keeps the shape of its asset, while "${wearer[0]}", who wears it, moves.`,
      fix: `Draw "${wearer[0]}" with the dressing as its model, where the cloth lies on the skin in every pose, and leave this body out. Or name ${parts} in \`simulates\` of this body where the cloth itself is seen to move.`,
    })];
  });

  // Stop at the first match so later skins never become dependencies unnecessarily.
  function firstOther(
    target: string,
    body: number,
  ): [string, IDrawnBody] | undefined {
    const match = figures.get(target)?.find(([, other]) => other.body !== body);
    if (match) return match;
    for (let next = remaining.next(); !next.done; next = remaining.next()) {
      const candidate = next.value;
      const name = names.figure(candidate[1].reference);
      const group = figures.get(name);
      if (!group) figures.set(name, [candidate]);
      else if (group.length === 1) group.push(candidate);
      if (name === target && candidate[1].body !== body) return candidate;
    }
    return undefined;
  }
}

type IReference = IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;

/** A body that names a declaration, with its numbers in the resolved staging and in the motion. */
interface IDrawnBody {
  readonly number: number;
  readonly body: number;
  readonly reference: IReference;
}

function referenceOf(
  body: IAutoMovieStagingBody | undefined,
): IReference | null {
  return body?.rig.type === "reference" ? body.rig : null;
}
