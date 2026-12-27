import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import {
  multiply,
  prepareAxisAngle,
  rotateVector,
  turnXYZ,
} from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import type { IFinishCell } from "./IFinishCell";
import type { IFinishRuler } from "./IFinishRuler";
import { finishBlock } from "./finishBlock";
import { finishCoil } from "./finishCoil";
import { finishDrawn } from "./finishDrawn";
import { finishEdge } from "./finishEdge";
import { finishRecessed } from "./finishRecessed";
import { finishRuler } from "./finishRuler";
import { finishSwept } from "./finishSwept";
import { finishTurned } from "./finishTurned";
import { finishUnit } from "./finishUnit";

/**
 * Draw a finish about the middle of its cell.
 *
 * @param metres One unit of the finish around this one.
 */
export function finishMesh(
  finish: IAutoMovieModelDrawingFinish,
  cell: IFinishCell,
  metres: number = 1,
): IAutoMovieMesh {
  if (!finish.bodies.length) throw new RangeError("A finish needs a body.");
  const whole: IFinishRuler = finishRuler(
    cell.half,
    finish.unit === undefined ? metres : finishUnit(finish.unit, cell),
  );
  let work: number = 0;
  const meshes: IAutoMovieMesh[] = finish.bodies.flatMap((
    { form, size = {}, at = {}, turn, repeat },
  ): IAutoMovieMesh[] => {
    const half: IAutoMovieVector3 = vector((axis) => whole.across(size[axis] ?? 1, axis));
    if (half.x <= 0 || half.y <= 0 || half.z <= 0)
      throw new RangeError("A body needs a positive size along every axis.");
    const offset: IAutoMovieVector3 = vector((axis) => whole.across(at[axis] ?? 0, axis));
    // A turned body has left the frame that the part's shape is told in.
    const { shape, wall } = turn ? {} as Partial<IFinishCell> : cell;
    const mesh: IAutoMovieMesh = draw(form, {
      half, middle: add(cell.middle, offset), ...(shape && { shape }), ...(wall !== undefined && { wall }),
    }, whole.unit);
    const count: number = repeat?.count ?? 1;
    if (!Number.isSafeInteger(count) || count < 1)
      throw new RangeError("A repeat needs a whole positive count.");
    work += count * Math.max(mesh.positions.length / 3, (mesh.indices?.length ?? 0) / 6);
    if (work > CREATE_CONSTRUCTION_PROFILE_GRID_CELLS)
      throw new RangeError(`Drawing work budget exceeded (${work} cells, maximum ${CREATE_CONSTRUCTION_PROFILE_GRID_CELLS}).`);
    if (!turn && !repeat && Object.keys(at).length === 0) return [mesh];
    const own: IAutoMovieQuaternion = turnXYZ(turn ?? {});
    if (repeat?.type === "round") {
      const about = prepareAxisAngle(vector((axis) => axis === (repeat.axis ?? "y") ? 1 : 0));
      return Array.from({ length: count }, (_, k): IAutoMovieMesh => {
        const round: IAutoMovieQuaternion = about((repeat.from ?? 0) + (360 * k) / count);
        return transformMesh(mesh, { rotation: multiply(round, own), translation: rotateVector(round, offset) });
      });
    }
    const step: IAutoMovieVector3 = vector((axis) => whole.across(repeat?.step[axis] ?? 0, axis));
    return Array.from({ length: count }, (_, k): IAutoMovieMesh =>
      transformMesh(mesh, { rotation: own, translation: add(offset, scale(step, k)) }));
  });
  return meshes.length === 1 ? meshes[0]! : mergeMeshes(meshes);
}

type Axis = IAutoMovieModelDrawingFinish.Axis;

function vector(read: (axis: Axis) => number): IAutoMovieVector3 {
  return { x: read("x"), y: read("y"), z: read("z") };
}

function draw(
  form: IAutoMovieModelDrawingFinish.IForm,
  cell: IFinishCell,
  metres: number,
): IAutoMovieMesh {
  if (form.type === "finish") return finishMesh(form, cell, metres);
  const ruler: IFinishRuler = finishRuler(
    cell.half,
    form.unit === undefined ? metres : finishUnit(form.unit, cell),
  );
  switch (form.type) {
    case "turned":
      return finishTurned(form, ruler, cell);
    case "drawn":
      return finishDrawn(form, ruler, cell);
    case "swept":
      return finishSwept(form, ruler);
    case "block":
      return finishBlock(form, ruler);
    case "coil":
      return finishCoil(form, ruler);
    case "recessed":
      return finishRecessed(form, ruler);
    case "edge":
      return finishEdge(form, ruler, cell);
    default:
      throw new RangeError("Unsupported form of a finish.");
  }
}
