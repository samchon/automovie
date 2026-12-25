import type { IAutoMovieModelPhysics } from "@automovie/interface";

import { MODEL_ACOUSTIC_FIELD } from "./MODEL_ACOUSTIC_FIELD";
import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_MASS_RATE_FIELD } from "./MODEL_MASS_RATE_FIELD";
import { MODEL_MATERIAL_FIELD } from "./MODEL_MATERIAL_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** The matter a model is made of. */
export const MODEL_PHYSICS_FIELD: ModelField.IRecord<IAutoMovieModelPhysics> = {
  fields: {
    mass: MODEL_PLACE.kilograms,
    pieces: MODEL_PLACE.ratio,
    massPer: {
      fields: { ...MODEL_MASS_RATE_FIELD.fields, part: MODEL_PLACE.part },
    },
    density: MODEL_PLACE.density,
    balance: {
      fields: {
        at: {
          fields: {
            ...MODEL_ANCHOR_FIELD.fields,
            about: MODEL_ANCHOR_FIELD,
            support: MODEL_ANCHOR_FIELD,
            bears: MODEL_PLACE.kilograms,
          },
        },
        against: MODEL_PLACE.parts,
      },
    },
    shares: {
      list: {
        fields: {
          parts: MODEL_PLACE.parts,
          mass: MODEL_PLACE.kilograms,
          share: MODEL_PLACE.ratio,
        },
      },
    },
    material: MODEL_MATERIAL_FIELD,
    acoustic: MODEL_ACOUSTIC_FIELD,
    rests: MODEL_MATERIAL_FIELD,
    ground: MODEL_MATERIAL_FIELD,
    restitution: {
      number: "",
      fields: {
        type: MODEL_PLACE.fixed,
        drop: MODEL_PLACE.metres,
        rise: MODEL_PLACE.metres,
      },
    },
    drag: {
      fields: {
        coefficient: MODEL_PLACE.ratio,
        area: {
          number: "m2",
          fields: { type: MODEL_PLACE.fixed, diameter: MODEL_PLACE.metres },
        },
        out: modelAxesField(null),
      },
    },
    outcome: {
      fields: {
        embed: MODEL_PLACE.metres,
        rolling: MODEL_PLACE.ratio,
        passLoss: MODEL_PLACE.ratio,
        fracture: { number: "J" },
        glance: MODEL_PLACE.degrees,
      },
    },
  },
};
