import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRigLoose,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLooseStopping,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

/**
 * Tell which dressings stand as bodies of their own while their wearer moves.
 *
 * Such a dressing keeps the shape of its asset, so the wearer moves out of it. It is told where the wearer moves a joint,
 * and where its root moves and the dressing is not held by it all the time. A dressing that is simulated, and one that is
 * drawn as the model of its wearer and so is no body, needs no word.
 *
 * @param bodies The bodies as they are declared.
 * @param isWornBy Whether a declaration is a dressing on the body of another one.
 * @returns Findings at their places in the resolved staging.
 */
export function tellWorn(
  bodies: readonly IAutoMovieStagingBody[],
  { compilation: { motion }, timed }: Pick<AutoMovieKinematicsStepPlaying.IDrawn, "compilation" | "timed">,
  isWornBy: (dressing: IReference, body: IReference) => boolean,
): readonly AutoMovieKinematicsStepPlaying.IFinding[] {
  // Without times every body only stands.
  if (timed === undefined) return [];
  const drawn: ReadonlyMap<string, IDrawnBody> = new Map(
    timed.staging.bodies.flatMap(({ id }, number) => {
      const reference: IReference | null = referenceOf(bodies.find((one) => one.id === id));
      const body: number = motion.bodies.findIndex((one) => one.id === id);
      return reference === null || body === -1 ? [] : [[id, { number, body, reference }] as const];
    }),
  );
  return [...drawn].flatMap(([id, { number, body, reference }]): readonly AutoMovieKinematicsStepPlaying.IFinding[] => {
    const stiff: readonly IAutoMovieRigLoose[] = (timed.staging.bodies[number]!.rig.rig.loose ?? []).filter(
      (part, loose) => part.type !== "joints" && AutoMovieKinematicsLooseStopping.moverOf(timed, { body: number, link: null, loose }) === "lag",
    );
    if (stiff.length === 0) return [];
    const wearer = [...drawn].find(([, one]) => one.body !== body && isWornBy(reference, one.reference));
    if (wearer === undefined || !leaves(motion, wearer[1].body, motion.bodies[body]!)) return [];
    const names: string = stiff.map((part) => `"${part.id}"`).join(", ");
    return [AutoMovieKinematicsFindingPlacing.write({
      kind: "uncalculated",
      severity: "warning",
      segments: ["bodies", number, "simulates"],
      value: id,
      expected: "A dressing that goes along with its wearer",
      reason: `"${id}" stands as a body of its own and keeps the shape of its asset, while "${wearer[0]}", who wears it, moves.`,
      fix: `Draw "${wearer[0]}" with the dressing as its model, where the cloth lies on the skin in every pose, and leave this body out. Or name ${names} in \`simulates\` of this body where the cloth itself is seen to move.`,
    })];
  });
}

type IReference = IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;

/** A body that names a declaration, with its numbers in the resolved staging and in the motion. */
interface IDrawnBody {
  readonly number: number;
  readonly body: number;
  readonly reference: IReference;
}

function referenceOf(body: IAutoMovieStagingBody | undefined): IReference | null {
  return body?.rig.type === "reference" ? body.rig : null;
}

/** Whether a wearer moves out of the place or the shape of a dressing. */
function leaves(
  motion: IAutoMovieStagedMotion,
  wearer: number,
  dressing: IAutoMovieStagedBody,
): boolean {
  if (Array.from(motion.bodies[wearer]!.coordinates).some((curve) => curve !== -1 && AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(motion.curves[curve]!)))
    return true;
  const isHeld: boolean = dressing.placements.length > 0 &&
    dressing.placements.every((placement) => placement.type === "held" && placement.body === wearer);
  return !isHeld && isCarried(motion, wearer, []);
}

/** Whether the root of a body moves in the world. */
function isCarried(
  motion: IAutoMovieStagedMotion,
  body: number,
  open: readonly number[],
): boolean {
  if (open.includes(body)) return false;
  const { placements } = motion.bodies[body]!;
  return placements.some((placement) =>
    AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(motion.curves[placement.place]!) ||
    AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(motion.curves[placement.attitude]!) ||
    (placement.type === "held" && (
      isCarried(motion, placement.body, [...open, body]) ||
      Array.from(motion.bodies[placement.body]!.coordinates).some((curve) => curve !== -1 && AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(motion.curves[curve]!))
    )));
}
