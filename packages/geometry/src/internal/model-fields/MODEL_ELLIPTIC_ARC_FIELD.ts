import type { IAutoMovieModelEllipticArc } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelPlaneField } from "./modelPlaneField";

/** An arc of an ellipse. */
export const MODEL_ELLIPTIC_ARC_FIELD: ModelField.IRecord<IAutoMovieModelEllipticArc> = {
  fields: {
    center: modelPlaneField(),
    radii: {
      fields: { ...modelPlaneField().fields, perimeter: MODEL_PLACE.metres },
    },
    from: MODEL_PLACE.degrees,
    to: MODEL_PLACE.degrees,
    segments: MODEL_PLACE.ratio,
    touch: MODEL_PLACE.fixed,
  },
};
