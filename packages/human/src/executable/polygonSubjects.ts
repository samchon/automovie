import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { F_AVERAGE_PARAMETERS } from "./F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "./M_AVERAGE_PARAMETERS";
import { buildHumanPolygonScene } from "./polygon/buildHumanPolygonScene";
import { deriveSyntheticPolygonBones } from "./polygon/deriveSyntheticPolygonBones";

const SUBJECT_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/human/src/executable/polygonSubjects.ts",
  line: 1,
  column: 1,
};

/**
 * Standalone Human polygon-man visual debugging subjects for
 * `automovie inspect --module src/executable/polygonSubjects.ts` and
 * `automovie capture --module src/executable/polygonSubjects.ts`.
 *
 * Every subject draws the actual production rigid polygon figure
 * (`AutoMovieRenderHumanPolygon.build` mounted under
 * `AutoMovieHumanCanonicalBody.REFLECTION`) alongside optional shared-skeleton
 * bone/joint/pivot overlay marks read from the exact same `AutoMovieCompiler`
 * session. All built-in fixtures are explicitly labelled synthetic (derived
 * from ANSUR 1988 average parameters, never one person's measurements and
 * never photorealistic skin).
 */
export function subjects(
  props?: unknown,
): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  if (typeof props === "object" && props !== null) {
    if (Object.hasOwn(props, "human")) {
      const candidate: IAutoMovieHumanInput = (
        props as { human: IAutoMovieHumanInput }
      ).human;
      return {
        "polygon-custom": {
          create: async (): Promise<IAutoMovieRenderDrawScene> =>
            buildHumanPolygonScene(
              "polygon-custom",
              candidate,
              `Custom props (${candidate.id})`,
            ),
        },
      };
    }
    if (Object.hasOwn(props, "parameters")) {
      const raw: unknown = (props as { parameters: unknown }).parameters;
      const admission = AutoMovieHumanParameters.decode(
        JSON.stringify(raw),
        "auto",
      );
      if (!admission.success)
        throw new Error("Invalid polygon capture parameters.", {
          cause: admission.errors,
        });
      const input: IAutoMovieHumanInput = {
        type: "human",
        id: "polygon-custom",
        location: SUBJECT_LOCATION,
        parameters: admission.value.parameters,
      };
      return {
        "polygon-custom": {
          create: async (): Promise<IAutoMovieRenderDrawScene> =>
            buildHumanPolygonScene(
              "polygon-custom",
              input,
              "Custom parameters (synthetic)",
            ),
        },
      };
    }
  }

  return {
    "polygon-m-average": {
      create: async (): Promise<IAutoMovieRenderDrawScene> =>
        buildHumanPolygonScene(
          "polygon-m-average",
          {
            type: "human",
            id: "polygon-m-average",
            location: SUBJECT_LOCATION,
            parameters: M_AVERAGE_PARAMETERS,
          },
          "Synthetic ANSUR-1988 m-average (parameters)",
        ),
    },
    "polygon-f-average": {
      create: async (): Promise<IAutoMovieRenderDrawScene> =>
        buildHumanPolygonScene(
          "polygon-f-average",
          {
            type: "human",
            id: "polygon-f-average",
            location: SUBJECT_LOCATION,
            parameters: F_AVERAGE_PARAMETERS,
          },
          "Synthetic ANSUR-1988 f-average (parameters)",
        ),
    },
    "polygon-m-average-long-arm-params": {
      create: async (): Promise<IAutoMovieRenderDrawScene> =>
        buildHumanPolygonScene(
          "polygon-m-average-long-arm-params",
          {
            type: "human",
            id: "polygon-m-average-long-arm-params",
            location: SUBJECT_LOCATION,
            parameters: lengthenArmParameters(M_AVERAGE_PARAMETERS, 100, 80),
          },
          "Synthetic ANSUR-1988 m-average (+100 mm upperArm, +80 mm forearm via parameters)",
        ),
    },
    "polygon-synthetic-bones-nominal": {
      create: async (): Promise<IAutoMovieRenderDrawScene> =>
        buildHumanPolygonScene(
          "polygon-synthetic-bones-nominal",
          {
            type: "human",
            id: "polygon-synthetic-bones-nominal",
            location: SUBJECT_LOCATION,
            bones: deriveSyntheticPolygonBones(
              M_AVERAGE_PARAMETERS,
              "ANSUR-1988 m-average nominal",
            ),
          },
          "Synthetic bones.T nominal (from m-average)",
        ),
    },
    "polygon-synthetic-bones-long-left-arm": {
      create: async (): Promise<IAutoMovieRenderDrawScene> =>
        buildHumanPolygonScene(
          "polygon-synthetic-bones-long-left-arm",
          {
            type: "human",
            id: "polygon-synthetic-bones-long-left-arm",
            location: SUBJECT_LOCATION,
            bones: deriveSyntheticPolygonBones(
              M_AVERAGE_PARAMETERS,
              "ANSUR-1988 m-average +120 mm leftUpperArm, +80 mm leftLowerArm",
              [
                { joint: "leftUpperArm", deltaMetres: 0.12 },
                { joint: "leftLowerArm", deltaMetres: 0.08 },
              ],
            ),
          },
          "Synthetic bones.T changed length (+120 mm leftUpperArm, +80 mm leftLowerArm)",
        ),
    },
    "polygon-synthetic-bones-long-legs": {
      create: async (): Promise<IAutoMovieRenderDrawScene> =>
        buildHumanPolygonScene(
          "polygon-synthetic-bones-long-legs",
          {
            type: "human",
            id: "polygon-synthetic-bones-long-legs",
            location: SUBJECT_LOCATION,
            bones: deriveSyntheticPolygonBones(
              M_AVERAGE_PARAMETERS,
              "ANSUR-1988 m-average +100 mm upperLegs",
              [
                { joint: "leftUpperLeg", deltaMetres: 0.1 },
                { joint: "rightUpperLeg", deltaMetres: 0.1 },
              ],
            ),
          },
          "Synthetic bones.T changed length (+100 mm left/rightUpperLeg)",
        ),
    },
  };
}

/** Clone average parameters with lengthened upper arm and forearm measurements (mm). */
function lengthenArmParameters(
  base: IAutoMovieHumanParameters,
  upperArmDeltaMm: number,
  forearmDeltaMm: number,
): IAutoMovieHumanParameters {
  const cloned: IAutoMovieHumanParameters = structuredClone(base);
  return {
    ...cloned,
    body: {
      ...cloned.body,
      anatomy: {
        ...cloned.body.anatomy,
        upperArmLength: (cloned.body.anatomy.upperArmLength ?? 340) + upperArmDeltaMm,
        forearmLength: (cloned.body.anatomy.forearmLength ?? 270) + forearmDeltaMm,
      },
    },
  };
}
