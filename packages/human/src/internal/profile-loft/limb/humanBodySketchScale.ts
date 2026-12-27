/** Reference stature for adult body cell and step scaling (ANSUR II female mean, mm). */
const BODY_SCALE_REF: number = 1650;
/** Finest cell of the body's skin at reference stature, in millimetres. */
const DETAIL: number = 2.8;
/** Two sketches lie this far apart at most at reference stature, in millimetres. The narrowest muscle spans two steps. */
const STEP: number = 13;
/** The knuckles and the pads of the palm are narrower than any muscle. Its sketches lie this far apart at most, in millimetres. */
const PALM_STEP: number = 4.5;

/** Physical distances shared by independent sketches and their junctions. */
export function humanBodySketchScale(stature: number = BODY_SCALE_REF) {
  const bodyScale: number = Math.min(
    1.15,
    Math.max(0.65, stature / BODY_SCALE_REF),
  );
  const detail: number = DETAIL * bodyScale;
  const step: number = STEP * Math.min(1, bodyScale);
  const palmStep: number = PALM_STEP * Math.min(1, bodyScale);
  return { detail, step, palmStep };
}
