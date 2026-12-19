import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShape,
  IAutoMovieModelShapeSkin,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boxPrimitiveCorners } from "../../primitive-tessellation/boxPrimitiveCorners";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { endModelBar } from "../endModelBar";
import { placeModelAnchor } from "../placeModelAnchor";
import type { IModelPartReading } from "../IModelPartReading";
import { readModelPart } from "../readModelPart";
import { reuseModelForm } from "../reuseModelForm";
import { sizeModelOval } from "../shapes/sizeModelOval";
import type { IModelSkinMesh } from "./IModelSkinMesh";
import type { IModelSkinSection } from "./IModelSkinSection";
import type { IModelSkinJoint } from "./IModelSkinJoint";
import { bindModelSkin } from "./bindModelSkin";
import { coverModelSolids } from "./coverModelSolids";
import type { ModelSegment } from "./ModelSegment";
import { joinModelBars } from "./joinModelBars";
import { sectionModelChain } from "./sectionModelChain";
import { tubeModelSkin } from "./tubeModelSkin";

/** Draws a `skin` over the placed parts it names, in the model's frame. */
export const MODEL_SKIN_SERVICE: IModelLaidService<IAutoMovieModelShapeSkin> = {
  reads: readsOf,
  lay: (
    context: IModelContext,
    _: IModelMember,
    shape: IAutoMovieModelShapeSkin,
  ): IModelLaidService.ILaid => {
    if (shape.tubes.length === 0)
      throw new Error("its skin has no piece to draw");
    const tubes: PreparedTube[] = shape.tubes.map(
      (tube): PreparedTube =>
        tube.type === "cover"
          ? {
              kind: "cover",
              tube,
              corners: tube.parts.flatMap((part: string) => corners(context, part)),
              bones: tube.bones.map((part: string) => ({
                part,
                axis: axisOf(context, part),
              })),
            }
          : {
              kind: "tube",
              tube,
              sections: sectionsOf(context, tube),
            },
    );
    const placements: object[] = [...new Set(readsOf(shape).parts)].map(
      (part: string): object => {
        const reading: IModelPartReading = readModelPart(context, part);
        return {
          part,
          frame: reading.member.frame,
          local: reading.frame,
          ids: reading.ids,
          solids: reading.solids,
          drawn: reading.drawn,
        };
      },
    );
    return {
      form: reuseModelForm(
        context,
        "skin",
        { shape, tubes, placements },
        () => {
          const mesh: IModelSkinMesh = {
            positions: [],
            normals: [],
            indices: [],
            influences: [],
          };
          for (const prepared of tubes)
            if (prepared.kind === "cover")
              coverModelSolids(mesh, prepared.corners, prepared.bones);
            else tubeModelSkin(mesh, prepared.tube, prepared.sections);
          return {
            solids: [],
            drawn: {
              type: "mesh",
              mesh: bindModelSkin(mesh, (part) => joint(context, part)),
            },
            surface: null,
            nested: null,
          };
        },
      ),
      frame: MODEL_ORIGIN,
    };
  },
};

type PreparedTube =
  | {
      kind: "cover";
      tube: IAutoMovieModelShapeSkin.ICover;
      corners: IAutoMovieVector3[];
      bones: readonly { part: string; axis: ModelSegment }[];
    }
  | {
      kind: "tube";
      tube: IAutoMovieModelShapeSkin.IChain | IAutoMovieModelShapeSkin.ISections;
      sections: IModelSkinSection[];
    };

function readsOf(
  shape: IAutoMovieModelShapeSkin,
): IModelLaidService.IReads {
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
    }
  return { parts, anchors };
}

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
