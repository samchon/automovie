import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanLoftBodies } from "./IHumanLoftBodies";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

/**
 * Prepare the map from the drawn body to the build of one person.
 *
 * The two bodies of the same sex whose bulk lies on either side of the person's
 * are mixed at every mark. A person beyond the slightest or the stoutest body
 * takes that body, and the girths do the rest. One spline with continuous
 * curvature moves everything between the marks.
 *
 * @param move Way of a drawn point to where the map starts.
 * @returns The new place of a point that `move` has moved. A preset without
 *   bodies keeps every point.
 */
export function prepareHumanBodyField(
  { parts, joints, bodies, girths = [] }: Pick<IHumanLoftPreset, "parts" | "joints" | "bodies" | "girths">,
  measures: IAutoMovieHumanBodyMeasures,
  sex: IHumanLoftBodies.IBody["sex"],
  move: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (point) => point,
): (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const own: IHumanLoftBodies.IBody[] =
    bodies?.list.filter((body) => body.sex === sex).sort((a, b) => a.bulk - b.bulk) ?? [];
  if (!bodies || !own.length) return (point) => point;
  const bulk: number = girths.reduce(
    (sum, girth) => (girth.type === "tape" ? sum + measures[girth.measure] : sum), 0) / measures.stature;
  const above: IHumanLoftBodies.IBody = own.find((body) => body.bulk >= bulk) ?? own.at(-1)!;
  const below: IHumanLoftBodies.IBody = own.filter((body) => body.bulk <= bulk).at(-1) ?? own[0]!;
  if (!above.moves && !below.moves) return (point) => point;
  const share: number = above === below ? 0 : (bulk - below.bulk) / (above.bulk - below.bulk);

  const placed: Map<string, ReturnType<typeof placeHumanLoftPart>["rows"]> = new Map();
  const source: AutoMovieVector3Tuple[] = [];
  const target: AutoMovieVector3Tuple[] = [];
  bodies.marks.forEach(([name, sketch, point], i) => {
    const rows: ReturnType<typeof placeHumanLoftPart>["rows"] =
      placed.get(name) ?? placeHumanLoftPart(parts[name]!, joints).rows;
    placed.set(name, rows);
    const drawn: AutoMovieVector3Tuple = rows[sketch]![point]!;
    const from: AutoMovieVector3Tuple = move(drawn);
    source.push(V.scale(from, METRES));
    target.push(V.scale(V.combine([
      [1, from], [1 - share, below.moves?.[i] ?? NONE], [share, above.moves?.[i] ?? NONE],
    ]), METRES));
    if (drawn[0] === 0) return;
    source.push(reflect(source.at(-1)!));
    target.push(reflect(target.at(-1)!));
  });
  const { map } = prepareHumanThinPlateSpline(source, target, 3);
  return (point) => {
    const [x, y, z] = map(V.scale(point, METRES), [0, 0, 0]);
    return [x! / METRES, y! / METRES, z! / METRES];
  };
}

/** Millimetres to the third power would leave the spline's system badly scaled. */
const METRES: number = 0.001;

const NONE: AutoMovieVector3Tuple = [0, 0, 0];

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-x, y, z];
}
