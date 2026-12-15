import type { AutoMovieHumanF1FieldModel } from "../../../generation/f1/AutoMovieHumanF1FieldModel";

/** The derived surface checks: read on the generated source, never written as inputs. */
export const HUMAN_F1_FIELD_MODEL_CHECKS: readonly AutoMovieHumanF1FieldModel.IField[] = [
  {
    name: "girths and tapes",
    layer: "check",
    members: ["checks.girths", "checks.bareBust"],
    unit: "mm",
    definition: "ISO 8559-1 hip (5.3.13), under bust (5.3.8), bust (5.3.4) and neck (5.3.2) girths and the girth at omphalion; limb girths at the same sites as their calipers; read as taut tapes on the generated source",
    frame: "horizontal planes (trunk); path-normal planes (limbs)",
    posture: "reference pose",
    source: "derived from the generated source at the stations of AutoMovieHumanF1NativeSites (AutoMovieHumanF1NativeTape)",
    identifiable: "measured",
    drives: [],
    owner: "AutoMovieHumanF1NativeTape",
  },
  {
    name: "stature",
    layer: "check",
    members: [],
    unit: "mm",
    definition: "ISO 7250-1 6.1.2, vertex to floor",
    frame: "figure frame",
    posture: "standing",
    source: "derived from the chain and the head's crown",
    identifiable: "measured",
    drives: [],
    owner: "derived check",
  },
];
