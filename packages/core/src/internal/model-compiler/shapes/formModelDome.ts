import type {
  IAutoMovieModelShapeDome,
  IAutoMovieVector3,
} from "@automovie/interface";

import { faceNormal } from "../../mesh-building/faceNormal";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { ANGULAR } from "./ANGULAR";
import { divideModelCircle } from "./divideModelCircle";
import type { IModelArc } from "./IModelArc";

/**
 * The convex cells of a wall between two ellipsoids, by band and then by sector.
 *
 * Latitude and longitude bound it as the three angles of `makeSphere` of CadQuery
 * `037c089` (`cadquery/occ_impl/shapes.py`) bound OCCT's sphere, and its corners
 * stand at equal steps of both, as in `ellipsoid` of OpenJSCAD `4375468d31`
 * (`primitives/ellipsoid.js`). Faces that touch the ellipsoid have their corners
 * farther out by the cosine of half a step in each direction, as
 * `RegularPolygon` of build123d `fce780c8c0` (`src/build123d/objects_sketch.py`)
 * turns an apothem into a radius. None of these sources measures the wall of an
 * oval at its thinnest place; that rule keeps the delivered helmets.
 *
 * @throws {Error} If a size, a band or the arc is invalid, or the wall leaves no
 *   hollow.
 */
export function formModelDome(shape: IAutoMovieModelShapeDome): IModelSolid[] {
  const { radii, wall, latitude, latitudes } = shape;
  for (const radius of [radii.x, radii.y, radii.z])
    if (!(radius > 0 && radius < Infinity))
      throw new Error(`its radius of ${radius} is no positive length`);
  if (!Number.isInteger(latitudes) || latitudes < 1)
    throw new Error(`its ${latitudes} latitudes are no positive whole number`);
  if (!(latitude.from >= -90 && latitude.to <= 90 && latitude.to > latitude.from))
    throw new Error(
      `its band from ${latitude.from} to ${latitude.to} degrees is none of a sphere`,
    );
  const rise: number = ((latitude.to - latitude.from) / latitudes) * DEG2RAD;
  const { angles, step, full }: IModelArc = divideModelCircle(
    shape.arc,
    shape.longitudes,
  );
  const up: number = shape.touch === "face" ? 1 / Math.cos(rise / 2) : 1;
  const out: number = shape.touch === "face" ? up / Math.cos(step / 2) : 1;
  const at = (band: number, angle: number): IAutoMovieVector3 => {
    const polar: number = latitude.from * DEG2RAD + band * rise;
    const ring: number = isPole(polar) ? 0 : Math.cos(polar) * out;
    return {
      x: radii.x * ring * Math.cos(angle),
      y: radii.y * up * Math.sin(polar),
      z: radii.z * ring * Math.sin(angle),
    };
  };
  /** A face's corners in order; a pole stands once. */
  const face = (band: number, angle: number, next: number): IAutoMovieVector3[] => {
    const corners: IAutoMovieVector3[] = [];
    for (const [k, a] of [
      [band, angle],
      [band, next],
      [band + 1, next],
      [band + 1, angle],
    ] as const) {
      const corner: IAutoMovieVector3 = at(k, a);
      const last: IAutoMovieVector3 | undefined = corners.at(-1);
      if (corner.x !== 0 || corner.z !== 0 || last?.y !== corner.y)
        corners.push(corner);
    }
    return corners;
  };
  const share: number = 1 - wall / gauge();
  if (!(wall > 0 && share > 0))
    throw new Error(`its wall of ${wall} leaves no hollow inside it`);
  const solids: IModelSolid[] = [];
  for (let band: number = 0; band < latitudes; ++band)
    for (let k: number = 0; k < shape.longitudes; ++k) {
      const outer: IAutoMovieVector3[] = face(
        band,
        angles[k]!,
        angles[full ? (k + 1) % angles.length : k + 1]!,
      );
      solids.push(
        createModelCell([
          ...outer,
          ...outer.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
            scale(point, share),
          ),
        ]),
      );
    }
  return solids;

  /**
   * The nearest face to the centre over the whole ellipsoid at these steps, so
   * that the courses of one helmet share one inner surface.
   */
  function gauge(): number {
    const below: number = Math.floor(
      ((latitude.from + 90) * DEG2RAD + ANGULAR) / rise,
    );
    const above: number = Math.floor(
      ((90 - latitude.from) * DEG2RAD + ANGULAR) / rise,
    );
    const round: number = Math.ceil((2 * Math.PI - ANGULAR) / step);
    let least: number = Infinity;
    for (let band: number = -below; band < above; ++band)
      for (let k: number = 0; k < round; ++k) {
        const corners: IAutoMovieVector3[] = face(
          band,
          angles[0]! + k * step,
          angles[0]! + (k + 1) * step,
        );
        least = Math.min(
          least,
          Math.abs(dot(faceNormal(corners, 0), corners[0]!)),
        );
      }
    return least;
  }
}

/** Whether a latitude is a pole within OCCT's `Precision::Angular`. */
function isPole(polar: number): boolean {
  return Math.PI / 2 - Math.abs(polar) <= ANGULAR;
}
