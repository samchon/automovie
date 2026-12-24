import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedEvent,
  IAutoMovieStagedRelation,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ReadMotion } from "./ReadMotion";
import type { ReportFinding } from "./ReportFinding";

/**
 * Tell where each relation begins and ends: the origin of its first frame, and the
 * outward normal there when it joins two surfaces.
 *
 * A begin is read from the right and an end from the left, because the relation holds
 * on that side.
 *
 * @todo Place a frame on a loose part and one that a rule makes from others. Until then
 *   a relation whose first frame is of such a kind is refused.
 */
export function placeEvents(
  staging: IAutoMovieResolvedStaging,
  relations: readonly IAutoMovieStagedRelation[],
  numbers: Int32Array,
  events: readonly IAutoMovieStagedEvent[],
  read: ReadMotion,
  report: ReportFinding,
): readonly IAutoMovieStagedEvent[] {
  const surfaces: ReadonlySet<number> = new Set(staging.statements.flatMap(({ statement }, number) =>
    statement.type === "relation" && statement.meet === "surfaces" ? [numbers[number]!] : []));
  const refused: Set<number> = new Set();
  return events.map((event) => {
    if (event.relation < 0 || (event.kind !== "begin" && event.kind !== "end")) return event;
    const { a }: IAutoMovieStagedRelation = relations[event.relation]!;
    if (a.type !== "fixed") {
      if (!refused.has(event.relation))
        report({
          kind: "unsupported", segments: ["statements", numbers.indexOf(event.relation), "a"], value: null, expected: "A first frame on a link or in the world",
          reason: `The place where ${event.statement.path.join("/")} begins cannot be written yet, because its first frame is ${a.type === "loose" ? "on a loose part" : "made by a rule"}.`,
          fix: "Name a frame on a link first, or wait for a version that has it.",
        });
      refused.add(event.relation);
      return event;
    }
    const { bodies } = read({ second: event.second, side: event.kind === "begin" ? "right" : "left" });
    return { ...event, ...placeFrame(a, bodies, surfaces.has(event.relation)) };
  });
}

function placeFrame(
  { body, link, transform: { position, rotation } }: Extract<IAutoMovieResolvedFrame, { type: "fixed" }>,
  bodies: readonly IAutoMovieStagedSampleBody[],
  touches: boolean,
): Pick<IAutoMovieStagedEvent, "point" | "normal"> {
  const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  if (body < 0) return { point: position, normal: touches ? up : null };
  const sample: IAutoMovieStagedSampleBody = bodies[body]!;
  if (sample.type === "absent") return { point: null, normal: null };
  const at: number = 7 * link;
  const { frames } = sample;
  const origin: IAutoMovieVector3 = { x: frames[at]!, y: frames[at + 1]!, z: frames[at + 2]! };
  const turn: IAutoMovieQuaternion = { x: frames[at + 3]!, y: frames[at + 4]!, z: frames[at + 5]!, w: frames[at + 6]! };
  return {
    point: AutoMovieGeometryVector3.add(origin, AutoMovieGeometryQuaternion.rotateVector(turn, position)),
    normal: touches ? AutoMovieGeometryQuaternion.rotateVector(turn, up) : null,
  };
}
