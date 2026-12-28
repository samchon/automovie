import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import { prepareLines } from "../model-lines/prepareLines";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareAxisAngle } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";
import { poseFormedMesh } from "./poseFormedMesh";

/**
 * Prepare the poses of a model.
 *
 * Its parts and frames stand at rest, where each coordinate has its home. A pose moves them
 * by how far the stated coordinates are from there.
 */
export function poseModel(
  record: IModelRecord,
): (
  state: IAutoMovieModelReader.IState,
) => IModelPose {
  const model = record.model;
  const channels = new Set(record.statedRig?.channels?.map(({ id }) => id));
  const prepareDrawing = poseFormedMesh(channels);
  const lines = model.spans.length
    ? prepareLines(
        model.spans,
        model.parts,
        model.affordances,
        record.linePaths,
      )
    : undefined;
  const restLines: ILinePose | undefined = lines?.(
    (part) => part,
    (site) => site,
  );
  const rest: Map<string, IAutoMovieTransform> = new Map();
  const atRest: IModelPose = {
    parts: model.parts,
    affordances: model.affordances,
    part: (index) => model.parts[index]!,
    site: (index) => model.affordances[index]!,
    span: restLines?.span ?? missing,
    warnings: restLines?.warnings,
    joint: (id) => rest.get(id)!,
  };
  const order: Map<string, number> = new Map(
    record.joints.map((joint, k) => [joint.id, k]),
  );
  const steps = record.joints.map((joint) => {
    const frame: IAutoMovieTransform = joint.parent
      ? compose(rest.get(joint.parent)!, joint.rest)
      : joint.rest;
    rest.set(joint.id, frame);
    const turns = joint.axes.map((axis) => prepareAxisAngle(axis.direction));
    const parentIndex: number =
      joint.parent !== null ? (order.get(joint.parent) ?? -1) : -1;
    return { joint, frame, inverse: invertFrame(frame), turns, parentIndex };
  });
  return (state: IAutoMovieModelReader.IState): IModelPose => {
    if (
      !channels.size &&
      record.joints.every(({ id, axes }) => axes.every(({ home = 0 }, i) => state[id]![i] === home))
    )
      return atRest;
    /** How far each joint has moved from rest, solved with the joints above it when first asked. */
    const deltas: (IAutoMovieTransform | null | undefined)[] = new Array(steps.length);
    const jointFrames: (IAutoMovieTransform | undefined)[] = new Array(steps.length);
    const joint = (id: string): IAutoMovieTransform => {
      const k: number | undefined = order.get(id);
      if (k === undefined) return rest.get(id)!;
      let frame: IAutoMovieTransform | undefined = jointFrames[k];
      if (frame === undefined) {
        const delta: IAutoMovieTransform | null = deltaAt(k);
        frame = delta ? compose(delta, steps[k]!.frame) : steps[k]!.frame;
        jointFrames[k] = frame;
      }
      return frame;
    };
    const formed = channels.size ? new Map<IAutoMovieModelPart, IAutoMovieModelPart>() : undefined;
    let draw: ReturnType<typeof prepareDrawing> | undefined;
    // The tables of a pose with lines are read when they are asked, so its object is kept.
    if (lines) return Object.assign(lines(movePart, moveBase, moveSite), { joint });
    let parts: IAutoMovieModelPart[] | undefined;
    let affordances: IAutoMovieModelPlace[] | undefined;
    let sparseParts: (IAutoMovieModelPart | undefined)[] | undefined;
    let sparseSites: (IAutoMovieModelPlace | undefined)[] | undefined;
    const partAt = (index: number): IAutoMovieModelPart => {
      if (parts) return parts[index]!;
      sparseParts ??= new Array<IAutoMovieModelPart | undefined>(model.parts.length);
      let posed: IAutoMovieModelPart | undefined = sparseParts[index];
      if (posed === undefined) {
        posed = movePart(model.parts[index]!);
        sparseParts[index] = posed;
      }
      return posed;
    };
    const siteAt = (index: number): IAutoMovieModelPlace => {
      if (affordances) return affordances[index]!;
      sparseSites ??= new Array<IAutoMovieModelPlace | undefined>(model.affordances.length);
      let posed: IAutoMovieModelPlace | undefined = sparseSites[index];
      if (posed === undefined) {
        posed = moveSite(model.affordances[index]!);
        sparseSites[index] = posed;
      }
      return posed;
    };
    return {
      joint,
      part: partAt,
      site: siteAt,
      get parts(): IAutoMovieModelPart[] {
        if (!parts) {
          parts = model.parts.map((p, i) => sparseParts?.[i] ?? movePart(p));
          sparseParts = undefined;
        }
        return parts;
      },
      get affordances(): IAutoMovieModelPlace[] {
        if (!affordances) {
          affordances = model.affordances.map((s, i) => sparseSites?.[i] ?? moveSite(s));
          sparseSites = undefined;
        }
        return affordances;
      },
      span: missing,
    };

    function deltaAt(k: number): IAutoMovieTransform | null {
      const known: IAutoMovieTransform | null | undefined = deltas[k];
      if (known !== undefined) return known;
      const { joint: own, frame, inverse, turns, parentIndex } = steps[k]!;
      const parent: IAutoMovieTransform | null =
        parentIndex >= 0 ? deltaAt(parentIndex) : null;
      let value: IAutoMovieTransform | undefined;
      for (const [i, axis] of own.axes.entries()) {
        const coordinate: number = state[own.id]![i]! - (axis.home ?? 0);
        if (!coordinate) continue;
        value ??= parent ? compose(parent, frame) : frame;
        const offset: IAutoMovieTransform = identity();
        if (axis.unit === "deg") offset.rotation = turns[i]!(coordinate);
        else offset.translation = scale(axis.direction, coordinate);
        value = compose(value, offset);
      }
      const delta: IAutoMovieTransform | null = value
        ? compose(value, inverse)
        : parent;
      deltas[k] = delta;
      return delta;
    }

    function deltaOf(
      id: string | null | undefined,
    ): IAutoMovieTransform | null {
      if (id === null || id === undefined) return null;
      const k: number | undefined = order.get(id);
      return k === undefined ? null : deltaAt(k);
    }

    function movePart(part: IAutoMovieModelPart): IAutoMovieModelPart {
      const known = formed?.get(part);
      if (known) return known;
      const delta: IAutoMovieTransform | null = deltaOf(record.links[part.id]);
      const placed = delta
        ? { ...part, transform: compose(delta, part.transform ?? identity()) }
        : part;
      const { geometry } = part;
      if (!formed || geometry.type !== "mesh" || !geometry.mesh.targets?.length ||
        part.attachedBone !== null) return placed;
      // A question about the solids or a link needs no drawing coordinates.
      let drawing: IAutoMovieModelPart["geometry"] | undefined;
      const posed: IAutoMovieModelPart = {
        ...placed,
        get geometry() {
          draw ??= prepareDrawing(state);
          drawing ??= { type: "mesh", mesh: draw(geometry.mesh) };
          return drawing;
        },
      };
      formed.set(part, posed);
      return posed;
    }

    function moveSite(site: IAutoMovieModelPlace): IAutoMovieModelPlace {
      const delta = deltaOf(site.id);
      return delta
        ? { ...site, frame: compose(delta, site.frame) }
        : moveBase(site);
    }

    function moveBase(site: IAutoMovieModelPlace): IAutoMovieModelPlace {
      const delta = deltaOf(site.rides);
      return delta ? { ...site, frame: compose(delta, site.frame) } : site;
    }
  };

  function missing(): never {
    throw new RangeError(`Model ${model.id} has no lines`);
  }
}
