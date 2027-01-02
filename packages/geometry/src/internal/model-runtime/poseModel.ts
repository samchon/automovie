import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import { prepareLines } from "../model-lines/prepareLines";
import { prepareFormedSolids } from "../part-model/prepareFormedSolids";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply, normalize, prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import type { IIndexedPose } from "./IIndexedPose";
import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";
import { poseFormedMesh } from "./poseFormedMesh";

/** Extend the index only as far as each lookup needs, retaining the first occurrence. */
function indexById(rows: readonly { readonly id: string }[]): (id: string) => number {
  let indices: Map<string, number> | undefined;
  let next: number = 0;
  return (id: string): number => {
    const known = indices?.get(id);
    if (known !== undefined) return known;
    indices ??= new Map();
    while (next < rows.length) {
      const key = rows[next]!.id;
      const index = next++;
      if (!indices.has(key)) indices.set(key, index);
      if (key === id) return index;
    }
    return -1;
  };
}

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
) => IIndexedPose {
  const model = record.model;
  // These addresses and frames belong to this publication. A later pose
  // changes neither. A query that reads only coordinates needs no table.
  let inverse: (IAutoMovieTransform | undefined)[] | undefined;
  const pointIndex: NonNullable<IIndexedPose["pointIndex"]> = {
    part: indexById(model.parts),
    site: indexById(model.affordances),
    inverse: (index) => {
      inverse ??= new Array(model.parts.length);
      return (inverse[index] ??= invertFrame(model.parts[index]!.transform ?? identity()));
    },
  };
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
  const homes: ReadonlyMap<string, number> = new Map(
    record.statedRig?.channels?.map((channel) => [channel.id, channel.rest]),
  );
  const shape: ReturnType<typeof prepareFormedSolids> = prepareFormedSolids(
    record.solids,
    record.forms,
    {
      // The model's own frame carries what no joint does.
      link: (id) => rest.get(id) ?? null,
      channel: (id) => homes.get(id)!,
    },
  );
  const atRest: IIndexedPose = {
    pointIndex,
    solids: (index, issues) =>
      shape(model.parts[index]!.id, (id) => homes.get(id)!, issues),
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
    const parentIndex: number =
      joint.parent !== null ? (order.get(joint.parent) ?? -1) : -1;
    return {
      joint,
      frame,
      inverse: undefined as IAutoMovieTransform | undefined,
      turns: undefined as
        | (ReturnType<typeof prepareAxisAngle> | undefined)[]
        | undefined,
      parentIndex,
    };
  });
  return (state: IAutoMovieModelReader.IState): IIndexedPose => {
    if (!channels.size) {
      let allAtRest: boolean = true;
      for (let j: number = 0; j < record.joints.length && allAtRest; ++j) {
        const joint = record.joints[j]!;
        const row: readonly number[] = state[joint.id]!;
        const axes = joint.axes;
        for (let a: number = 0; a < axes.length; ++a) {
          const home: number = axes[a]!.home ?? 0;
          if (row[a] !== home) {
            allAtRest = false;
            break;
          }
        }
      }
      if (allAtRest) return atRest;
    }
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
    const solids: IModelPose["solids"] = (index, issues) =>
      shape(model.parts[index]!.id, (id) => state[id]![0]!, issues);
    // Lines resolve physical carriers and working frames separately.
    if (lines)
      return Object.assign(lines(movePart, moveBase, moveSite), { joint, solids, pointIndex });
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
      solids,
      pointIndex,
      physicalSite: (index) => moveBase(model.affordances[index]!),
      part: partAt,
      site: siteAt,
      get parts(): IAutoMovieModelPart[] {
        if (!parts) {
          parts = new Array<IAutoMovieModelPart>(model.parts.length);
          for (let i: number = 0; i < model.parts.length; ++i)
            parts[i] = sparseParts?.[i] ?? movePart(model.parts[i]!);
          sparseParts = undefined;
        }
        return parts;
      },
      get affordances(): IAutoMovieModelPlace[] {
        if (!affordances) {
          affordances = new Array<IAutoMovieModelPlace>(model.affordances.length);
          for (let i: number = 0; i < model.affordances.length; ++i)
            affordances[i] = sparseSites?.[i] ?? moveSite(model.affordances[i]!);
          sparseSites = undefined;
        }
        return affordances;
      },
      span: missing,
    };

    function deltaAt(k: number): IAutoMovieTransform | null {
      const known: IAutoMovieTransform | null | undefined = deltas[k];
      if (known !== undefined) return known;
      const step = steps[k]!;
      const { joint: own, frame, parentIndex } = step;
      const parent: IAutoMovieTransform | null =
        parentIndex >= 0 ? deltaAt(parentIndex) : null;
      let value: IAutoMovieTransform | undefined;
      const row: readonly number[] = state[own.id]!;
      const axes = own.axes;
      for (let i: number = 0; i < axes.length; ++i) {
        const axis = axes[i]!;
        const coordinate: number = row[i]! - (axis.home ?? 0);
        if (!coordinate) continue;
        value ??= parent ? compose(parent, frame) : frame;
        if (axis.unit === "deg") {
          step.turns ??= new Array(axes.length);
          const turns = step.turns;
          turns[i] ??= prepareAxisAngle(axis.direction);
          const turn = turns[i]!;
          value = {
            translation: {
              x: value.translation.x + 0,
              y: value.translation.y + 0,
              z: value.translation.z + 0,
            },
            rotation: normalize(multiply(value.rotation, turn(coordinate))),
            scale: { x: 1, y: 1, z: 1 },
          };
        } else {
          value = {
            translation: add(
              value.translation,
              rotateVector(value.rotation, scale(axis.direction, coordinate)),
            ),
            rotation: normalize(value.rotation),
            scale: { x: 1, y: 1, z: 1 },
          };
        }
      }
      const delta: IAutoMovieTransform | null = value
        ? compose(value, (step.inverse ??= invertFrame(frame)))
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
