import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionAdoptionDecision,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionSource,
} from "@automovie/interface";

import { admitMotionConversion } from "../../motion-import/admitMotionConversion";
import {
  MOTION_INTERPRETATION_PROFILE,
} from "../MOTION_INTERPRETATION_PROFILE";
import { cloneClip } from "./cloneClip";
import { validateMotionBinding } from "./validateMotionBinding";
import { validateRetargetDecision } from "./validateRetargetDecision";

/** Bind a byte-identified take to an explicit source skeleton and mapping. */
export function adoptExternalModelMotion(
  props: IAutoMovieExternalMotionAdoptionReceipt.IProps,
): IAutoMovieExternalMotionAdoptionReceipt {
  if (props.inspection.profile !== "gltf-motion-v1")
    throw new Error(
      'External motion adoption requires the "gltf-motion-v1" inspection profile.',
    );
  const motion: IAutoMovieExternalMotionInspection | undefined =
    props.inspection.motion;
  if (motion === undefined)
    throw new Error("External source has no inspected motion takes.");
  if (motion.interpretation !== MOTION_INTERPRETATION_PROFILE)
    throw new Error(
      `External motion interpretation "${String(motion.interpretation)}" is unsupported.`,
    );
  if (props.source.path.trim().length === 0)
    throw new Error("External motion source path must be non-blank.");
  if (props.source.path !== motion.path)
    throw new Error(
      `External motion source path "${props.source.path}" does not match inspected path "${motion.path}".`,
    );
  if (
    !Number.isSafeInteger(props.source.byteLength) ||
    props.source.byteLength <= 0 ||
    props.source.byteLength !== motion.byteLength
  )
    throw new Error(
      `External motion source byteLength ${props.source.byteLength} does not match inspected byteLength ${motion.byteLength} as a positive safe integer.`,
    );
  if (AutoMovieGeometrySha256DigestPattern.test(props.source.digest) === false)
    throw new Error(
      `External motion source digest "${props.source.digest}" must be a lowercase SHA-256 digest.`,
    );
  const decision: IAutoMovieExternalMotionAdoptionDecision = props.decision;
  if (decision.mode !== "native" && decision.mode !== "retarget")
    throw new Error(
      `Unsupported external motion adoption mode "${String((decision as { mode: unknown }).mode)}".`,
    );
  const selected: IAutoMovieClip | undefined = motion.takes.find(
    (take: IAutoMovieClip): boolean => take.id === decision.take,
  );
  if (selected === undefined)
    throw new Error(
      `External motion take "${decision.take}" is not present in the inspected source.`,
    );
  const { binding, helpers }: ReturnType<typeof validateMotionBinding> =
    validateMotionBinding({
      decision,
      take: selected,
      nodes: motion.nodes,
    });
  const source: IAutoMovieExternalMotionSource = {
    ...props.source,
    ...(props.source.conversion === undefined
      ? {}
      : { conversion: admitMotionConversion(props.source.conversion) }),
  };
  const take: IAutoMovieClip = cloneClip(selected, helpers);
  if (decision.mode === "native")
    return {
      source,
      mode: "native",
      take,
      handoff: { mode: "native", ...binding },
    };
  return {
    source,
    mode: "retarget",
    take,
    handoff: {
      mode: "retarget",
      ...binding,
      ...validateRetargetDecision(decision),
    },
  };
}
