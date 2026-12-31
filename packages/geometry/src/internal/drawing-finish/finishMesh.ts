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
  const meshes: IAutoMovieMesh[] = [];
  collectFinish(finish, cell, metres, meshes);
  return meshes.length === 1 ? meshes[0]! : mergeMeshes(meshes);
}

function collectFinish(
  finish: IAutoMovieModelDrawingFinish,
  cell: IFinishCell,
  metres: number,
  out: IAutoMovieMesh[],
): void {
  if (!finish.bodies.length) throw new RangeError("A finish needs a body.");
  const whole: IFinishRuler = finishRuler(
    cell.half,
    finish.unit === undefined ? metres : finishUnit(finish.unit, cell),
  );
  let work: number = 0;
  const first = out.length;
  for (const body of finish.bodies) {
    if (body.enabled === 0) continue;
    if (body.enabled !== undefined && body.enabled !== 1)
      throw new RangeError("A finish body condition must give 0 or 1.");
    const { form, size = {}, at = {}, turn, repeat } = body;
    const half: IAutoMovieVector3 = vector((axis) => whole.across(size[axis] ?? 1, axis));
    if (half.x <= 0 || half.y <= 0 || half.z <= 0)
      throw new RangeError("A body needs a positive size along every axis.");
    const offset: IAutoMovieVector3 = vector((axis) => whole.across(at[axis] ?? 0, axis));
    // A turned body has left the frame that the part's shape is told in.
    const { shape, wall } = turn ? {} as Partial<IFinishCell> : cell;
    const childCell: IFinishCell = {
      half,
      middle: add(cell.middle, offset),
      ...(shape && { shape }),
      ...(wall !== undefined && { wall }),
    };
    const leaves: IAutoMovieMesh[] = [];
    if (form.type === "finish") collectFinish(form, childCell, whole.unit, leaves);
    else leaves.push(drawLeaf(form, childCell, whole.unit));
    const count: number = repeat?.count ?? 1;
    if (!Number.isSafeInteger(count) || count < 1)
      throw new RangeError("A repeat needs a whole positive count.");
    let vertices: number = 0;
    let indices: number = 0;
    for (const leaf of leaves) {
      vertices += leaf.positions.length / 3;
      indices += leaf.indices?.length ?? 0;
    }
    work += count * Math.max(vertices, indices / 6);
    if (work > CREATE_CONSTRUCTION_PROFILE_GRID_CELLS)
      throw new RangeError(`Drawing work budget exceeded (${work} cells, maximum ${CREATE_CONSTRUCTION_PROFILE_GRID_CELLS}).`);
    if (!turn && !repeat && Object.keys(at).length === 0) {
      for (const leaf of leaves) out.push(leaf);
      continue;
    }
    const own: IAutoMovieQuaternion = turnXYZ(turn ?? {});
    if (repeat?.type === "round") {
      const about = prepareAxisAngle(vector((axis) => axis === (repeat.axis ?? "y") ? 1 : 0));
      for (let k: number = 0; k < count; ++k) {
        const round: IAutoMovieQuaternion = about((repeat.from ?? 0) + (360 * k) / count);
        const transform = { rotation: multiply(round, own), translation: rotateVector(round, offset) };
        for (const leaf of leaves) out.push(transformMesh(leaf, transform));
      }
      continue;
    }
    const step: IAutoMovieVector3 = vector((axis) => whole.across(repeat?.step[axis] ?? 0, axis));
    for (let k: number = 0; k < count; ++k) {
      const transform = { rotation: own, translation: add(offset, scale(step, k)) };
      for (const leaf of leaves) out.push(transformMesh(leaf, transform));
    }
  }
  if (out.length === first) throw new RangeError("A finish needs an enabled body.");
}

type Axis = IAutoMovieModelDrawingFinish.Axis;

function vector(read: (axis: Axis) => number): IAutoMovieVector3 {
  return { x: read("x"), y: read("y"), z: read("z") };
}

function drawLeaf(
  form: Exclude<IAutoMovieModelDrawingFinish.IForm, IAutoMovieModelDrawingFinish>,
  cell: IFinishCell,
  metres: number,
): IAutoMovieMesh {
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
