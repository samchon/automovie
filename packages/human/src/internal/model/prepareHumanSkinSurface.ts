import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { sketchHumanMouthSac } from "../head/mouth-construction/sketchHumanMouthSac";
import { HUMAN_SKIN_ASSEMBLY } from "../profile-loft/HUMAN_SKIN_ASSEMBLY";
import { buildHumanSurface } from "../profile-loft/buildHumanSurface";
import type { IHumanSurface } from "../profile-loft/IHumanSurface";
import { noteHumanSides } from "../profile-loft/noteHumanSides";
import { sealHumanLips } from "../profile-loft/face/sealHumanLips";
import { HUMAN_SKIN_JOINTS } from "../profile-loft/limb/HUMAN_SKIN_JOINTS";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { registerHumanSurface } from "../skin-rig/registerHumanSurface";
import { humanBindFindings } from "./humanBindFindings";
import { humanFinding } from "./humanFinding";

/**
 * Build the neutral body surface that one skin preparation binds and draws.
 *
 * Every part is drawn from the person's measures round the bind stations. What
 * the skin was asked for and does not show stands in its diagnostics.
 */
export function prepareHumanSkinSurface(
  input: IAutoMovieModelProducts.ISkinPreparation,
): IAutoMovieResult<IRegisteredHumanConstruction.IPacked, ReturnType<typeof humanFinding>, null> {
  const { bind, skeleton, identity, construction, jaw } = input;
  if (!bind?.length) return {
    success: false, value: null,
    errors: [humanFinding("human.skin", "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered.")],
  };
  const unpaired: ReturnType<typeof humanFinding>[] = humanBindFindings(input);
  if (unpaired.length) return { success: false, value: null, errors: unpaired };

  // Metres become millimetres: left, up and forward.
  const joints: Record<string, AutoMovieVector3Tuple> = {};
  for (const { stations } of bind)
    for (const { position: { x, y, z }, joints: names } of stations)
      for (const name of names) joints[name] = [1000 * x, 1000 * y, 1000 * z];
  const missing: string[] = HUMAN_SKIN_JOINTS.filter((name) => !joints[name]);
  if (missing.length) return {
    success: false, value: null,
    errors: missing.map((name) => humanFinding("human.skin", "reference", ["bind"],
      "a bind station for every joint of the skin", "Missing bind station.", name)),
  };

  try {
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(input.parameters);
    const sex: "female" | "male" = humanBodyAnatomySexOf(input.parameters);
    const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(input.parameters, measures);
    const { sketches, face: drawn, notes } = sketchHumanSkin(joints, measures, head);
    // The lining of the mouth fits the person's own teeth and tongue.
    const face: ReturnType<typeof registerHumanSkinFace> = registerHumanSkinFace(drawn, joints, sex, head.face.mouth.dentition);
    const surface: IHumanSurface = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, { ...sketches, "mouth.sac": turn(sketchHumanMouthSac(face.mouth)) });
    sealHumanLips(drawn.mouth, surface.positions);
    return { success: true, value: registerHumanSurface({
      surface: { ...surface, notes: [...noteHumanSides(input.parameters), ...notes, ...surface.notes] },
      face, skeleton, bind, sex, eyeGlobe: resolveHumanEyeGlobe(head.face.eyeGlobe), feet: input.parameters.extremities?.feet,
      options: { revision: identity, contact: construction.detail === "contact", ...(jaw && { jaw }) },
    }) };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false, value: null,
      errors: [humanFinding("human.skin", "unsupported", ["bind"],
        "a bind and measures that form one skin with its openings", error.message)],
    };
  }
}

/** Forward, up and right become left, up and forward. */
function turn(
  { rows, start, end, ...rest }: AutoMovieGeometryLoftAssembly.ISketch,
): AutoMovieGeometryLoftAssembly.ISketch {
  const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [-z, y, x];
  return { ...rest, rows: rows.map((row) => row.map(move)), ...(start && { start: move(start) }), ...(end && { end: move(end) }) };
}
