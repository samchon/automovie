import {
  AutoMovieGeometryConvexFracture as Fracture,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieModelPart,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionRigidBreak,
  IAutoMoviePerformanceReader,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionMovementOutput as Output,
} from "@automovie/interface";

import { movementFinding } from "./movementFinding";
import { prepareUpright } from "./prepareUpright";
import { rigidReader } from "./rigidReader";
import { solveMovement } from "./solveMovement";

/** Replace the last body at a cue, preserving the hull's local coordinates. */
export function bindFracture(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementRigid>,
  fracture: Context.IData<IAutoMovieMotionRigidBreak>,
  readPerformance?: (
    demand?: IAutoMoviePerformanceReader.IRequest,
  ) => IAutoMoviePerformanceReader | undefined,
): Output {
  const { source, time, by, corners, sites, velocities, held } = fracture;
  const { planes, end } = movement;
  const floor = planes?.[0];
  function refuse(axis: string, value: unknown, reason: string): Output {
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: null,
        errors: [movementFinding(occurrence, axis, value, reason)],
      },
    };
  }
  if (
    sites.length < 2 ||
    (velocities &&
    (held ||
    velocities.length !== sites.length))
  )
    return refuse("breaks.sites", sites.length, "Provide at least two sites and one velocity per moving piece when specified.");
  if (!held && (!floor || planes?.length !== 1 || floor.normal.x !== 0 ||
      floor.normal.z !== 0 || !(floor.normal.y >
        0) || (floor.restitution ??
        0) !== 0))
    return refuse("planes", planes, "Falling pieces need one level, non-bouncing floor.");
  const previous = solveMovement(request, occurrence, source, readPerformance);
  if (!previous.value.success) return previous;
  const bodies: Moved.IBody[] = [...previous.value.value.bodies];
  const whole = bodies.at(-1);
  if (!whole)
    return refuse("breaks.source", source.type, "The source has no body to fracture.");
  let start: number | undefined;
  if (typeof time === "number") start = time;
  else {
    const cue = by && by !== source
      ? solveMovement(request, occurrence, by, readPerformance)
      : previous;
    if (!cue.value.success) return cue;
    start =
      cue.value.value.bodies.at(-1)?.instants.find(({ name }) => name === time)?.time;
  }
  if (start === undefined || !Number.isFinite(start))
    return refuse("breaks.time", time, "The break needs a finite second or a performed cue.");
  if (
    (!held &&
    end === undefined) ||
    (end !== undefined &&
    !(end > start &&
    Number.isFinite(end)))
  )
    return refuse("end", end, "End the movement after the break.");
  const split = Fracture.partition(corners, sites);
  if (!split.success) return { type: "movement", occurrence, value: { success: false, value: null,
    errors: split.errors.map((error) => movementFinding(occurrence,
      error.path.replace("$input", "breaks"), error.value, error.reason)) } };
  const frame = whole.pose(start).root;
  const rotate = Rigid.prepareDirection(frame);
  for (const piece of split.value) {
    const instants = [{ name: "fracture", time: start }];
    if (held) {
      const body = rigidReader(undefined, start, end ?? start, instants, () =>
        structuredClone(frame),
      )!;
      bodies.push({ ...body, piece });
      continue;
    }
    let bottom: number = Infinity;
    const points = piece.mesh.positions;
    for (let i: number = 0; i < points.length; i += 3)
      bottom =
        Math.min(bottom, rotate({ x: points[i]!, y: points[i + 1]!, z: points[i + 2]! }).y);
    const { x, z } = velocities?.[piece.site] ?? { x: 0, z: 0 };
    const plan = prepareUpright(
      frame,
      { x, y: 0, z },
      floor!,
      start,
      end!,
      bottom,
    );
    if (!plan)
      return refuse("breaks.sites." + piece.site, bottom, "The piece needs a finite release above the floor.");
    instants.push(
      ...plan.instants.map(({ label, time }) => ({ name: label, time })),
    );
    const body = rigidReader(
      undefined,
      start,
      plan.end,
      instants,
      (t) => plan.at(t).transform,
      plan.at,
    )!;
    bodies.push({ ...body, piece });
  }
  const impact = start;
  const intact = whole.pose;
  const meshes = split.value;
  const firstPiece = previous.value.value.bodies.length;
  function layout(material: string | null): Moved.IFractureLayout {
    const relative = Rigid.prepareRelative(frame);
    const pieces = bodies.slice(firstPiece);
    const parts = meshes.map(
      (piece): IAutoMovieModelPart => ({
        id: `fracture-${piece.site}`,
        name: null,
        material,
        attachedBone: null,
        transform: null,
        geometry: { type: "mesh", mesh: piece.mesh },
      }),
    );
    // Physics supplies the stop cue. A clipped trajectory can end while still moving.
    const rests = pieces.map((body) =>
      held
        ? impact
        : (body.instants.find(({ name }) => name === "rest")?.time ?? null),
    );
    const settled = rests.reduce<number>(
      (last, time) => Math.max(last, time ?? Infinity),
      impact,
    );
    function placed(index: number, time: number): IAutoMovieModelPart {
      const { position: translation, rotation } = relative(
        pieces[index]!.root!(time),
      );
      return {
        ...parts[index]!,
        transform: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
      };
    }
    const stopped = rests.map((time, i) =>
      time === null ? null : placed(i, time),
    );
    const final = stopped.every((part) => part !== null) ? stopped : undefined;
    return {
      impact,
      parts,
      rests,
      at(time) {
        if (!Number.isFinite(time))
          throw new RangeError("A fracture sample needs a finite film second.");
        if (time < impact) return { root: intact(time).root, parts };
        if (final && time >= settled) return { root: frame, parts: final };
        return {
          root: frame,
          parts: rests.map((rest, i) =>
            rest !== null && time >= rest ? stopped[i]! : placed(i, time),
          ),
        };
      },
    };
  }
  return {
    type: "movement",
    occurrence,
    value: { success: true, value: { bodies, fracture: { layout } } },
  };
}
