import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieExternalMotionInspection,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import { clipLinks } from "../../motion-import/clipLinks";
import { copyMotionFile } from "../../motion-import/copyMotionFile";
import { takeClip } from "../../motion-import/takeClip";
import { MOTION_INTERPRETATION_PROFILE } from "../MOTION_INTERPRETATION_PROFILE";
import { nativeClipMap } from "./nativeClipMap";
import { validateMotionBinding } from "./validateMotionBinding";

/**
 * Bind one take of an inspected file to the rig that shall move so.
 *
 * The receipt holds the arguments of a fit, for any body. What does not agree is told in
 * its findings, and the take is always that of the inspection.
 */
export function adoptExternalModelMotion(
  { inspection: { profile, motion }, source, decision }: IAutoMovieExternalMotionAdoptionReceipt.IProps,
): IAutoMovieExternalMotionAdoptionReceipt {
  const findings: IAutoMovieMotionImport.IFinding[] = [];
  const tell = (holds: boolean, path: string, reason: string): void => {
    if (!holds) findings.push({ path, reason });
  };
  tell(
    profile === "gltf-motion-v1",
    "inspection.profile",
    `The source was inspected as ${profile}, which looks for no motion. Inspect it as gltf-motion-v1.`,
  );
  const { path, byteLength, interpretation, nodes, takes }: Pick<IAutoMovieExternalMotionInspection, "path" | "byteLength" | "interpretation" | "nodes" | "takes"> =
    motion ??
      { path: source.path, byteLength: source.byteLength, interpretation: MOTION_INTERPRETATION_PROFILE, nodes: [], takes: [] };
  tell(
    motion !== undefined,
    "inspection.motion",
    "The inspection holds no nodes and no takes, so nothing moves.",
  );
  tell(
    interpretation === MOTION_INTERPRETATION_PROFILE,
    "inspection.motion.interpretation",
    `${interpretation} is read as ${MOTION_INTERPRETATION_PROFILE}.`,
  );
  tell(
    path === source.path,
    "source.path",
    `The source is ${JSON.stringify(source.path)}, and ${JSON.stringify(path)} was inspected.`,
  );
  tell(
    byteLength === source.byteLength,
    "source.byteLength",
    `The source has ${source.byteLength} bytes, and ${byteLength} were inspected.`,
  );

  const take: IAutoMovieClip = takeClip(takes, decision.take, findings);
  const links: readonly IAutoMovieMotionImport.ILink[] = clipLinks(nodes);
  const bound: IAutoMovieExternalMotionAdoptionReceipt.ISelection = {
    source: copyMotionFile(source, "source", findings),
    take,
    links,
    findings,
  };
  if (decision.mode === "native")
    return { ...bound, mode: "native", handoff: { mode: "native", map: nativeClipMap(take, links) } };
  tell(
    decision.target.trim().length > 0,
    "decision.target",
    "The target is blank, so nothing tells which body shall move.",
  );
  validateMotionBinding(decision.map, links, findings);
  return {
    ...bound,
    mode: "retarget",
    handoff: {
      mode: "retarget",
      map: structuredClone(decision.map),
      target: decision.target,
    },
  };
}
