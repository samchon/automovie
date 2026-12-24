import { AutoMovieGeometryGroundImprint as Imprint } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionCycle,
  IAutoMovieMotionError,
  IAutoMovieMotionImprint,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { movementFinding } from "./movementFinding";
import type { strideCycle } from "./strideCycle";

/** Bind grid-aligned offsets around the nearest lattice point to the press. */
export function prepareImprint(
  occurrence: IAutoMovieMotionOccurrence,
  displacement: Context.IData<IAutoMovieMotionImprint>,
  moved: IAutoMovieMotionMoved,
): IAutoMovieMotionMovementOutput["value"] {
  const { source, material } = displacement;
  const body = moved.bodies.at(-1);
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  let level: number | undefined;
  if (source.type === "legged" && source.ground?.type === "plane")
    level = source.ground.height;
  if (source.type === "vehicle") {
    const guide = source.guide;
    if (guide.surface?.type === "plane") level = guide.surface.height;
    else if (!guide.surface && guide.type === "trajectory") {
      const path = guide.trajectory;
      if (path.kind === "timed") {
        const first: number = path.samples[0]?.y ?? 0;
        if (path.samples.every((point) => (point.y ?? 0) === first))
          level = first;
      } else if (path.legs.every((leg) => !leg.rise)) level = 0;
    }
  }
  if (level === undefined || !body)
    return { success: false, value: null, errors: [movementFinding(occurrence,
      "displacement.source", source.type, "A press needs a placed foot or wheel on a level support.", "service")] };
  const stride = body.cycles.find((
    cycle: IAutoMovieMotionCycle,
  ): cycle is ReturnType<typeof strideCycle> =>
    cycle.name === "stride" && "stances" in cycle);
  const contacts: Imprint.IContact[] = [];
  const { spacing } = material;
  let previous: number = -1;
  for (const [index, press] of displacement.contacts.entries()) {
    const axis: string = "displacement.contacts." + index;
    let id: string;
    let start: number;
    let end: number;
    if ("stance" in press) {
      const stance = stride?.stances[press.stance];
      if (
        !stance ||
        !Number.isSafeInteger(press.stance) ||
        press.stance <= previous
      ) {
        errors.push(
          movementFinding(
            occurrence,
            axis + ".stance",
            press.stance,
            "Select an existing stance after the previous selected stance.",
          ),
        );
        continue;
      }
      previous = press.stance;
      ({ start, end, effector: id } = stance);
    } else {
      ({ start, end, wheel: id } = press);
      if (
        source.type !== "vehicle" ||
        !body.cycles.some((cycle) => cycle.name === id)
      ) {
        errors.push(
          movementFinding(
            occurrence,
            axis + ".wheel",
            id,
            "Select a rolling wheel's spin link.",
          ),
        );
        continue;
      }
      if (!(start >= body.start && start < end && end <= body.end)) {
        errors.push(
          movementFinding(
            occurrence,
            axis,
            press,
            "Place the section within the driving interval.",
          ),
        );
        continue;
      }
    }
    if (
      !(press.load > 0 &&
      material.compliance > 0 &&
      material.depth > 0 &&
      spacing > 0)
    ) {
      contacts.push({
        start,
        end,
        load: press.load,
        outline: () => press.outline,
      });
      continue;
    }
    const position = body.frame(
      "stance" in press ? "effector" : "link",
      id,
      start,
    )?.position;
    if (!position) {
      errors.push(
        movementFinding(
          occurrence,
          axis,
          id,
          "The contact needs a placed frame.",
          "participant",
        ),
      );
      continue;
    }
    const x: number = Math.round(position.x / spacing);
    const z: number = Math.round(position.z / spacing);
    contacts.push({ start, end, load: press.load, outline: () => {
      const outline: IAutoMovieVector3[] = [];
      for (const point of press.outline) {
        const i: number = Math.round(point.x / spacing);
        const j: number = Math.round(point.z / spacing);
        // A lattice translation preserves every authored width and join.
        // Preserve malformed offsets for the geometry diagnostic.
        if (i * spacing !== point.x || j * spacing !== point.z)
          return press.outline;
        outline.push({ x: (x + i) * spacing, y: 0, z: (z + j) * spacing });
      }
      return outline;
    } });
  }
  if (errors.length) return { success: false, value: null, errors };
  const field = Imprint.field({ level, material, contacts });
  if (!field.success) return { success: false, value: null, errors: field.errors.map((
    error,
  ) => {
    const axis: string = error.path.replace(/^\$input/, "displacement");
    const segments = [...occurrence.path, ...axis.split(/[.[\]]+/).filter(Boolean)
      .map((part) => /^\d+$/.test(part) ? Number(part) : part)];
    return { ...error, axis, path: segments.join("."), segments,
      iterations: occurrence.iterations, sources: [] };
  }) };
  return { success: true, value: { ...moved, surface: field.value } };
}
