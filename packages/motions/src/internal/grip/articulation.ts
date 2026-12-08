import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { preparePart as operateDrivePreparePart } from "../object-affordances/operation/operate-drive/preparePart";
import type { IDriven } from "./IDriven";
import { mechanismOf } from "./mechanismOf";
import { readProp } from "./readProp";

/**
 * The articulation a drive's target rides, when it is a site of a prop that
 * articulates by the mechanism's kind (`operateDrive.preparePart`); none otherwise.
 */
export function articulation<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
): IDriven | undefined {
  const target: IAutoMovieMotionFrameTarget = props.target;
  if (target.type !== "site" || target.entity === undefined) return undefined;
  const reader: IAutoMovieMotionHumanPropReader | undefined = readProp(
    context,
    target.entity,
  );
  if (reader === undefined) return undefined;
  const part: IAutoMovieMotionHumanOperateDrive.IPart | undefined =
    operateDrivePreparePart(
      context,
      { kind: "prop", subject: target.entity, point: target.site },
      0,
      mechanismOf(props.mechanism.type).kind,
    );
  if (part === undefined) return undefined;
  return {
    prop: part.prop,
    articulation: part.articulation,
    base: part.base,
    declared: reader.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === part.articulation,
    ),
    line: part.line,
  };
}
