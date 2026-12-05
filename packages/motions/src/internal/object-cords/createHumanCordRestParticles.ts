import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanObject, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Sample a two-leg rest cord in world space between endpoints using projected gravity. */
export function createHumanCordRestParticles(
  id: string,
  { from, to }: IAutoMovieMotionHumanObject.ISpanEnds,
  length: number,
  links: number,
  gravity: IAutoMovieVector3,
): number[] {
  const chord: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
  const distance: number = Math.hypot(chord.x, chord.y, chord.z);
  const precision: number =
    Number.EPSILON *
    Math.max(
      Math.abs(from.x),
      Math.abs(from.y),
      Math.abs(from.z),
      Math.abs(to.x),
      Math.abs(to.y),
      Math.abs(to.z),
      length,
    );
  if (length <= 0 || distance <= 0 || distance - length > precision)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "span",
      value: id,
      reason: `the starting endpoints must leave a positive span no longer than its ${length} m rest length`,
      fix: "start with distinct endpoints within the declared cord length",
    });

  const fraction: number = Math.min(1, distance / length);
  const sag: number =
    (length / 2) * Math.sqrt((1 - fraction) * (1 + fraction));
  const axis: IAutoMovieVector3 = {
    x: chord.x / distance,
    y: chord.y / distance,
    z: chord.z / distance,
  };
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.prepareLerp(from, to)(0.5),
    AutoMovieEngineVector3.scale(sagDirection(axis, gravity), sag),
  );
  const leftLinks: number = Math.floor(links / 2);
  const rightLinks: number = links - leftLinks;
  const leftLerp: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(from, middle);
  const rightLerp: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(middle, to);
  const out: number[] = [from.x, from.y, from.z];
  for (let particle: number = 1; particle < links; ++particle) {
    const point: IAutoMovieVector3 =
      particle <= leftLinks
        ? leftLerp(particle / leftLinks)
        : rightLerp((particle - leftLinks) / rightLinks);
    out.push(point.x, point.y, point.z);
  }
  out.push(to.x, to.y, to.z);
  return out;
}

/**
 * Use projected gravity, or the least parallel basis axis when it vanishes.
 */
function sagDirection(
  chord: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
): IAutoMovieVector3 {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.normalize(gravity),
    chord,
  );
  if (AutoMovieEngineVector3.length(normal) > 0)
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(chord, normal),
    );
  const perpendicular: IAutoMovieVector3 =
    Math.abs(chord.x) <= Math.abs(chord.y) &&
    Math.abs(chord.x) <= Math.abs(chord.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(chord.y) <= Math.abs(chord.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(
      chord,
      AutoMovieEngineVector3.cross(perpendicular, chord),
    ),
  );
}
