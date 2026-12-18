import type {
  AutoMovieModelMaterial,
  IAutoMovieCompiledModel,
  IAutoMovieGeometry,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMeshPartSkin,
  IAutoMovieModelPart,
  IAutoMovieMotionBranch,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import type { IModelPublication } from "./IModelPublication";
import type { IModelSolid } from "./IModelSolid";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { attemptModel } from "./attemptModel";
import { paintModelPart } from "./paintModelPart";
import { publishModelIds } from "./publishModelIds";

/**
 * Publish every placed solid and drawn surface as one part, in declared order,
 * then the lines. A nested model's parts keep their ids under the assembly's,
 * as `Assembly._flatten` of CadQuery `037c089c89` (`cadquery/assembly.py`)
 * names them.
 *
 * Parts of one shape share their form while they compile, and each published
 * part and cell is a copy of it, so a caller that changes one changes no other.
 */
export function publishModelParts(context: IModelContext): IModelPublication {
  const parts: IAutoMovieModelPart[] = [];
  const cells: Map<string, IAutoMovieCompiledModel.ICell> = new Map();
  const materials: Map<string, IAutoMovieMaterial> = new Map();
  const surfaces: Record<string, AutoMovieModelMaterial> = {};
  const stems: Record<string, IAutoMovieMotionBranch> = {};
  const images: Map<string, IAutoMovieImage> = new Map();
  const known: Set<string> = new Set();
  attemptModel(context, "parameter", "images", null, (): void => {
    for (const image of context.declaration.images ?? []) take(image);
  });
  for (const member of context.members.values())
    attemptModel(context, "parameter", member.id, member.id, (): void => {
      const ids: string[] = publishModelIds(member);
      for (const id of ids) {
        if (known.has(id))
          throw new Error(`another part is already published as "${id}"`);
        known.add(id);
      }
      if (member.form!.nested === null) publishOwn(member, ids);
      else publishNested(member, ids, member.form!.nested.model);
    });
  return {
    parts,
    cells,
    materials: [...materials.values()],
    images: [...images.values()],
    surfaces,
    stems,
  };

  /** Carry an image, once for each id. */
  function take(image: IAutoMovieImage): void {
    const prior: IAutoMovieImage | undefined = images.get(image.id);
    if (prior === undefined) images.set(image.id, { ...image });
    else if (prior.mimeType !== image.mimeType || prior.data !== image.data)
      throw new Error(`two different images are named "${image.id}"`);
  }

  function publishOwn(member: IModelMember, ids: readonly string[]): void {
    const form: IModelForm = member.form!;
    const texture: string | undefined = member.element?.texture?.image;
    if (
      texture !== undefined &&
      !(context.declaration.images ?? []).some(({ id }) => id === texture)
    )
      throw new Error(
        `its texture names "${texture}", which is none of the declaration's images`,
      );
    const material: IAutoMovieMaterial = paintModelPart(
      (member.element ?? member.line)!,
      member.element?.shape.type === "foliage",
      member.element?.shape.type === "sheet",
    );
    if (!materials.has(material.id)) materials.set(material.id, material);
    const place: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
      prepareCompose(member.frame!);
    function push(
      id: string,
      geometry: IAutoMovieGeometry,
      local: IAutoMovieRigidTransform,
    ): void {
      const frame: IAutoMovieRigidTransform = place(local);
      parts.push({
        id,
        name: null,
        geometry,
        material: material.id,
        attachedBone: null,
        transform: {
          translation: frame.position,
          rotation: frame.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
      });
    }
    form.solids.forEach((solid: IModelSolid, i: number): void => {
      const { geometry, cell }: Pick<IModelSolid, "geometry" | "cell"> =
        structuredClone({ geometry: solid.geometry, cell: solid.cell });
      push(ids[i]!, geometry, solid.local);
      if (cell !== null) cells.set(ids[i]!, cell);
    });
    if (form.drawn !== null)
      push(ids[0]!, structuredClone(form.drawn), MODEL_ORIGIN);
    const surface: AutoMovieModelMaterial | undefined = member.element?.surface;
    if (surface !== undefined) for (const id of ids) surfaces[id] = surface;
    if (form.stem !== undefined) stems[ids[0]!] = { ...form.stem };
  }

  function publishNested(
    member: IModelMember,
    ids: readonly string[],
    model: IAutoMovieCompiledModel,
  ): void {
    const compose: (
      frame: IAutoMovieRigidTransform,
    ) => IAutoMovieRigidTransform = prepareCompose(member.frame!);
    function place({
      translation,
      rotation,
    }: IAutoMovieTransform): IAutoMovieTransform {
      const frame: IAutoMovieRigidTransform = compose({
        position: translation,
        rotation,
      });
      return {
        translation: frame.position,
        rotation: frame.rotation,
        scale: { x: 1, y: 1, z: 1 },
      };
    }
    const copy: Pick<IAutoMovieCompiledModel, "parts" | "cells"> =
      structuredClone({ parts: model.parts, cells: model.cells });
    copy.parts.forEach((part: IAutoMovieModelPart, i: number): void => {
      const skin: IAutoMovieMeshPartSkin | undefined =
        part.geometry.type === "mesh" ? part.geometry.mesh.partSkin : undefined;
      parts.push({
        ...part,
        id: ids[i]!,
        transform: place(part.transform!),
        ...(part.geometry.type !== "mesh" || skin === undefined
          ? {}
          : {
              geometry: {
                ...part.geometry,
                mesh: {
                  ...part.geometry.mesh,
                  partSkin: {
                    ...skin,
                    joints: skin.joints.map(
                      (id: string): string => `${member.id}/${id}`,
                    ),
                    binds: skin.binds.map(place),
                  },
                },
              },
            }),
      });
    });
    for (const [id, cell] of copy.cells) cells.set(`${member.id}/${id}`, cell);
    for (const material of model.materials)
      if (!materials.has(material.id)) materials.set(material.id, material);
    for (const image of model.images) take(image);
    for (const [id, surface] of Object.entries(model.surfaces))
      surfaces[`${member.id}/${id}`] = surface;
    for (const [id, stem] of Object.entries(model.stems))
      stems[`${member.id}/${id}`] = { ...stem };
  }
}
