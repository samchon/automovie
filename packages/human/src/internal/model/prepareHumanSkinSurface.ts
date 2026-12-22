import type {
  AutoMovieVector3Tuple,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { sketchHumanMouthSac } from "../head/mouth-construction/sketchHumanMouthSac";
import { HUMAN_LOFT_PRESET } from "../profile-loft/HUMAN_LOFT_PRESET";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import { buildHumanSurface } from "../profile-loft/buildHumanSurface";
import { prepareHumanPersonField } from "../profile-loft/prepareHumanPersonField";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { registerHumanSurface } from "../skin-rig/registerHumanSurface";
import { humanBindFindings } from "./humanBindFindings";
import { humanFinding } from "./humanFinding";

/**
 * Build the neutral body surface that one skin preparation binds and draws.
 *
 * The preset's drawing follows the bind stations of the same joint names and
 * takes the person's build, girths and face.
 *
 * @param preset Sketches of the body. The package's own ones are the default.
 */
export function prepareHumanSkinSurface(
  input: IAutoMovieModelProducts.ISkinPreparation,
  preset: IHumanLoftPreset = HUMAN_LOFT_PRESET,
): IAutoMovieResult<IRegisteredHumanConstruction.IPacked, ReturnType<typeof humanFinding>, null> {
  const { bind, skeleton, identity, construction, jaw } = input;
  if (!bind?.length) return {
    success: false, value: null,
    errors: [humanFinding("human.skin", "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered.")],
  };
  const unpaired: ReturnType<typeof humanFinding>[] = humanBindFindings(input);
  if (unpaired.length) return { success: false, value: null, errors: unpaired };

  // Metres become the preset's millimetres. Both measure left, up and forward.
  const joints: Record<string, AutoMovieVector3Tuple> = {};
  for (const { stations } of bind)
    for (const { position: { x, y, z }, joints: names } of stations)
      for (const name of names) joints[name] = [1000 * x, 1000 * y, 1000 * z];
  const missing: string[] = Object.keys(preset.joints).filter((name) => !joints[name]);
  if (missing.length) return {
    success: false, value: null,
    errors: missing.map((name) => humanFinding("human.skin", "reference", ["bind"],
      "a bind station for every joint of the loft preset", "Missing bind station.", name)),
  };

  try {
    const carry: ReturnType<typeof prepareHumanPersonField> = prepareHumanPersonField(preset, joints, input.parameters);
    const sex: "female" | "male" = humanBodyAnatomySexOf(input.parameters);
    // The lining of the mouth fits the person's own teeth and tongue.
    const face: ReturnType<typeof registerHumanSkinFace> = registerHumanSkinFace(preset, joints, sex, carry);
    return { success: true, value: registerHumanSurface({
      surface: buildHumanSurface(preset, carry, { "mouth.sac": sketchHumanMouthSac(face.mouth) }),
      face, skeleton, bind, sex, feet: input.parameters.extremities?.feet,
      options: { revision: identity, contact: construction.detail === "contact", ...(jaw && { jaw }) },
    }) };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false, value: null,
      errors: [humanFinding("human.skin", "unsupported", ["bind"],
        "a bind on which the loft preset forms one skin with its openings", error.message)],
    };
  }
}
