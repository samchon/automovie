import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { distance } from "../vectors/vector3";
import type { IFinishRuler } from "./IFinishRuler";
import { arcSpine } from "./arcSpine";
import { bentPoints } from "./bentPoints";
import { finishRuler } from "./finishRuler";
import { sectionRings } from "./sectionRings";

const WHOLE = [1, 1] as const;

/** Sections along a bent line of the body's cell. */
export function finishSwept(
  { spine: line, stations }: IAutoMovieModelDrawingFinish.ISwept,
  ruler: IFinishRuler,
): IAutoMovieMesh {
  const { unit } = ruler;
  let known: IAutoMovieModelDrawingFinish.ISection | undefined;
  const sections = stations.map(({ section, scale = WHOLE }) => {
    known = section ?? known;
    if (!known) throw new RangeError("The first station needs a section.");
    return {
      section: known,
      scale: typeof scale === "number" ? [scale, scale] as const : scale,
    };
  });
  if (!sections.length) throw new RangeError("A swept form needs a station.");
  const rings = sectionRings(
    sections,
    "z",
    finishRuler({ x: unit, y: unit, z: unit }, unit),
  );
  const spine = line.type === "arc"
    ? arcSpine(line, ruler)
    : lineSpine(line, ruler);
  const length: number = spine.points.reduce((sum, point, k) =>
    k === 0 ? 0 : sum + distance(spine.points[k - 1]!, point), 0);
  if (length <= 0)
    throw new RangeError("The points of a line stand in one place.");
  return modelDrawingMesh({
    type: "sweep",
    sweep: {
      spine,
      stations: stations.map(({ at }, k) => {
        const [share, units] = typeof at === "number" ? [at, 0] : at;
        return {
          at: Math.min(1, Math.max(0, share + (units * unit) / length)),
          section: { type: "polygon", points: [...rings[k]!] },
        };
      }),
    },
  });
}

function lineSpine(
  { points: stated, first, bend, smooth }: IAutoMovieModelDrawingFinish.ILine,
  ruler: IFinishRuler,
): ReturnType<typeof arcSpine> {
  if (smooth && bend !== undefined)
    throw new RangeError("A smooth line has no turns that a radius could round.");
  const points: IAutoMovieVector3[] = stated.map(([x, y, z]) =>
    ({ x: ruler.across(x, "x"), y: ruler.across(y, "y"), z: ruler.across(z, "z") }));
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0, [first]: 1 };
  if (smooth) return { points, normal, tangents: smooth };
  return {
    points: bend === undefined ? points : bentPoints(points, bend * ruler.unit),
    normal,
    corners: "mitred",
  };
}
