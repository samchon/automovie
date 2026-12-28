import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ECHO_FLAT } from "./ECHO_FLAT";
import { ECHO_TOUCH } from "./ECHO_TOUCH";
import type { IEchoBeam } from "./IEchoBeam";
import type { IReflector } from "./IReflector";
import { boundBeam } from "./boundBeam";

/**
 * Visit the beams of a source over the faces of a room, each before the ones that go on from it.
 *
 * A beam goes on only to a face that some ray of it meets, through the part of the face that it
 * meets. So the work follows the orders of faces that a sound can take, which grow as a power of
 * the number of reflections, and not all orders that one can write, which grow as a power of the
 * number of faces. A face that gives nothing back ends every beam.
 *
 * @reference Heckbert and Hanrahan, "Beam tracing polygonal objects", SIGGRAPH 84.
 * @reference Funkhouser et al., "A beam tracing approach to acoustic modeling for
 *   interactive virtual environments", SIGGRAPH 98: beams from the image sources of a room
 * @param order Most faces that a sound meets.
 */
export function visitEchoBeams(
  faces: readonly IReflector[],
  source: IAutoMovieVector3,
  order: number,
  visit: (beam: IEchoBeam) => void,
): void {
  if (order < 1) return;
  const mirrors: readonly IReflector[] = faces.filter(({ answers }): boolean => answers)
    .reverse();
  const waiting: IWaiting[] = mirrors.map((face): IWaiting =>
    ({ face, from: source, before: null, opening: face.corners, met: 1 }));
  for (let next: IWaiting | undefined = waiting.pop(); next; next = waiting.pop()) {
    const { face, from, before, opening, met }: IWaiting = next;
    const depth: number = face.depth(from);
    if (depth <= ECHO_TOUCH) continue;
    const image: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      from,
      face.normal,
      -2 * depth,
    );
    const sides: ReturnType<typeof boundBeam> = boundBeam(face, image, opening);
    const beam: IEchoBeam = {
      face,
      image,
      before,
      reaches: (place): boolean => sides.every((inside): boolean => inside(place) >= -ECHO_FLAT),
    };
    visit(beam);
    if (met === order) continue;
    for (const mirror of mirrors) {
      if (mirror === face) continue;
      let part: readonly IAutoMovieVector3[] = mirror.corners;
      for (const inside of sides) part = cut(part, inside);
      if (part.length)
        waiting.push({ face: mirror, from: image, before: beam, opening: part, met: met + 1 });
    }
  }
}

/** A face that a beam goes on to. */
interface IWaiting {
  readonly face: IReflector;

  /** The image from which the beam comes. */
  readonly from: IAutoMovieVector3;

  readonly before: IEchoBeam | null;

  /** The part of the face that the beam meets. */
  readonly opening: readonly IAutoMovieVector3[];

  /** Faces that a sound has met with this one. */
  readonly met: number;
}

/** Keep the part of an outline on the inner side of a plane, by Sutherland and Hodgman. */
function cut(
  outline: readonly IAutoMovieVector3[],
  inside: (place: IAutoMovieVector3) => number,
): readonly IAutoMovieVector3[] {
  const count: number = outline.length;
  if (count === 0) return outline;
  const depths: Float64Array = new Float64Array(count);
  let allInside: boolean = true;
  for (let i: number = 0; i < count; ++i) {
    const d: number = inside(outline[i]!) + ECHO_FLAT;
    depths[i] = d;
    if (d < 0) allInside = false;
  }
  if (allInside) return outline;
  const kept: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < count; ++index) {
    const corner: IAutoMovieVector3 = outline[index]!;
    const next: number = index + 1 === count ? 0 : index + 1;
    const here: number = depths[index]!;
    const there: number = depths[next]!;
    if (here >= 0) kept.push(corner);
    if (here >= 0 !== there >= 0) {
      const to: IAutoMovieVector3 = outline[next]!;
      const share: number = here / (here - there);
      kept.push({
        x: corner.x + (to.x - corner.x) * share,
        y: corner.y + (to.y - corner.y) * share,
        z: corner.z + (to.z - corner.z) * share,
      });
    }
  }
  return kept;
}
