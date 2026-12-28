import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFigureParts } from "../model/IHumanFigureParts";
import type { IFaceFrame } from "./IFaceFrame";

/**
 * Find what the marks of a face are measured from on the drawn head of a person.
 *
 * The eyes stand where the eyes of the person turn. The nose and the mouth stand where their
 * directions from the middle of the head leave it. A person without measured eyes, or a head
 * that a direction does not leave, has them at the usual shares of the head.
 *
 * @param head The drawn head, in its own frame.
 * @param eyes Centres of the eyes in the same frame, or `null` where they are not measured.
 */
export function frameFace(
  head: IAutoMovieMesh,
  eyes: IFaceFrame["eyes"] | null,
  sites: IHumanFigureParts["sites"],
): IFaceFrame {
  const [x, y, z]: readonly (readonly [number, number])[] = [0, 1, 2].map((axis): readonly [number, number] => {
    let [least, most]: [number, number] = [Infinity, -Infinity];
    for (let i: number = axis; i < head.positions.length; i += 3) {
      least = Math.min(least, head.positions[i]!);
      most = Math.max(most, head.positions[i]!);
    }
    return [least, most];
  });
  const size: IAutoMovieVector3 = { x: x![1] - x![0], y: y![1] - y![0], z: z![1] - z![0] };
  const middle: IAutoMovieVector3 = {
    x: (x![0] + x![1]) / 2, y: (y![0] + y![1]) / 2, z: (z![0] + z![1]) / 2,
  };
  const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(head);
  return {
    size,
    eyes: eyes ?? { left: usual(EYE.aside, EYE.up), right: usual(-EYE.aside, EYE.up) },
    turning: eyes !== null,
    nose: leave(sites.nose) ?? usual(0, NOSE),
    mouth: leave(sites.mouth) ?? usual(0, MOUTH),
  };

  function usual(aside: number, up: number): IAutoMovieVector3 {
    return { x: middle.x + aside * size.x, y: middle.y + up * size.y, z: middle.z };
  }

  /** The farthest place of the head in a direction from its middle. */
  function leave(direction: IAutoMovieVector3): IAutoMovieVector3 | null {
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(direction);
    const far: number = size.x + size.y + size.z;
    const from: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(middle, way, far);
    const travel: number | null = caster.nearest([from.x, from.y, from.z], [-way.x, -way.y, -way.z], far);
    return travel === null ? null : AutoMovieGeometryVector3.addScaled(middle, way, far - travel);
  }
}

/**
 * Usual places from the middle of the head, as shares of its breadth and height.
 *
 * Own: a convention of the drawing that was measured on nobody.
 */
const EYE = { aside: 0.235, up: 0.115 } as const;
const NOSE: number = -0.045;
const MOUTH: number = -0.235;
