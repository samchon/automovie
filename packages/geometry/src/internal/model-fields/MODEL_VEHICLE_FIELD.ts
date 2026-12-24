import type {
  IAutoMovieModelVehicle,
  IAutoMovieMotionSuspension,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import type { ModelFieldUnit } from "./ModelFieldUnit";
import { modelAxesField } from "./modelAxesField";

const WHEEL: ModelField.IRecord<IAutoMovieModelVehicle.IWheel<string, string>> = {
  fields: {
    spin: MODEL_PLACE.contact,
    steer: MODEL_PLACE.contact,
    strut: MODEL_PLACE.contact,
    radius: measure("m"),
  },
};

const ROTATION: ModelField.IRecord<IAutoMovieMotionSuspension.IRotation> = {
  fields: {
    frequency: MODEL_PLACE.hertz,
    damping: MODEL_PLACE.ratio,
    gradient: MODEL_PLACE.degrees,
  },
};

const PEDAL: ModelField.IRecord<IAutoMovieVehicle.IPedal> = {
  fields: {
    link: MODEL_PLACE.contact,
    travel: MODEL_PLACE.own,
    acceleration: { number: "m/s2" },
    hold: MODEL_PLACE.own,
  },
};

/** A number, a law's answer or a distance between two contacts. */
function measure(
  unit: ModelFieldUnit,
): ModelField.ISlots<IAutoMovieModelVehicle.IMeasure<string, string>> {
  return {
    number: unit,
    fields: {
      law: {
        fields: {
          source: MODEL_PLACE.word,
          inputs: {
            list: {
              fields: {
                variable: MODEL_PLACE.word,
                dimension: MODEL_PLACE.word,
              },
            },
          },
        },
      },
      along: MODEL_PLACE.fixed,
      from: MODEL_PLACE.contact,
      to: MODEL_PLACE.contact,
    },
  };
}

/** What a vehicle rolls, floats or is towed on. A stroke rate is counted by the minute. */
export const MODEL_VEHICLE_FIELD: ModelField.IUnion<IAutoMovieModelVehicle> = {
  types: {
    ackermann: {
      type: MODEL_PLACE.fixed,
      wheelbase: measure("m"),
      track: measure("m"),
      rear: measure("m"),
      column: MODEL_PLACE.contact,
      ratio: measure(""),
      lock: measure("degrees"),
      wheels: { list: WHEEL },
      suspension: {
        fields: {
          pitch: ROTATION,
          roll: ROTATION,
          heave: {
            fields: { frequency: MODEL_PLACE.hertz, damping: MODEL_PLACE.ratio },
          },
        },
      },
      resistance: {
        fields: { rolling: MODEL_PLACE.ratio, drag: { number: "1/m" } },
      },
      accelerator: PEDAL,
      brake: PEDAL,
    },
    differential: {
      type: MODEL_PLACE.fixed,
      rear: measure("m"),
      wheels: { list: WHEEL },
    },
    "two-wheel": {
      type: MODEL_PLACE.fixed,
      wheelbase: measure("m"),
      rear: measure("m"),
      caster: measure("degrees"),
      fork: MODEL_PLACE.contact,
      lean: MODEL_PLACE.degrees,
      tyre: {
        fields: { crown: MODEL_PLACE.metres, height: MODEL_PLACE.metres },
      },
      height: MODEL_PLACE.metres,
      wheels: { list: WHEEL },
      chain: {
        fields: {
          crank: MODEL_PLACE.contact,
          driven: MODEL_PLACE.contact,
          gears: {
            list: {
              fields: {
                chainring: MODEL_PLACE.ratio,
                sprocket: MODEL_PLACE.ratio,
              },
            },
          },
          strike: MODEL_PLACE.degrees,
        },
      },
    },
    tracked: {
      type: MODEL_PLACE.fixed,
      rear: MODEL_PLACE.metres,
      track: MODEL_PLACE.metres,
      belts: {
        list: {
          fields: {
            path: { list: modelAxesField("m") },
            shoes: MODEL_PLACE.contacts,
          },
        },
      },
      wheels: {
        list: {
          fields: {
            spin: MODEL_PLACE.contact,
            steer: MODEL_PLACE.contact,
            strut: MODEL_PLACE.contact,
            radius: MODEL_PLACE.metres,
          },
        },
      },
    },
    hull: {
      type: MODEL_PLACE.fixed,
      samples: {
        list: { fields: { x: measure("m"), y: measure("m"), z: measure("m") } },
      },
      rowers: {
        list: {
          fields: {
            oars: {
              list: {
                fields: {
                  sweep: MODEL_PLACE.contact,
                  dip: MODEL_PLACE.contact,
                  feather: MODEL_PLACE.contact,
                  handle: MODEL_PLACE.contact,
                  tip: MODEL_PLACE.contact,
                  blade: measure("m"),
                },
              },
            },
            slide: MODEL_PLACE.contact,
          },
        },
      },
      oars: {
        fields: {
          sweep: MODEL_PLACE.contacts,
          stroke: MODEL_PLACE.metres,
          catch: MODEL_PLACE.degrees,
          finish: MODEL_PLACE.degrees,
          slip: {
            fields: { catch: MODEL_PLACE.degrees, finish: MODEL_PLACE.degrees },
          },
          rhythm: {
            fields: {
              slope: MODEL_PLACE.own,
              intercept: MODEL_PLACE.ratio,
              minimum: MODEL_PLACE.own,
              maximum: MODEL_PLACE.own,
            },
          },
          slide: {
            fields: {
              links: MODEL_PLACE.contacts,
              driveEnd: MODEL_PLACE.ratio,
              recoveryStart: MODEL_PLACE.ratio,
            },
          },
          feather: MODEL_PLACE.contacts,
          feathered: MODEL_PLACE.degrees,
          lift: {
            list: {
              text: "contact",
              fields: {
                links: MODEL_PLACE.contacts,
                crossover: MODEL_PLACE.degrees,
                blade: {
                  fields: {
                    pivot: MODEL_PLACE.metres,
                    outboard: MODEL_PLACE.metres,
                    depth: MODEL_PLACE.metres,
                    thickness: MODEL_PLACE.metres,
                    clearance: MODEL_PLACE.metres,
                  },
                },
                working: MODEL_PLACE.degrees,
                touch: MODEL_PLACE.degrees,
                clear: MODEL_PLACE.degrees,
              },
            },
          },
          touch: MODEL_PLACE.degrees,
          clear: MODEL_PLACE.degrees,
        },
      },
    },
    towed: {
      type: MODEL_PLACE.fixed,
      coupling: MODEL_PLACE.contact,
      wheels: MODEL_PLACE.contacts,
      steered: {
        fields: {
          turn: MODEL_PLACE.contact,
          pitch: MODEL_PLACE.contact,
          front: MODEL_PLACE.contacts,
          rear: MODEL_PLACE.contacts,
        },
      },
    },
  },
};
