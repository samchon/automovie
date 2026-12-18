import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShape,
  IAutoMovieModelShapeSkin,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boxPrimitiveCorners } from "../../primitive-tessellation/boxPrimitiveCorners";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { distance } from "../../vectors/vector3/distance";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { endModelBar } from "../endModelBar";
import { placeModelAnchor } from "../placeModelAnchor";
import { readModelPart, type IModelPartReading } from "../readModelPart";
import { sizeModelOval } from "../shapes/sizeModelOval";
import type { IModelSkinMesh } from "./IModelSkinMesh";
import type { IModelSkinSection } from "./IModelSkinSection";
import { bindModelSkin, type IModelSkinJoint } from "./bindModelSkin";
import { coverModelSolids } from "./coverModelSolids";
import { joinModelBars, type ModelSegment } from "./joinModelBars";
import { sectionModelChain } from "./sectionModelChain";
import { tubeModelSkin } from "./tubeModelSkin";

/** Draws a `skin` over the placed parts it names, in the model's frame. */
export const MODEL_SKIN_SERVICE: IModelLaidService<IAutoMovieModelShapeSkin> = {
  reads: (shape: IAutoMovieModelShapeSkin): IModelLaidService.IReads => {
    const parts: string[] = [];
    const anchors: IAutoMovieModelAnchor[] = [];
    for (const tube of shape.tubes)
      if (tube.type === "cover") parts.push(...tube.parts, ...tube.bones);
      else if (tube.type === "sections")
        for (const { at, influences } of tube.sections) {
          anchors.push(at);
          parts.push(...influences.map(({ part }): string => part));
        }
      else {
        parts.push(...tube.bars.map(({ part }): string => part));
        for (const end of [tube.before, tube.before?.within, tube.after])
          if (end !== undefined) parts.push(end.part);
        // A reach stated as a share reads its bar's length.
        for (const { reach } of [
          ...(tube.joints ?? []),
          ...(tube.before === undefined ? [] : [tube.before]),
          ...(tube.after === undefined ? [] : [tube.after]),
        ])
          if (typeof reach !== "number") parts.push(reach.part);
      }
    return { parts, anchors };
  },
  lay: (
    context: IModelContext,
    _: IModelMember,
    shape: IAutoMovieModelShapeSkin,
  ): IModelLaidService.ILaid => {
    if (shape.tubes.length === 0)
      throw new Error("its skin has no piece to draw");
    const mesh: IModelSkinMesh = {
      positions: [],
      normals: [],
      indices: [],
      influences: [],
    };
    for (const tube of shape.tubes)
      if (tube.type === "cover")
        coverModelSolids(
          mesh,
          tube.parts.flatMap((part: string) => corners(context, part)),
          tube.bones.map((part: string) => ({
            part,
            axis: axisOf(context, part),
          })),
        );
      else tubeModelSkin(mesh, tube, sectionsOf(context, tube));
    return {
      form: {
        solids: [],
        drawn: {
          type: "mesh",
          mesh: bindModelSkin(mesh, (part) => joint(context, part)),
        },
        surface: null,
        nested: null,
      },
      frame: MODEL_ORIGIN,
    };
  },
};

function sectionsOf(
  context: IModelContext,
  tube: IAutoMovieModelShapeSkin.IChain | IAutoMovieModelShapeSkin.ISections,
): IModelSkinSection[] {
  if (tube.type === "sections")
    return tube.sections.map(
      (section): IModelSkinSection => ({
        ...sizeModelOval(section),
        centre: placeModelAnchor(context, section.at).position,
        normal: section.normal,
        influences: section.influences,
      }),
    );
  const body: string | undefined = tube.before?.within?.part;
  return sectionModelChain(
    tube,
    joinModelBars(tube.bars.map(({ part }) => axisOf(context, part))),
    body === undefined ? null : axisOf(context, body),
    (part: string): number => distance(...axisOf(context, part)),
  );
}

/** Both ends of a part that its own shape lays between two anchors. */
function axisOf(context: IModelContext, name: string): ModelSegment {
  const { member }: IModelPartReading = readModelPart(context, name);
  const shape: IAutoMovieModelShape | undefined = member.element?.shape;
  if (
    member.id !== name ||
    shape === undefined ||
    !("from" in shape && "to" in shape)
  )
    throw new Error(`"${name}" runs between no two anchors`);
  return endModelBar(context, name, shape);
}

/** The corners of a part's solids in the model. */
function corners(context: IModelContext, name: string): IAutoMovieVector3[] {
  const reading: IModelPartReading = readModelPart(context, name);
  const part: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(prepareCompose(reading.member.frame!)(reading.frame));
  if (reading.solids.length === 0)
    throw new Error(`"${name}" has no solid to cover`);
  return reading.solids.flatMap(([solid, local]): IAutoMovieVector3[] => {
    const points: readonly IAutoMovieVector3[] | null = cornersOf(solid);
    if (points === null)
      throw new Error(`"${name}" is round, so it has no corners to cover`);
    const place: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
      prepareCompose(part(local));
    return points.map(
      (position: IAutoMovieVector3): IAutoMovieVector3 =>
        place({ position, rotation: MODEL_ORIGIN.rotation }).position,
    );
  });
}

/** A solid's corners in its own frame, or null when it is round. */
function cornersOf({
  cell,
  geometry,
}: IModelSolid): readonly IAutoMovieVector3[] | null {
  if (cell !== null) return cell.points;
  return geometry.type === "primitive" && geometry.shape.type === "box"
    ? boxPrimitiveCorners(geometry.shape)
    : null;
}

/** The one published part a name stands for, as the model publishes it. */
function joint(context: IModelContext, name: string): IModelSkinJoint {
  const { member, frame, ids, solids, drawn }: IModelPartReading =
    readModelPart(context, name);
  const [own, ...rest] = [...solids, ...drawn];
  if (own === undefined || rest.length !== 0)
    throw new Error(
      `"${name}" is published as ${ids.length} parts; a skin follows one, such as "${ids[0]}"`,
    );
  return {
    id: ids[0]!,
    frame: prepareCompose(prepareCompose(member.frame!)(frame))(own[1]),
  };
}
