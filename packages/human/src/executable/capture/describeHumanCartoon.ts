import {
  AutoMovieRenderStyle,
  type IAutoMovieRenderCartoonForm,
} from "@automovie/render";
import * as THREE from "three";

/**
 * Tell a cartoon what each mesh of a dressed figure stands for.
 *
 * Skin is shaded without the relief of single muscles and folds, eyes keep one
 * tone, hair is one mass and brows and lashes are drawn marks. Loose hairs are
 * left out where cards carry the hair. A mesh under any other name is a garment.
 *
 * @param figure The figure with its hair, lashes and garments mounted.
 */
export function describeHumanCartoon(figure: THREE.Object3D): void {
  const cards: boolean = figure.getObjectByName("scalp.cards") !== undefined;
  figure.traverse((object: THREE.Object3D): void => {
    if (object instanceof THREE.Mesh)
      AutoMovieRenderStyle.describe(object, formOf(object.name, cards));
  });
}

function formOf(name: string, cards: boolean): IAutoMovieRenderCartoonForm {
  if (name.startsWith("eye.")) return { form: "flat" };
  if (name.startsWith("mouth.")) return { form: "surface" };
  if (name.startsWith("brows.") || name.startsWith("lashes."))
    return { form: "ink" };
  if (name === "scalp.strokes") return { form: "omit" };
  if (name === "scalp.strands") return { form: cards ? "omit" : "mass" };
  if (name.startsWith("scalp.")) return { form: "mass" };
  return {
    form: "surface",
    smoothing: name === "body" ? SKIN_SMOOTHING : CLOTH_SMOOTHING,
  };
}

/**
 * Half the width of a nostril's wing, metres: relief under it joins its
 * surroundings and the nose, lips and chin keep their own shade.
 *
 * ESTIMATE: judged on stills of one clothed figure's face and hands.
 */
const SKIN_SMOOTHING: number = 0.008;

/** Spacing of a shirt's small folds, metres. ESTIMATE: judged on the same stills. */
const CLOTH_SMOOTHING: number = 0.015;
